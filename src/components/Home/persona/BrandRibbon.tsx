import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  type BrandScene,
  DESKTOP_BRAND_SCENE,
  COMPACT_BRAND_SCENE,
  smoothPath,
} from "./brandRibbonGeometry";
import {
  buildCurvedCapsuleD,
  buildCapsuleCenterline,
  findRibbonFlipPoints,
  type PathSamples,
  type FlipPoint,
} from "./brandCapsulePath";
import {
  RibbonMorphText,
  applyRibbonMorphFrame,
  type MorphMode,
  type MorphFrameRefs,
} from "./RibbonMorphText";
import {
  type BrandMode,
  TRADITIONAL_CAPSULES,
  WESCROLL_CAPSULES,
  TRADITIONAL_PAYOUTS,
  WESCROLL_PAYOUTS,
} from "./brandHeroData";

const INK = "#100d0c";
const CREAM = "#fdfbea";
const WIDE_SCENE_MIN = 1024;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const useWideScene = () => {
  const query = `(min-width: ${WIDE_SCENE_MIN}px)`;
  const [wide, setWide] = useState(
    () => typeof window === "undefined" || window.matchMedia(query).matches
  );
  useEffect(() => {
    const mql = window.matchMedia(query);
    const sync = () => setWide(mql.matches);
    sync();
    mql.addEventListener("change", sync);
    return () => mql.removeEventListener("change", sync);
  }, [query]);
  return wide;
};

interface StripInfo {
  total: number;
  split: number;
  count: number;
  step: number;
  payoutTotal: number;
  payoutUnitWidth: number;
}

const INITIAL_BRAND_STRIP_DESKTOP: StripInfo = {
  total: 4986.4,
  split: 3171.2,
  count: 19,
  step: 194,
  payoutTotal: 1815.6,
  payoutUnitWidth: 1100,
};

const INITIAL_BRAND_STRIP_COMPACT: StripInfo = {
  total: 2407.4,
  split: 1384.6,
  count: 12,
  step: 152,
  payoutTotal: 1023.1,
  payoutUnitWidth: 750,
};

export interface BrandRibbonProps {
  mode: BrandMode;
  onToggleMode: () => void;
  hasInteractedPill: boolean;
  onPillInteraction: () => void;
  morphMode?: MorphMode;
}

const resolveMorphMode = (propMode?: MorphMode): MorphMode => {
  if (propMode) return propMode;
  if (typeof window !== "undefined") {
    const param = new URLSearchParams(window.location.search).get("morph");
    if (param === "rotate" || param === "blur") return param;
  }
  return "blur";
};

export const BrandRibbon: React.FC<BrandRibbonProps> = ({
  mode,
  onToggleMode,
  hasInteractedPill,
  onPillInteraction,
  morphMode: morphModeProp,
}) => {
  const morphMode = resolveMorphMode(morphModeProp);
  const morphModeRef = useRef<MorphMode>(morphMode);
  morphModeRef.current = morphMode;
  const isWide = useWideScene();
  const scene: BrandScene = isWide ? DESKTOP_BRAND_SCENE : COMPACT_BRAND_SCENE;
  const uid = useId().replace(/:/g, "");

  // Main continuous black ribbon path
  const d = useMemo(() => smoothPath(scene.anchors), [scene]);
  // Payout output path running from off-canvas left up to the pill
  const payoutD = useMemo(() => smoothPath(scene.payoutAnchors), [scene]);

  const geomRef = useRef<SVGPathElement>(null);
  const payoutGeomRef = useRef<SVGPathElement>(null);
  const payoutTradMeasureRef = useRef<SVGTextElement>(null);
  const payoutWeScrollMeasureRef = useRef<SVGTextElement>(null);
  const payoutTradWidthRef = useRef<number>(isWide ? 1100 : 750);
  const payoutWeScrollWidthRef = useRef<number>(isWide ? 1100 : 750);

  // SVG Layers for painter-order self-crossing
  const containerRef = useRef<HTMLDivElement>(null);
  const underCapsulesRef = useRef<SVGGElement>(null);
  const overBandRef = useRef<SVGPathElement>(null);
  const overCapsulesRef = useRef<SVGGElement>(null);
  const pillRef = useRef<SVGGElement>(null);
  const hintBounceRef = useRef<SVGGElement>(null);
  const isVisibleRef = useRef<boolean>(true);
  const shiftRef = useRef<number>(0);

  // Payout text paths for seamless stream
  const payoutTradPathRef = useRef<SVGTextPathElement>(null);
  const payoutWeScrollPathRef = useRef<SVGTextPathElement>(null);

  const [strip, setStrip] = useState<StripInfo>(() =>
    isWide ? INITIAL_BRAND_STRIP_DESKTOP : INITIAL_BRAND_STRIP_COMPACT
  );
  const [showHint, setShowHint] = useState(!hasInteractedPill);

  useEffect(() => {
    if (hasInteractedPill) {
      setShowHint(false);
    }
  }, [hasInteractedPill]);

  const modeRef = useRef(mode);
  modeRef.current = mode;

  // Mascot character image refs and initial mount flag
  const tradMascotRef = useRef<SVGImageElement>(null);
  const weScrollMascotRef = useRef<SVGImageElement>(null);
  const isInitialMascotMount = useRef(true);

  // Animated transition between traditional (stressed) and WeScroll (relaxed) mascots
  useEffect(() => {
    if (!tradMascotRef.current || !weScrollMascotRef.current) return;
    if (isInitialMascotMount.current) {
      isInitialMascotMount.current = false;
      if (mode === "traditional") {
        gsap.set(tradMascotRef.current, { opacity: 1, y: 0, scale: 1 });
        gsap.set(weScrollMascotRef.current, { opacity: 0, y: 10, scale: 0.96 });
      } else {
        gsap.set(tradMascotRef.current, { opacity: 0, y: -10, scale: 0.96 });
        gsap.set(weScrollMascotRef.current, { opacity: 1, y: 0, scale: 1 });
      }
      return;
    }

    if (prefersReducedMotion()) {
      gsap.set(tradMascotRef.current, { opacity: mode === "traditional" ? 1 : 0 });
      gsap.set(weScrollMascotRef.current, { opacity: mode === "wescroll" ? 1 : 0 });
      return;
    }

    if (mode === "wescroll") {
      gsap.to(tradMascotRef.current, {
        opacity: 0,
        y: -12,
        scale: 0.95,
        duration: 0.22,
        ease: "power2.out",
      });
      gsap.fromTo(
        weScrollMascotRef.current,
        { opacity: 0, y: 14, scale: 0.94 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.38,
          delay: 0.06,
          ease: "back.out(1.5)",
        }
      );
    } else {
      gsap.to(weScrollMascotRef.current, {
        opacity: 0,
        y: 12,
        scale: 0.95,
        duration: 0.22,
        ease: "power2.out",
      });
      gsap.fromTo(
        tradMascotRef.current,
        { opacity: 0, y: -10, scale: 0.95 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.35,
          delay: 0.06,
          ease: "power2.out",
        }
      );
    }
  }, [mode]);

  // Switch between precomputed initial strips when breakpoint changes
  useEffect(() => {
    setStrip(isWide ? INITIAL_BRAND_STRIP_DESKTOP : INITIAL_BRAND_STRIP_COMPACT);
  }, [isWide]);

  // Floating bounce animation for the "click me" first-arrival tooltip hint
  useEffect(() => {
    if (!showHint || !hintBounceRef.current || prefersReducedMotion()) return;

    // Gentle pop-in entrance (scale 0.96 -> 1, opacity 0 -> 1)
    gsap.fromTo(
      hintBounceRef.current,
      { opacity: 0, scale: 0.96, y: 3 },
      {
        opacity: 1,
        scale: 1,
        y: 0,
        duration: 0.28,
        ease: "power2.out",
        transformOrigin: "center bottom",
        onComplete: () => {
          if (!hintBounceRef.current) return;
          // Calm, eased vertical bounce float
          gsap.to(hintBounceRef.current, {
            y: -6,
            repeat: -1,
            yoyo: true,
            duration: 0.9,
            ease: "sine.inOut",
          });
        },
      }
    );

    return () => {
      if (hintBounceRef.current) {
        gsap.killTweensOf(hintBounceRef.current);
      }
    };
  }, [showHint]);

  // Measure path, split, and dual payout text metrics
  useEffect(() => {
    const path = geomRef.current;
    const payoutPath = payoutGeomRef.current;
    if (!path || !payoutPath) return;

    const total = path.getTotalLength();
    if (!total) return;

    // The checkpoint split is at the center of the sellr. pill
    let split = total * 0.65;
    for (let at = total * 0.35; at <= total; at += 2) {
      if (path.getPointAtLength(at).x <= scene.pill.cx) {
        split = at;
        break;
      }
    }

    const avgPitch = scene.capsule.w + scene.capsule.gap;
    const count = Math.max(8, Math.ceil((split + avgPitch * 2) / avgPitch));
    const step = avgPitch;

    const payoutTotal = payoutPath.getTotalLength() || (isWide ? 1800 : 1100);
    const measuredTradUnit = payoutTradMeasureRef.current?.getComputedTextLength() || (isWide ? 1100 : 750);
    const measuredWeScrollUnit = payoutWeScrollMeasureRef.current?.getComputedTextLength() || (isWide ? 1100 : 750);
    const tradWidth = Math.max(300, measuredTradUnit);
    const weScrollWidth = Math.max(300, measuredWeScrollUnit);
    payoutTradWidthRef.current = tradWidth;
    payoutWeScrollWidthRef.current = weScrollWidth;

    setStrip({
      total,
      split,
      count,
      step,
      payoutTotal,
      payoutUnitWidth: tradWidth,
    });
  }, [scene, d, payoutD, isWide]);

  // Pre-sample geometry and drive GSAP animation ticker with zero DOM queries
  useEffect(() => {
    const path = geomRef.current;
    const underGroup = underCapsulesRef.current;
    const overGroup = overCapsulesRef.current;
    const overBand = overBandRef.current;
    if (!path || !underGroup || !overGroup || !overBand || !strip) return;

    const RES = 2;
    const samplesCount = Math.ceil(strip.total / RES) + 1;
    const xs = new Float32Array(samplesCount);
    const ys = new Float32Array(samplesCount);
    const angles = new Float32Array(samplesCount);

    for (let i = 0; i < samplesCount; i++) {
      const at = Math.min(i * RES, strip.total);
      const pt = path.getPointAtLength(at);
      const before = path.getPointAtLength(Math.max(0, at - 3));
      const after = path.getPointAtLength(Math.min(strip.total, at + 3));
      xs[i] = pt.x;
      ys[i] = pt.y;
      angles[i] = (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI;
    }

    const pathSamples: PathSamples = {
      xs,
      ys,
      angles,
      res: RES,
      totalLength: strip.total,
    };

    // The crown of the loop is the minimum y in the loop segment
    const splitIndex = Math.round(strip.split / RES);
    let crown = 0;
    for (let i = 1; i < splitIndex; i++) {
      if (ys[i] < ys[crown]) crown = i;
    }
    const crownAt = crown * RES;

    // Over band stroke covers the self-crossing on descending chute below the crown
    const bandFrom = scene.bandFrom;
    overBand.setAttribute(
      "stroke-dasharray",
      `0 ${bandFrom.toFixed(1)} ${(strip.split - bandFrom).toFixed(1)} ${strip.total.toFixed(1)}`
    );

    const underNodes = Array.from(underGroup.children) as SVGGElement[];
    const overNodes = Array.from(overGroup.children) as SVGGElement[];
    const N = Math.min(underNodes.length, overNodes.length);
    if (N === 0) return;

    const extractMorphRefs = (rootEl: SVGGElement | null, blurEl: SVGFEGaussianBlurElement | null, filterId: string): MorphFrameRefs | null => {
      if (!rootEl) return null;
      const outEl = rootEl.querySelector("text.morph-out-text") as SVGTextElement | null;
      const inEl = rootEl.querySelector("text.morph-in-text") as SVGTextElement | null;
      if (!outEl || !inEl) return null;
      return {
        rootEl,
        outEl,
        inEl,
        outPathEl: outEl.querySelector("textPath.morph-out-path") as SVGTextPathElement | null,
        inPathEl: inEl.querySelector("textPath.morph-in-path") as SVGTextPathElement | null,
        blurEl,
        filterId,
      };
    };

    const mapNode = (el: SVGGElement, blurEl: SVGFEGaussianBlurElement | null, filterId: string) => ({
      el,
      pathEl: el.querySelector("path.capsule-outline") as SVGPathElement | null,
      thumbAnchor: el.querySelector("g.capsule-thumb-anchor") as SVGGElement | null,
      sepAnchor: el.querySelector("g.capsule-sep-anchor") as SVGGElement | null,
      tradMorph: extractMorphRefs(
        el.querySelector("g.capsule-trad-view g.ribbon-morph-text") as SVGGElement | null,
        blurEl,
        filterId
      ),
      weScrollMorph: extractMorphRefs(
        el.querySelector("g.capsule-wescroll-view g.ribbon-morph-text") as SVGGElement | null,
        blurEl,
        filterId
      ),
    });

    // Cache element references ONCE at mount to eliminate 80+ DOM queries per frame.
    // Both layers stay React-owned (never reparented via appendChild) and toggle visibility cleanly.
    const cached = Array.from({ length: N }, (_, i) => {
      const filterId = `capsule-morph-blur-${uid}-${i}`;
      const blurEl = document.querySelector(`#${filterId} feGaussianBlur`) as SVGFEGaussianBlurElement | null;
      return {
        under: mapNode(underNodes[i], blurEl, filterId),
        over: mapNode(overNodes[i], blurEl, filterId),
        guideFromPath: document.getElementById(`capsule-guide-from-${uid}-${i}`) as unknown as SVGPathElement | null,
        guideToPath: document.getElementById(`capsule-guide-to-${uid}-${i}`) as unknown as SVGPathElement | null,
      };
    });
    const inOver = new Uint8Array(N);

    // Precompute genuine flip points on the ribbon loop (hysteresis prevents mobile double-flips)
    const flips: FlipPoint[] = findRibbonFlipPoints(
      pathSamples,
      strip.split,
      scene.capsule.w,
      scene.capsule.h
    );
    const morphHalfWin = isWide ? 24 : 15; // ~1.15–1.2s conversion window matching scene speed

    const resolveOrientationSegment = (at: number): {
      progress: number;
      fromReversed: boolean;
      toReversed: boolean;
      rotateDir: 1 | -1;
    } => {
      if (flips.length === 0) {
        return { progress: 0, fromReversed: false, toReversed: false, rotateDir: 1 };
      }
      for (let f = 0; f < flips.length; f++) {
        const flip = flips[f];
        const dist = at - flip.s;
        if (Math.abs(dist) < morphHalfWin) {
          const progress = (dist + morphHalfWin) / (2 * morphHalfWin);
          return {
            progress,
            fromReversed: flip.fromReversed,
            toReversed: flip.toReversed,
            rotateDir: flip.toReversed ? 1 : -1,
          };
        }
      }
      let settled = flips[0].fromReversed;
      for (let f = 0; f < flips.length; f++) {
        if (at >= flips[f].s) settled = flips[f].toReversed;
      }
      return { progress: 0, fromReversed: settled, toReversed: settled, rotateDir: 1 };
    };

    // Precalculate static widths and centers outside the RAF loop
    const G = scene.capsule.gap;

    const tradWidths = new Float32Array(N);
    const weScrollWidths = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const tradItem = TRADITIONAL_CAPSULES[i % TRADITIONAL_CAPSULES.length];
      const weScrollItem = WESCROLL_CAPSULES[i % WESCROLL_CAPSULES.length];
      tradWidths[i] = isWide ? tradItem.w : tradItem.compactW;
      weScrollWidths[i] = isWide ? weScrollItem.w : weScrollItem.compactW;
    }

    const tradCenters = new Float32Array(N);
    let tradCum = 0;
    for (let i = 0; i < N; i++) {
      tradCenters[i] = tradCum + tradWidths[i] / 2;
      tradCum += tradWidths[i] + G;
    }
    const tradP = tradCum;

    const weScrollCenters = new Float32Array(N);
    let weScrollCum = 0;
    for (let i = 0; i < N; i++) {
      weScrollCenters[i] = weScrollCum + weScrollWidths[i] / 2;
      weScrollCum += weScrollWidths[i] + G;
    }
    const weScrollP = weScrollCum;

    const place = (shift: number) => {
      const isWeScrollNow = modeRef.current === "wescroll";
      const widths = isWeScrollNow ? weScrollWidths : tradWidths;
      const centers = isWeScrollNow ? weScrollCenters : tradCenters;
      const P = isWeScrollNow ? weScrollP : tradP;

      for (let i = 0; i < N; i++) {
        const targetW = widths[i];
        const at = (centers[i] + shift) % P;
        const over = (at + targetW / 2) >= bandFrom ? 1 : 0;

        if (over !== inOver[i]) {
          cached[i].under.el.style.visibility = over ? "hidden" : "visible";
          cached[i].over.el.style.visibility = over ? "visible" : "hidden";
          inOver[i] = over;
        }

        const active = over ? cached[i].over : cached[i].under;

        const curvedD = buildCurvedCapsuleD(
          pathSamples,
          at,
          targetW,
          scene.capsule.h
        );
        if (active.pathEl) {
          active.pathEl.setAttribute("d", curvedD);
        }

        const guide = buildCapsuleCenterline(
          pathSamples,
          at,
          targetW,
          scene.capsule.h
        );
        const morphState = resolveOrientationSegment(at);
        const fromD = morphState.fromReversed ? guide.reversedD : guide.forwardD;
        const toD = morphState.toReversed ? guide.reversedD : guide.forwardD;

        if (cached[i].guideFromPath) {
          cached[i].guideFromPath.setAttribute("d", fromD);
        }
        if (cached[i].guideToPath) {
          cached[i].guideToPath.setAttribute("d", toD);
        }

        const activeMorphMode = morphModeRef.current;
        if (!isWeScrollNow && active.tradMorph) {
          applyRibbonMorphFrame(active.tradMorph, morphState.progress, {
            mode: activeMorphMode,
            textColor: CREAM,
            morphColor: "#f97316",
            tint: 0.18,
            softness: 0.75,
            scale: 0.025,
            centerX: guide.centerX,
            centerY: guide.centerY,
            fromOffset: "50%",
            toOffset: "50%",
            fromAnchor: "middle",
            toAnchor: "middle",
            rotateDirection: morphState.rotateDir,
          });
        }

        if (isWeScrollNow && active.weScrollMorph) {
          const thumbPadPx = isWide ? 22 : 18;
          const revOffsetPx = Math.max(thumbPadPx, guide.bodyLen - thumbPadPx);
          const fromOffset = morphState.fromReversed ? `${revOffsetPx.toFixed(1)}px` : `${thumbPadPx}px`;
          const toOffset = morphState.toReversed ? `${revOffsetPx.toFixed(1)}px` : `${thumbPadPx}px`;
          const fromAnchor = morphState.fromReversed ? "end" : "start";
          const toAnchor = morphState.toReversed ? "end" : "start";

          applyRibbonMorphFrame(active.weScrollMorph, morphState.progress, {
            mode: activeMorphMode,
            textColor: CREAM,
            morphColor: "#ff77cd",
            tint: 0.18,
            softness: 0.75,
            scale: 0.025,
            centerX: guide.centerX,
            centerY: guide.centerY,
            fromOffset,
            toOffset,
            fromAnchor,
            toAnchor,
            rotateDirection: morphState.rotateDir,
          });
        }

        if (active.thumbAnchor) {
          active.thumbAnchor.setAttribute(
            "transform",
            `translate(${guide.thumbX.toFixed(1)} ${guide.thumbY.toFixed(1)}) rotate(${guide.thumbAngle.toFixed(1)})`
          );
        }

        if (active.sepAnchor) {
          const sepAt = (centers[i] + targetW / 2 + G / 2 + shift) % P;
          if (sepAt >= strip.split || sepAt < 0) {
            active.sepAnchor.style.opacity = "0";
          } else {
            const kSep = Math.min(
              pathSamples.xs.length - 1,
              Math.max(0, Math.round(sepAt / pathSamples.res))
            );
            const sepX = pathSamples.xs[kSep];
            const sepY = pathSamples.ys[kSep];
            const sepAngle = pathSamples.angles[kSep];
            active.sepAnchor.setAttribute(
              "transform",
              `translate(${sepX.toFixed(1)} ${sepY.toFixed(1)}) rotate(${sepAngle.toFixed(1)})`
            );
            const distToPill = strip.split - sepAt;
            if (distToPill < 45) {
              active.sepAnchor.style.opacity = Math.max(0, distToPill / 35).toFixed(2);
            } else {
              active.sepAnchor.style.opacity = "1";
            }
          }
        }

        if (at >= strip.split) {
          active.el.style.opacity = "0";
        } else {
          const distToPill = strip.split - at;
          if (distToPill < 60) {
            const op = Math.max(0, distToPill / 45);
            active.el.style.opacity = op.toFixed(2);
          } else {
            active.el.style.opacity = "1";
          }
        }
      }

      // 2. Outbound money stream (continuous marquee on payout path using active mode's measured unit width)
      const activeUnitWidth = isWeScrollNow ? payoutWeScrollWidthRef.current : payoutTradWidthRef.current;
      const payoutOffset = -(shift % activeUnitWidth);
      if (payoutTradPathRef.current) {
        payoutTradPathRef.current.setAttribute("startOffset", `${payoutOffset.toFixed(1)}px`);
      }
      if (payoutWeScrollPathRef.current) {
        payoutWeScrollPathRef.current.setAttribute("startOffset", `${payoutOffset.toFixed(1)}px`);
      }
    };

    // Initialize visibility deterministically
    for (let i = 0; i < N; i++) {
      cached[i].under.el.style.visibility = "visible";
      cached[i].over.el.style.visibility = "hidden";
    }

    place(shiftRef.current);

    if (prefersReducedMotion()) return;

    const tickerCallback = (_time: number, deltaTime: number) => {
      if (!isVisibleRef.current) return;
      shiftRef.current += scene.speed * (deltaTime / 1000);
      place(shiftRef.current);
    };

    gsap.ticker.add(tickerCallback);
    return () => {
      gsap.ticker.remove(tickerCallback);
    };
  }, [scene, strip, isWide, uid]);

  // Pause hero ribbon ticker work when scrolled offscreen
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
      },
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Pill flip animation handler
  const handlePillClick = () => {
    if (showHint) {
      if (hintBounceRef.current && !prefersReducedMotion()) {
        gsap.to(hintBounceRef.current, {
          opacity: 0,
          scale: 0.94,
          y: -4,
          duration: 0.16,
          ease: "power2.in",
          onComplete: () => {
            setShowHint(false);
            onPillInteraction();
          },
        });
      } else {
        setShowHint(false);
        onPillInteraction();
      }
    } else if (!hasInteractedPill) {
      onPillInteraction();
    }

    const el = pillRef.current;
    if (!el) {
      onToggleMode();
      return;
    }

    gsap.timeline({ defaults: { ease: "power2.inOut" } })
      .to(el, {
        scaleX: 0.05,
        duration: 0.16,
        transformOrigin: "center center",
      })
      .call(() => {
        onToggleMode();
      })
      .to(el, {
        scaleX: 1,
        duration: 0.22,
        ease: "back.out(1.8)",
        transformOrigin: "center center",
      });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handlePillClick();
    }
  };

  // Thumbnail dimensions inside capsule for WeScroll mode
  const thumbSize = isWide ? 22 : 18;
  const thumbRadius = 4;

  // Mascot character layout metrics (aspect ratios: trad 786/699, weScroll 878/826)
  const { character } = scene;
  const tradW = character.width;
  const tradH = Math.round(tradW * (699 / 786));
  const tradX = character.cx - tradW / 2;
  const tradY = character.bottom - tradH;

  const weScrollW = Math.round(character.width * 1.10);
  const weScrollH = Math.round(weScrollW * (782 / 938));
  const weScrollX = character.cx - weScrollW / 2;
  const weScrollY = character.bottom - weScrollH;

  // Repetition count for payout stream to guarantee infinite seamless marquee
  const payoutReps = strip
    ? Math.max(2, Math.ceil((strip.payoutTotal + strip.payoutUnitWidth * 2) / strip.payoutUnitWidth) + 1)
    : 3;

  // Tooltip position directly anchored above the interactive pill
  const tooltipCaretGap = isWide ? 8 : 6;
  const tooltipX = scene.pill.cx;
  const tooltipY = scene.pill.cy - scene.pill.h / 2 - tooltipCaretGap;

  // Shared declarative capsule renderer for both under & over crossing layers (never reparented via DOM moves)
  const renderCapsules = (layerPrefix: "under" | "over") =>
    strip
      ? Array.from({ length: strip.count }).map((_, i) => {
          const tradItem = TRADITIONAL_CAPSULES[i % TRADITIONAL_CAPSULES.length];
          const weScrollItem = WESCROLL_CAPSULES[i % WESCROLL_CAPSULES.length];
          return (
            <g
              key={`${layerPrefix}-capsule-${i}`}
              className="pointer-events-none"
              style={{ visibility: layerPrefix === "over" ? "hidden" : "visible" }}
            >
              {/* Cylindrical curved outline */}
              <path
                className="capsule-outline"
                fill="rgba(16, 13, 12, 0.65)"
                strokeWidth="1.5"
              />

              {/* Traditional Mode: curved text with MorphText transition across loop turns */}
              <g className="capsule-trad-view">
                <RibbonMorphText
                  fromText={tradItem.text}
                  toText={tradItem.text}
                  fromPathHref={`#capsule-guide-from-${uid}-${i}`}
                  toPathHref={`#capsule-guide-to-${uid}-${i}`}
                  fromStartOffset="50%"
                  toStartOffset="50%"
                  fromTextAnchor="middle"
                  toTextAnchor="middle"
                  morphMode={morphMode}
                  textColor={CREAM}
                  morphColor="#f97316"
                  fontSize={scene.fontSize}
                  fontFamily="'Montserrat', 'Inter', sans-serif"
                  fontWeight="600"
                  letterSpacing="0.02em"
                  filterIdOverride={`capsule-morph-blur-${uid}-${i}`}
                />
              </g>

              {/* WeScroll. Mode: fixed-anchor thumbnail + MorphText transition across loop turns */}
              <g className="capsule-wescroll-view">
                <g className="capsule-thumb-anchor">
                  <image
                    href={weScrollItem.imageUrl}
                    x={-thumbSize / 2}
                    y={-thumbSize / 2}
                    width={thumbSize}
                    height={thumbSize}
                    preserveAspectRatio="xMidYMid slice"
                    clipPath={`url(#clip-thumb-${uid}-${i % WESCROLL_CAPSULES.length})`}
                  />
                  <rect
                    x={-thumbSize / 2}
                    y={-thumbSize / 2}
                    width={thumbSize}
                    height={thumbSize}
                    rx={thumbRadius}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="1.2"
                    strokeOpacity="0.8"
                  />
                </g>
                <RibbonMorphText
                  fromText={weScrollItem.text}
                  toText={weScrollItem.text}
                  fromPathHref={`#capsule-guide-from-${uid}-${i}`}
                  toPathHref={`#capsule-guide-to-${uid}-${i}`}
                  fromStartOffset={isWide ? "22px" : "18px"}
                  toStartOffset={isWide ? "22px" : "18px"}
                  fromTextAnchor="start"
                  toTextAnchor="start"
                  morphMode={morphMode}
                  textColor={CREAM}
                  morphColor="#ff77cd"
                  fontSize={scene.fontSize}
                  fontFamily="'Montserrat', 'Inter', sans-serif"
                  fontWeight="600"
                  letterSpacing="0.01em"
                  filterIdOverride={`capsule-morph-blur-${uid}-${i}`}
                />
              </g>

              {/* Separator star midway in the common gap between this capsule and trailing capsule */}
              <g className="capsule-sep-anchor">
                <text
                  className="capsule-separator-star select-none pointer-events-none"
                  dominantBaseline="central"
                  textAnchor="middle"
                  fontSize={scene.payoutFontSize}
                  fontFamily="'Montserrat', 'Inter', sans-serif"
                  fontWeight="600"
                >
                  ✦
                </text>
              </g>
            </g>
          );
        })
      : null;

  return (
    <div ref={containerRef} className="relative w-full h-full select-none" style={{ isolation: "isolate" }}>
      <svg
        viewBox={`0 0 ${scene.vbW} ${scene.vbH}`}
        data-mode={mode}
        className="brand-ribbon-svg w-full h-full overflow-visible"
        preserveAspectRatio="xMidYMax meet"
      >
        <defs>
          <style>{`
            .brand-ribbon-svg[data-mode="traditional"] .capsule-outline { stroke: #e4e4e7; }
            .brand-ribbon-svg[data-mode="traditional"] .capsule-trad-view { display: inline; }
            .brand-ribbon-svg[data-mode="traditional"] .capsule-wescroll-view { display: none; }
            .brand-ribbon-svg[data-mode="traditional"] .payout-trad-view { display: inline; }
            .brand-ribbon-svg[data-mode="traditional"] .payout-wescroll-view { display: none; }

            .brand-ribbon-svg[data-mode="wescroll"] .capsule-outline { stroke: #ffffff; }
            .brand-ribbon-svg[data-mode="wescroll"] .capsule-trad-view { display: none; }
            .brand-ribbon-svg[data-mode="wescroll"] .capsule-wescroll-view { display: inline; }
            .brand-ribbon-svg[data-mode="wescroll"] .payout-trad-view { display: none; }
            .brand-ribbon-svg[data-mode="wescroll"] .payout-wescroll-view { display: inline; }

            /* Capsule separator star between items */
            .brand-ribbon-svg[data-mode="traditional"] .capsule-separator-star {
              fill: #fdfbea;
              opacity: 0.9;
            }
            .brand-ribbon-svg[data-mode="wescroll"] .capsule-separator-star {
              fill: #ffffff;
              opacity: 0.95;
            }

            /* Revolving dynamic movement in outer shadow (tight black & orange aura) */
            @keyframes auraShadowOrbit {
              0% {
                filter: 
                  drop-shadow(0px -2.5px 3.5px rgba(249, 115, 22, 0.9))
                  drop-shadow(3.5px 1.5px 4.5px rgba(16, 13, 12, 0.95))
                  drop-shadow(-3px 1.5px 4px rgba(16, 13, 12, 0.9));
              }
              25% {
                filter: 
                  drop-shadow(2.5px 0px 3.5px rgba(249, 115, 22, 0.9))
                  drop-shadow(-1.5px 2.5px 4.5px rgba(16, 13, 12, 0.95))
                  drop-shadow(-2.5px -1.5px 4px rgba(234, 88, 12, 0.7));
              }
              50% {
                filter: 
                  drop-shadow(0px 2.5px 3.5px rgba(249, 115, 22, 0.9))
                  drop-shadow(-3.5px -1.5px 4.5px rgba(16, 13, 12, 0.95))
                  drop-shadow(2.5px -1.5px 4px rgba(16, 13, 12, 0.9));
              }
              75% {
                filter: 
                  drop-shadow(-2.5px 0px 3.5px rgba(249, 115, 22, 0.9))
                  drop-shadow(1.5px -2.5px 4.5px rgba(16, 13, 12, 0.95))
                  drop-shadow(3px 1.5px 4px rgba(234, 88, 12, 0.7));
              }
              100% {
                filter: 
                  drop-shadow(0px -2.5px 3.5px rgba(249, 115, 22, 0.9))
                  drop-shadow(3.5px 1.5px 4.5px rgba(16, 13, 12, 0.95))
                  drop-shadow(-3px 1.5px 4px rgba(16, 13, 12, 0.9));
              }
            }

            .pill-aura-layer {
              animation: auraShadowOrbit 4.5s ease-in-out infinite;
            }

            @keyframes auraOuterBreathe {
              0%, 100% {
                transform: scale(0.98);
                opacity: 0.85;
              }
              50% {
                transform: scale(1.03);
                opacity: 1;
              }
            }

            @keyframes auraCoreBreathe {
              0%, 100% {
                transform: scale(0.99);
                opacity: 0.9;
              }
              50% {
                transform: scale(1.02);
                opacity: 1;
              }
            }

            @keyframes auraCoronaPulse {
              0%, 100% {
                opacity: 0.85;
              }
              50% {
                opacity: 1;
              }
            }

            .aura-outer-pulse {
              transform-origin: 0px 0px;
              opacity: 0.85;
            }

            .aura-core-pulse {
              transform-origin: 0px 0px;
              opacity: 0.9;
            }

            .aura-corona-pulse {
              transform-origin: 0px 0px;
              opacity: 0.85;
            }
          `}</style>

          {/* Ethereal Tight Glowing Aura Gradients & Filters (Black & Electric Orange) */}
          <radialGradient id={`aura-outer-rad-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#100d0c" stopOpacity="0.9" />
            <stop offset="42%" stopColor="#f97316" stopOpacity="0.85" />
            <stop offset="70%" stopColor="#100d0c" stopOpacity="0.85" />
            <stop offset="90%" stopColor="#ea580c" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#100d0c" stopOpacity="0" />
          </radialGradient>

          <radialGradient id={`aura-core-rad-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fdfbea" stopOpacity="0.95" />
            <stop offset="35%" stopColor="#fb923c" stopOpacity="0.85" />
            <stop offset="68%" stopColor="#100d0c" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#100d0c" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={`aura-corona-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#100d0c" />
            <stop offset="25%" stopColor="#f97316" />
            <stop offset="50%" stopColor="#100d0c" />
            <stop offset="75%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#100d0c" />
          </linearGradient>

          <filter id={`aura-outer-blur-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3.8" />
          </filter>

          <filter id={`aura-core-blur-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.0" />
          </filter>

          <filter id={`aura-corona-blur-${uid}`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.0" />
          </filter>

          {/* Mascot bottom gradient blend mask for seamless ribbon integration */}
          <linearGradient id={`mascot-fade-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="75%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="92%" stopColor="#ffffff" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
          <mask id={`mascot-fade-mask-${uid}`} maskContentUnits="objectBoundingBox">
            <rect x="0" y="0" width="1" height="1" fill={`url(#mascot-fade-grad-${uid})`} />
          </mask>

          {/* Master continuous black ribbon path */}
          <path ref={geomRef} d={d} fill="none" id={`brand-geom-${uid}`} />
          {/* Payout output path (left-to-right geometry for upright textPath flow) */}
          <path ref={payoutGeomRef} d={payoutD} fill="none" id={`payout-geom-${uid}`} />

          {/* Guide paths & Gaussian blur filters for curved RibbonMorphText */}
          {strip &&
            Array.from({ length: strip.count }).map((_, i) => (
              <React.Fragment key={`capsule-guide-${i}`}>
                <path id={`capsule-guide-from-${uid}-${i}`} d="" fill="none" />
                <path id={`capsule-guide-to-${uid}-${i}`} d="" fill="none" />
                <filter
                  id={`capsule-morph-blur-${uid}-${i}`}
                  filterUnits="userSpaceOnUse"
                  x="-200"
                  y="-200"
                  width={scene.vbW + 400}
                  height={scene.vbH + 400}
                >
                  <feGaussianBlur stdDeviation="0" />
                </filter>
              </React.Fragment>
            ))}

          {/* Pill shadow */}
          <filter id={`pill-shadow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="6" floodOpacity="0.18" />
          </filter>

          {/* Tooltip drop shadow */}
          <filter id={`tooltip-shadow-${uid}`} x="-30%" y="-30%" width="160%" height="180%">
            <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#100d0c" floodOpacity="0.16" />
          </filter>

          {/* Inbound capsule clip path: clips anything extending past the pill into the left side */}
          <clipPath id={`capsule-inbound-clip-${uid}`}>
            <rect
              x={scene.pill.cx - scene.pill.w * 0.35}
              y="-2000"
              width="10000"
              height="4000"
            />
          </clipPath>

          {/* Payout stream clip path: money only emerges to the left of the pill */}
          <clipPath id={`payout-clip-${uid}`}>
            <rect
              x="-3000"
              y="-2000"
              width={scene.pill.cx + 3000 - scene.pill.w * 0.35}
              height="4000"
            />
          </clipPath>

          {/* Rounded clip paths for thumbnails */}
          {WESCROLL_CAPSULES.map((_, i) => (
            <clipPath key={`thumb-clip-${i}`} id={`clip-thumb-${uid}-${i}`}>
              <rect
                x={-thumbSize / 2}
                y={-thumbSize / 2}
                width={thumbSize}
                height={thumbSize}
                rx={thumbRadius}
              />
            </clipPath>
          ))}
        </defs>

        {/* Hidden measurement nodes for dual payout units */}
        <text
          ref={payoutTradMeasureRef}
          className="opacity-0 pointer-events-none absolute"
          fontSize={scene.payoutFontSize}
          fontFamily="'Montserrat', 'Inter', sans-serif"
          fontWeight="600"
          letterSpacing="0.02em"
          aria-hidden="true"
        >
          {TRADITIONAL_PAYOUTS.map((p) => `${p.text}\u00A0\u00A0✦\u00A0\u00A0`).join("")}
        </text>
        <text
          ref={payoutWeScrollMeasureRef}
          className="opacity-0 pointer-events-none absolute"
          fontSize={scene.payoutFontSize}
          fontFamily="'Montserrat', 'Inter', sans-serif"
          fontWeight="600"
          letterSpacing="0.02em"
          aria-hidden="true"
        >
          {WESCROLL_PAYOUTS.map((p) => `${p.text}\u00A0\u00A0✦\u00A0\u00A0`).join("")}
        </text>

        {/* 0. Brand Mascot Characters (underlay: sits solid behind ribbon band, naturally occluded without cutting edges) */}
        <g className="brand-mascot-layer pointer-events-none">
          {/* Traditional Stressed Mascot (working hard on ads) */}
          <image
            ref={tradMascotRef}
            href="/brand_mascot_traditional.webp"
            x={tradX}
            y={tradY}
            width={tradW}
            height={tradH}
            preserveAspectRatio="xMidYMid meet"
            className="select-none"
            style={{ transformOrigin: `${character.cx}px ${character.bottom}px` }}
          />

          {/* WeScroll. Relaxed Mascot (chill, hands behind head, eyes closed) */}
          <image
            ref={weScrollMascotRef}
            href="/brand_mascot_wescroll.webp"
            x={weScrollX}
            y={weScrollY}
            width={weScrollW}
            height={weScrollH}
            preserveAspectRatio="xMidYMid meet"
            className="select-none"
            style={{ transformOrigin: `${character.cx}px ${character.bottom}px` }}
          />
        </g>

        {/* 1. Base Continuous Black Ribbon */}
        <path
          d={d}
          fill="none"
          stroke={INK}
          strokeWidth={scene.band}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* 2. Under-layer Capsules (clipped cleanly at the sellr. pill checkpoint) */}
        <g ref={underCapsulesRef} clipPath={`url(#capsule-inbound-clip-${uid})`}>
          {renderCapsules("under")}
        </g>

        {/* 3. Over-band restated stroke (paints over incoming tail at crossing) */}
        <path
          ref={overBandRef}
          d={d}
          fill="none"
          stroke={INK}
          strokeWidth={scene.band}
          strokeLinecap="butt"
          strokeLinejoin="round"
        />

        {/* 4. Over-layer Capsules (descending flank & crossing, clipped at pill) */}
        <g ref={overCapsulesRef} clipPath={`url(#capsule-inbound-clip-${uid})`}>
          {renderCapsules("over")}
        </g>

        {/* 5. Left-side Payout Stream (Continuous marquee with elegant typography and inline '✦' separator matching creator ribbon) */}
        <g clipPath={`url(#payout-clip-${uid})`} className="pointer-events-none">
          {/* Traditional mode payout stream */}
          <text
            className="payout-trad-view"
            dominantBaseline="central"
            fontSize={scene.payoutFontSize}
            fontFamily="'Montserrat', 'Inter', sans-serif"
            fontWeight="600"
            letterSpacing="0.02em"
          >
            <textPath
              ref={payoutTradPathRef}
              href={`#payout-geom-${uid}`}
              startOffset="0px"
            >
              {Array.from({ length: payoutReps }).map((_, r) =>
                TRADITIONAL_PAYOUTS.map((p, idx) => (
                  <tspan key={`p-trad-${r}-${idx}`}>
                    <tspan fill={p.isProfit ? "#86efac" : "#fca5a5"}>{p.text}</tspan>
                    <tspan fill="#fdfbea" fillOpacity={0.9}>
                      {"\u00A0\u00A0✦\u00A0\u00A0"}
                    </tspan>
                  </tspan>
                ))
              )}
            </textPath>
          </text>

          {/* WeScroll. mode payout stream */}
          <text
            className="payout-wescroll-view"
            dominantBaseline="central"
            fontSize={scene.payoutFontSize}
            fontFamily="'Montserrat', 'Inter', sans-serif"
            fontWeight="600"
            letterSpacing="0.02em"
          >
            <textPath
              ref={payoutWeScrollPathRef}
              href={`#payout-geom-${uid}`}
              startOffset="0px"
            >
              {Array.from({ length: payoutReps }).map((_, r) =>
                WESCROLL_PAYOUTS.map((p, idx) => (
                  <tspan key={`p-wescroll-${r}-${idx}`}>
                    <tspan fill="#86efac">{p.text}</tspan>
                    <tspan fill="#ffffff" fillOpacity={0.95}>
                      {"\u00A0\u00A0✦\u00A0\u00A0"}
                    </tspan>
                  </tspan>
                ))
              )}
            </textPath>
          </text>
        </g>

        {/* 6. Interactive WeScroll. Pill Button (Checkpoint on flat lower run) */}
        <g
          ref={pillRef}
          transform={`translate(${scene.pill.cx} ${scene.pill.cy})`}
          onClick={handlePillClick}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          role="button"
          aria-label={`Switch Brand mode from ${mode === "traditional" ? "Traditional to WeScroll." : "WeScroll. to Traditional"}`}
          className="cursor-pointer outline-none group/pill"
          style={{ transformOrigin: `${scene.pill.cx}px ${scene.pill.cy}px` }}
        >
          {/* Explicit SVG keyboard focus ring (works reliably across browsers on <g>) */}
          <rect
            x={-scene.pill.w / 2 - 4}
            y={-scene.pill.h / 2 - 4}
            width={scene.pill.w + 8}
            height={scene.pill.h + 8}
            rx={(scene.pill.h + 8) / 2}
            fill="none"
            stroke="#f97316"
            strokeWidth="2"
            className="opacity-0 group-focus-visible/pill:opacity-100 transition-opacity duration-150 pointer-events-none"
          />
          {/* Luminous Ethereal Aura in WeScroll mode with dynamic rotating outer shadow movement */}
          {mode === "wescroll" && (
            <g className="pill-aura-layer pointer-events-none">
              {/* 1. Tight Outer Bloom: obsidian black and electric orange halo hugging the pill rim */}
              <rect
                x={-scene.pill.w / 2 - 6}
                y={-scene.pill.h / 2 - 5}
                width={scene.pill.w + 12}
                height={scene.pill.h + 10}
                rx={(scene.pill.h + 10) / 2}
                fill={`url(#aura-outer-rad-${uid})`}
                filter={`url(#aura-outer-blur-${uid})`}
                className="aura-outer-pulse"
              />

              {/* 2. Tight Core Aura: bright luminous golden-orange bloom */}
              <rect
                x={-scene.pill.w / 2 - 3}
                y={-scene.pill.h / 2 - 2.5}
                width={scene.pill.w + 6}
                height={scene.pill.h + 5}
                rx={(scene.pill.h + 5) / 2}
                fill={`url(#aura-core-rad-${uid})`}
                filter={`url(#aura-core-blur-${uid})`}
                className="aura-core-pulse"
              />

              {/* 3. Luminous Corona Stroke: smooth glowing perimeter halo */}
              <rect
                x={-scene.pill.w / 2 - 1}
                y={-scene.pill.h / 2 - 1}
                width={scene.pill.w + 2}
                height={scene.pill.h + 2}
                rx={(scene.pill.h + 2) / 2}
                fill="none"
                stroke={`url(#aura-corona-grad-${uid})`}
                strokeWidth="2"
                filter={`url(#aura-corona-blur-${uid})`}
                className="aura-corona-pulse"
              />
            </g>
          )}

          {/* Pill background */}
          <rect
            x={-scene.pill.w / 2}
            y={-scene.pill.h / 2}
            width={scene.pill.w}
            height={scene.pill.h}
            rx={scene.pill.h / 2}
            fill={mode === "traditional" ? "#18181b" : "#fdfbea"}
            stroke={mode === "traditional" ? "#52525b" : "#100d0c"}
            strokeWidth="2.5"
            filter={`url(#pill-shadow-${uid})`}
            className="transition-colors duration-200"
          />

          {/* Pill text */}
          <text
            textAnchor="middle"
            dominantBaseline="middle"
            fill={mode === "traditional" ? "#ffffff" : "#100d0c"}
            fontSize={scene.pill.fontSize}
            fontFamily="'Montserrat', 'Inter', sans-serif"
            fontWeight="800"
            letterSpacing="-0.01em"
            className="select-none pointer-events-none transition-colors duration-200"
          >
            {mode === "traditional" ? "Traditional" : "WeScroll."}
          </text>
        </g>

        {/* 7. First-Arrival Interactive Hint (Bouncing Tooltip pointing to pill) */}
        {showHint && (
          <g
            transform={`translate(${tooltipX} ${tooltipY})`}
            className="pointer-events-none"
          >
            <g ref={hintBounceRef} style={{ transformOrigin: "0px 0px" }}>
              {/* Tooltip bubble with seamless integrated downward caret */}
              <path
                d="M -5 -5 L -39 -5 A 7 7 0 0 1 -46 -12 L -46 -24 A 7 7 0 0 1 -39 -31 L 39 -31 A 7 7 0 0 1 46 -24 L 46 -12 A 7 7 0 0 1 39 -5 L 5 -5 L 0 0 Z"
                fill="#ffffff"
                stroke="#e4e4e7"
                strokeWidth="1.2"
                filter={`url(#tooltip-shadow-${uid})`}
              />
              <text
                x="0"
                y="-18"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#000000"
                fontSize="11"
                fontFamily="'Montserrat', 'Inter', sans-serif"
                fontWeight="700"
                letterSpacing="0.02em"
                className="select-none pointer-events-none"
              >
                click me! ✦
              </text>
            </g>
          </g>
        )}
      </svg>
    </div>
  );
};

export default BrandRibbon;
