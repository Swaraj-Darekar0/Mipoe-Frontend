import React, { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import v2Videos from "virtual:v2-videos";

export interface EdgeWarpVideoCarouselProps {
  /** Override video list (defaults to auto-discovered `/assets/videos/v2/*`). */
  videos?: string[];
  /** Matches `lg` breakpoint (`>= 1024px`) for 5-slot desktop vs 3-slot mobile layout. */
  isDesktop: boolean;
}

interface SlotRefs {
  wrapper: HTMLDivElement | null;
  aura: HTMLDivElement | null;
  mask: HTMLDivElement | null;
  mediaBox: HTMLDivElement | null;
  sheen: HTMLDivElement | null;
  video: HTMLVideoElement | null;
}

interface Metrics {
  width: number;
  containerHeight: number;
  cardWidth: number;
  cardHeight: number;
  stepPx: number;
  crispCutoff: number;
  maxSlotsVisible: number;
}

const DESKTOP_IDLE_VELOCITY = 0.1; // Calm conveyor flow (slots/sec)
const MOBILE_IDLE_VELOCITY = 0.12;
const REEL_ASPECT_RATIO = 0.64; // Standard portrait phone/reel proportions (~9:14)

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

const clamp = (val: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, val));

/**
 * Repeats source URLs into a virtual ring so wrap-around occurs cleanly
 * offscreen without popping, regardless of how many clips exist in `public/assets/videos/v2`.
 */
function buildRingSources(sources: string[]): string[] {
  if (sources.length === 0) return [];
  const minRingCount = 10;
  const repeatCount = Math.max(1, Math.ceil(minRingCount / sources.length));
  const ring: string[] = [];
  for (let r = 0; r < repeatCount; r++) {
    ring.push(...sources);
  }
  return ring;
}

function computeMetrics(viewportWidth: number, viewportHeight: number, isDesktop: boolean): Metrics {
  const svh = viewportHeight / 100;
  const vw = viewportWidth / 100;

  if (isDesktop) {
    // Portrait phone reels sized dynamically across 100vw & 100svh with generous padding between cards
    const cardHeight = clamp(Math.min(24.5 * vw, 45 * svh), 216, 384);
    const cardWidth = cardHeight * REEL_ASPECT_RATIO;
    const stepPx = Math.max(cardWidth * 1.28, viewportWidth * 0.214);
    return {
      width: viewportWidth,
      containerHeight: Math.round(cardHeight * 1.16),
      cardWidth,
      cardHeight,
      stepPx,
      crispCutoff: 1.14,
      maxSlotsVisible: 2.38,
    };
  }

  // Mobile: 1 crisp center phone reel + generous padding before edge-warped boundary partials
  const cardHeight = clamp(Math.min(68 * vw, 44 * svh), 220, 356);
  const cardWidth = cardHeight * REEL_ASPECT_RATIO;
  const stepPx = Math.max(cardWidth * 1.26, viewportWidth * 0.51);
  return {
    width: viewportWidth,
    containerHeight: Math.round(cardHeight * 1.18),
    cardWidth,
    cardHeight,
    stepPx,
    crispCutoff: 0.24,
    maxSlotsVisible: 1.38,
  };
}

/**
 * Full-bleed horizontal UGC reel carousel with continuous boundary distortion:
 * center cards render as crisp portrait phone rectangles with even spacing, while cards
 * crossing the viewport boundaries stretch outward with smear motion & Cobalt edge bleed.
 */
export const EdgeWarpVideoCarousel: React.FC<EdgeWarpVideoCarouselProps> = ({
  videos,
  isDesktop,
}) => {
  const rawVideos = videos && videos.length > 0 ? videos : v2Videos;
  const ringSources = useMemo(() => buildRingSources(rawVideos), [rawVideos]);
  const ringCount = ringSources.length;

  const trackRef = useRef<HTMLDivElement | null>(null);
  const slotRefs = useRef<SlotRefs[]>([]);
  const metricsRef = useRef<Metrics>(
    computeMetrics(
      typeof window !== "undefined" ? window.innerWidth : 1280,
      typeof window !== "undefined" ? window.innerHeight : 800,
      isDesktop
    )
  );

  const stateRef = useRef({
    position: 0,
    velocity: 0,
    isDragging: false,
    isHovered: false,
    isInView: true,
    reducedMotion: false,
    lastPointerX: 0,
    lastPointerY: 0,
    startPointerX: 0,
    startPointerY: 0,
    dragLockedHorizontal: false,
    movedDistance: 0,
    lastMoveTime: 0,
    pointerId: -1,
    activeTweens: [] as gsap.core.Tween[],
  });

  useEffect(() => {
    const updateMetrics = () => {
      const w = trackRef.current?.clientWidth || window.innerWidth;
      const h = window.innerHeight;
      metricsRef.current = computeMetrics(w, h, isDesktop);
      if (trackRef.current) {
        trackRef.current.style.height = `${metricsRef.current.containerHeight}px`;
      }
    };

    updateMetrics();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateMetrics) : null;
    if (ro && trackRef.current) ro.observe(trackRef.current);
    window.addEventListener("resize", updateMetrics, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateMetrics);
    };
  }, [isDesktop]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      stateRef.current.reducedMotion = mq.matches;
    };
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  useEffect(() => {
    if (ringCount === 0) return;

    const killActiveTweens = () => {
      stateRef.current.activeTweens.forEach((tw) => tw.kill());
      stateRef.current.activeTweens = [];
    };

    const renderSlots = () => {
      const { position } = stateRef.current;
      const m = metricsRef.current;
      const halfW = m.width * 0.5;
      const maxReach = isDesktop ? 2.0 : 1.0;

      for (let i = 0; i < ringCount; i++) {
        const refs = slotRefs.current[i];
        if (!refs?.wrapper || !refs.mask || !refs.mediaBox || !refs.aura || !refs.sheen) continue;

        const s =
          ((((i - position) % ringCount) + ringCount * 1.5) % ringCount) -
          ringCount * 0.5;
        const absS = Math.abs(s);

        if (absS > m.maxSlotsVisible) {
          refs.wrapper.style.visibility = "hidden";
          refs.wrapper.style.pointerEvents = "none";
          if (refs.video && !refs.video.paused) {
            refs.video.pause();
          }
          continue;
        }

        refs.wrapper.style.visibility = "visible";
        refs.wrapper.style.pointerEvents = "auto";
        if (refs.video && refs.video.paused && stateRef.current.isInView && !document.hidden) {
          refs.video.play().catch(() => {});
        }

        const isRightSide = s > 0;

        // Hierarchy: center reel at `s = 0` is largest (1.0), desktop flanking `±1` tapers smoothly to 0.88
        const scale = isDesktop
          ? 1 - 0.12 * smoothstep(0.14, 0.98, absS) - 0.05 * smoothstep(1.15, 2.0, absS)
          : 1 - 0.08 * smoothstep(0.18, 0.96, absS);

        const baseW = m.cardWidth * scale;
        const baseH = m.cardHeight * scale;

        // Boundary warp intensity `warp` in [0..1]
        const warpRaw = smoothstep(m.crispCutoff, maxReach, absS);
        const warp = Math.pow(warpRaw, 1.06);

        // Edge-warp stretch: reel widens horizontally toward the viewport boundary with mild vertical compression
        const stretchFactor = isDesktop ? 0.52 : 0.48;
        const rectW = baseW * (1 + stretchFactor * warp);
        const rectH = baseH * (1 - 0.035 * warp);

        // Bias horizontal expansion outward toward the viewport edge so inner gap between cards stays constant
        const naturalCenterX = halfW + s * m.stepPx;
        const outwardBias = (rectW - baseW) * 0.42 * warp;
        const finalCenterX = isRightSide
          ? naturalCenterX + outwardBias
          : naturalCenterX - outwardBias;

        const leftPx = finalCenterX - rectW * 0.5;
        const topPx = (m.containerHeight - rectH) * 0.5;

        // Standard phone-reel rounded rectangle (`22px–26px`) on center cards;
        // inner side stays rounded as it crosses the edge while outer corners flatten flush against the viewport edge
        const baseRadius = clamp(rectW * 0.125, 18, 26);
        const innerRadius = baseRadius + 8 * warp;
        const outerRadius = baseRadius * (1 - smoothstep(0.28, 0.88, warp));

        const borderRadius = isRightSide
          ? `${innerRadius.toFixed(1)}px ${outerRadius.toFixed(1)}px ${outerRadius.toFixed(1)}px ${innerRadius.toFixed(1)}px`
          : `${outerRadius.toFixed(1)}px ${innerRadius.toFixed(1)}px ${innerRadius.toFixed(1)}px ${outerRadius.toFixed(1)}px`;

        refs.wrapper.style.width = `${rectW.toFixed(1)}px`;
        refs.wrapper.style.height = `${rectH.toFixed(1)}px`;
        refs.wrapper.style.transform = `translate3d(${leftPx.toFixed(2)}px, ${topPx.toFixed(2)}px, 0)`;
        refs.wrapper.style.zIndex = String(Math.round(50 - absS * 10));

        refs.mask.style.borderRadius = borderRadius;

        // Directional pixel smear strictly inside boundary warp zone (center crisp reels stay sharp)
        const mediaScaleX = 1 + (isDesktop ? 0.46 : 0.42) * warp;
        const blurPx = warp > 0.04 ? (warp * warp * 2.6).toFixed(2) : "0";
        refs.mediaBox.style.transformOrigin = isRightSide ? "right center" : "left center";
        refs.mediaBox.style.transform = `scale3d(${mediaScaleX.toFixed(3)}, 1, 1)`;
        refs.mediaBox.style.filter = blurPx === "0" ? "none" : `blur(${blurPx}px)`;

        // Tight chromatic Cobalt (#0038ff) edge bleed along the outer viewport boundary
        const auraOpacity = clamp(warp * 1.05, 0, 0.95);
        refs.aura.style.opacity = auraOpacity.toFixed(3);
        refs.aura.style.borderRadius = borderRadius;
        refs.aura.style.background = isRightSide
          ? "linear-gradient(270deg, rgba(0, 56, 255, 0.66) 0%, rgba(110, 142, 255, 0.32) 24%, rgba(255, 119, 205, 0.10) 42%, rgba(0, 56, 255, 0) 62%)"
          : "linear-gradient(90deg, rgba(0, 56, 255, 0.66) 0%, rgba(110, 142, 255, 0.32) 24%, rgba(255, 119, 205, 0.10) 42%, rgba(0, 56, 255, 0) 62%)";

        // Subtle inner edge blend
        refs.sheen.style.opacity = (warp * 0.72).toFixed(3);
        refs.sheen.style.background = isRightSide
          ? "linear-gradient(270deg, rgba(0, 56, 255, 0.20) 0%, rgba(248, 248, 246, 0.10) 22%, rgba(0, 0, 0, 0) 52%)"
          : "linear-gradient(90deg, rgba(0, 56, 255, 0.20) 0%, rgba(248, 248, 246, 0.10) 22%, rgba(0, 0, 0, 0) 52%)";
      }
    };

    const tick = (_time: number, deltaMs: number) => {
      const st = stateRef.current;
      if (!st.isInView || document.hidden) return;

      const dt = Math.min(deltaMs, 48) / 1000;

      if (!st.isDragging) {
        if (Math.abs(st.velocity) > 0.002) {
          st.position += st.velocity * dt;
          st.velocity *= Math.exp(-3.6 * dt);
        } else {
          st.velocity = 0;
          if (!st.reducedMotion && !st.isHovered && st.activeTweens.length === 0) {
            const idleSpeed = isDesktop ? DESKTOP_IDLE_VELOCITY : MOBILE_IDLE_VELOCITY;
            st.position += idleSpeed * dt;
          }
        }
      }

      renderSlots();
    };

    gsap.ticker.add(tick);
    renderSlots();

    const io =
      typeof IntersectionObserver !== "undefined" && trackRef.current
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              stateRef.current.isInView = entry.isIntersecting;
              if (!entry.isIntersecting) {
                slotRefs.current.forEach((r) => {
                  if (r?.video && !r.video.paused) r.video.pause();
                });
              } else {
                renderSlots();
              }
            },
            { threshold: 0.05 }
          )
        : null;

    if (io && trackRef.current) io.observe(trackRef.current);

    return () => {
      killActiveTweens();
      gsap.ticker.remove(tick);
      io?.disconnect();
    };
  }, [isDesktop, ringCount]);

  // Pointer & horizontal wheel gesture handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const st = stateRef.current;
    st.activeTweens.forEach((tw) => tw.kill());
    st.activeTweens = [];

    st.isDragging = true;
    st.dragLockedHorizontal = e.pointerType === "mouse";
    st.pointerId = e.pointerId;
    st.lastPointerX = e.clientX;
    st.lastPointerY = e.clientY;
    st.startPointerX = e.clientX;
    st.startPointerY = e.clientY;
    st.movedDistance = 0;
    st.velocity = 0;
    st.lastMoveTime = performance.now();

    if (e.pointerType === "mouse") {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = stateRef.current;
    if (!st.isDragging || e.pointerId !== st.pointerId) return;

    const totalDx = e.clientX - st.startPointerX;
    const totalDy = e.clientY - st.startPointerY;

    if (!st.dragLockedHorizontal) {
      if (Math.abs(totalDy) > 10 && Math.abs(totalDy) > Math.abs(totalDx)) {
        st.isDragging = false;
        return;
      }
      if (Math.abs(totalDx) > 8 && Math.abs(totalDx) >= Math.abs(totalDy)) {
        st.dragLockedHorizontal = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } else {
        return;
      }
    }

    const now = performance.now();
    const dx = e.clientX - st.lastPointerX;
    const dt = Math.max(4, now - st.lastMoveTime) / 1000;
    const stepPx = metricsRef.current.stepPx || 240;

    const deltaSlots = -dx / stepPx;
    st.position += deltaSlots;

    const instVelocity = clamp(deltaSlots / dt, -14, 14);
    st.velocity = st.velocity * 0.45 + instVelocity * 0.55;

    st.movedDistance += Math.abs(dx);
    st.lastPointerX = e.clientX;
    st.lastPointerY = e.clientY;
    st.lastMoveTime = now;
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = stateRef.current;
    if (!st.isDragging || e.pointerId !== st.pointerId) return;
    st.isDragging = false;
    st.dragLockedHorizontal = false;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    }

    if (performance.now() - st.lastMoveTime > 90) {
      st.velocity *= 0.2;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);
    if (absX <= absY && !e.shiftKey) return;

    const deltaPx = absX >= absY ? e.deltaX : e.deltaY;
    const stepPx = metricsRef.current.stepPx || 240;
    const st = stateRef.current;
    st.activeTweens.forEach((tw) => tw.kill());
    st.activeTweens = [];

    const deltaSlots = deltaPx / (stepPx * 0.9);
    st.position += deltaSlots;
    st.velocity = clamp(deltaSlots * 14, -10, 10);
  };

  const handleSlotClick = (slotIndex: number) => {
    const st = stateRef.current;
    if (st.movedDistance > 6 || ringCount === 0) return;

    const s =
      ((((slotIndex - st.position) % ringCount) + ringCount * 1.5) % ringCount) -
      ringCount * 0.5;
    if (Math.abs(s) < 0.08) return;

    st.velocity = 0;
    st.activeTweens.forEach((tw) => tw.kill());
    const tween = gsap.to(st, {
      position: st.position + s,
      duration: st.reducedMotion ? 0.2 : 0.72,
      ease: "power3.out",
      onComplete: () => {
        st.activeTweens = st.activeTweens.filter((t) => t !== tween);
      },
    });
    st.activeTweens = [tween];
  };

  if (ringCount === 0) {
    return null;
  }

  return (
    <div
      ref={trackRef}
      data-testid="edge-warp-carousel"
      data-video-count={rawVideos.length}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") stateRef.current.isHovered = true;
      }}
      onPointerLeave={() => {
        stateRef.current.isHovered = false;
      }}
      onWheel={handleWheel}
      className="relative w-full overflow-hidden cursor-grab active:cursor-grabbing select-none shrink-0"
      style={{ touchAction: "pan-y", height: "clamp(250px, 50svh, 445px)" }}
      aria-roledescription="carousel"
      aria-label="Creator UGC reel showcase"
    >
      {ringSources.map((src, idx) => (
        <div
          key={`${src}-${idx}`}
          ref={(el) => {
            slotRefs.current[idx] = {
              ...(slotRefs.current[idx] || {}),
              wrapper: el,
            };
          }}
          onClick={() => handleSlotClick(idx)}
          className="absolute top-0 left-0 will-change-transform"
          style={{ visibility: "hidden" }}
        >
          {/* Tight chromatic Cobalt edge bleed along top/bottom lips near viewport wall */}
          <div
            ref={(el) => {
              slotRefs.current[idx] = {
                ...(slotRefs.current[idx] || {}),
                aura: el,
              };
            }}
            aria-hidden="true"
            className="pointer-events-none -inset-x-0.5 -inset-y-[5px] blur-[7px] transition-none absolute"
            style={{ opacity: 0 }}
          />

          {/* Portrait phone-reel container */}
          <div
            ref={(el) => {
              slotRefs.current[idx] = {
                ...(slotRefs.current[idx] || {}),
                mask: el,
              };
            }}
            className="relative w-full h-full overflow-hidden bg-black/5 shadow-[0_14px_34px_-12px_rgba(18,19,22,0.18)] ring-1 ring-black/[0.08]"
          >
            {/* Horizontally smeared media wrapper inside the edge warp zone */}
            <div
              ref={(el) => {
                slotRefs.current[idx] = {
                  ...(slotRefs.current[idx] || {}),
                  mediaBox: el,
                };
              }}
              className="w-full h-full will-change-transform"
            >
              <video
                ref={(el) => {
                  slotRefs.current[idx] = {
                    ...(slotRefs.current[idx] || {}),
                    video: el,
                  };
                }}
                src={src}
                muted
                loop
                playsInline
                preload="metadata"
                draggable={false}
                className="w-full h-full object-cover object-[50%_20%] pointer-events-none select-none"
              />
            </div>

            {/* Subtle edge blend gradient */}
            <div
              ref={(el) => {
                slotRefs.current[idx] = {
                  ...(slotRefs.current[idx] || {}),
                  sheen: el,
                };
              }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ opacity: 0 }}
            />
          </div>
        </div>
      ))}
    </div>
  );
};
