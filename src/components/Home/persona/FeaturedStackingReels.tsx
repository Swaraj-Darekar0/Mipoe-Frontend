import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";
import RandomDoodleUnderline from "./RandomDoodleUnderline";
import HighlightedText from "./HighlightedText";
import { SquishyWord } from "./SquishySectionHeading";

gsap.registerPlugin(ScrollTrigger);

interface DropCard {
  id: string;
  brand: string;
  tagline: string;
  videoSrc: string;
  posterSrc: string;
  bgColor: string;
  btnBg: string;
  btnText: string;
  btnLabel: string;
  btnHref: string;
}

const DROPS: DropCard[] = [
  {
    id: "01",
    brand: "Label Ananya",
    tagline: "INDO-WESTERN DROP",
    videoSrc: "/assets/videos/desi_black_lehenga_trans.mp4",
    posterSrc: "/thumbnails/desi_black_trans_poster.webp",
    bgColor: "#0038ff", // Sellr Royal Blue frame
    btnBg: "#ff77cd",   // Sellr Hot Pink button
    btnText: "#000000",
    btnLabel: "EXPLORE CAMPAIGNS",
    btnHref: "/login?role=creator",
  },
  {
    id: "02",
    brand: "Noor Beauty",
    tagline: "EVERYDAY GRWM REELS",
    videoSrc: "/assets/videos/indian_genz_grwm_beauty.mp4",
    posterSrc: "/thumbnails/indian_genz_grwm_poster.webp",
    bgColor: "#ff5f04", // Sellr Vivid Orange frame
    btnBg: "#ffffff",   // High-contrast clean white button
    btnText: "#000000",
    btnLabel: "EXPLORE DROP",
    btnHref: "/login?role=creator",
  },
  {
    id: "03",
    brand: "Zari & Co.",
    tagline: "FESTIVE STYLING EDIT",
    videoSrc: "/assets/videos/indian_festive_grwm.mp4",
    posterSrc: "/thumbnails/indian_festive_grwm_poster.webp",
    bgColor: "#141418", // Cinema Charcoal frame with subtle white glow
    btnBg: "#ff77cd",   // Hot Pink button
    btnText: "#000000",
    btnLabel: "JOIN CAMPAIGN",
    btnHref: "/login?role=creator",
  },
];

/**
 * Shared GSAP quickTo scale helper using explicit scaleX/scaleY PropTweens
 * (avoids GSAP's "scale not eligible for reset" warning caused by shorthand decomposition).
 */
const useQuickScale = (ref: React.RefObject<HTMLElement | null>, duration: number) => {
  const setScale = useRef<(val: number) => void>(() => {});

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const toX = gsap.quickTo(el, "scaleX", { duration, ease: "power2.out" });
    const toY = gsap.quickTo(el, "scaleY", { duration, ease: "power2.out" });
    setScale.current = (val: number) => {
      toX(val);
      toY(val);
    };
    return () => {
      gsap.killTweensOf(el);
    };
  }, [ref, duration]);

  return setScale;
};

/**
 * Isolated Action Pill Component
 * Features:
 * - GSAP-driven button scale (1.06) with overwrite: "auto", completely avoiding CSS transition boundary oscillation
 * - Notifies parent card to freeze/neutralize card squish upon button hover
 * - Smooth RandomDoodleUnderline reveal
 */
const ReelActionPill: React.FC<{
  drop: DropCard;
}> = ({ drop }) => {
  const [isHovered, setIsHovered] = useState(false);
  const btnRef = useRef<HTMLAnchorElement>(null);
  const scaleTo = useQuickScale(btnRef, 0.2);

  const handleMouseEnter = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsHovered(true);
    scaleTo.current(1.05);
  };

  const handleMouseLeave = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsHovered(false);
    scaleTo.current(1);
  };

  return (
    <div className="relative inline-flex flex-col items-center p-1">
      <a
        ref={btnRef}
        href={drop.btnHref}
        onClick={(e) => e.stopPropagation()}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="group inline-flex items-center gap-2.5 px-5 py-2.5 min-h-[44px] rounded-full text-[12.5px] sm:text-[13.5px] font-sans font-black uppercase tracking-wider shadow-2xl cursor-pointer border border-black/10 select-none transform-gpu active:scale-[0.97] touch-manipulation"
        style={{ backgroundColor: drop.btnBg, color: drop.btnText }}
      >
        <span className="relative overflow-hidden w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center bg-black/15 shrink-0">
          <HugeiconsIcon
            icon={ArrowRight02Icon}
            size={12}
            strokeWidth={2.4}
            className="icon-action-conveyor-out"
            aria-hidden="true"
          />
          <HugeiconsIcon
            icon={ArrowRight02Icon}
            size={12}
            strokeWidth={2.4}
            className="icon-action-conveyor-in absolute"
            aria-hidden="true"
          />
        </span>
        <span>{drop.btnLabel}</span>
      </a>
      <RandomDoodleUnderline
        isHovered={isHovered}
        accentColor={drop.btnBg === "#ffffff" ? "#ff5f04" : "#ffffff"}
      />
    </div>
  );
};

/**
 * Desktop & Mobile Stacking Drop Card Component
 * Separates an unscaled outer pointer hitbox from the inner visual card so
 * cursor hover near edges or the CTA button never oscillates or flickers.
 */
const DesktopDropCard: React.FC<{
  drop: DropCard;
  index: number;
  total: number;
}> = ({ drop }) => {
  const cardVisualRef = useRef<HTMLDivElement>(null);
  const scaleTo = useQuickScale(cardVisualRef, 0.24);

  const canHover = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const handleCardEnter = () => {
    if (!canHover()) return;
    scaleTo.current(1.015);
  };

  const handleCardLeave = () => {
    if (!canHover()) return;
    scaleTo.current(1);
  };

  const handlePointerDown = () => {
    if (!canHover()) return;
    scaleTo.current(0.99);
  };

  const handlePointerUp = () => {
    if (!canHover()) return;
    scaleTo.current(1.015);
  };

  return (
    <div
      data-featured-slide
      onMouseEnter={handleCardEnter}
      onMouseLeave={handleCardLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onClick={() => {
        window.location.href = drop.btnHref;
      }}
      className="absolute inset-0 w-full h-full cursor-pointer select-none"
      style={{ backfaceVisibility: "hidden" }}
    >
      {/* Inner visual frame scales cleanly inside stable hitbox */}
      <div
        ref={cardVisualRef}
        className="w-full h-full rounded-[1.6rem] sm:rounded-[2rem] overflow-hidden border border-white/20 shadow-[0_20px_60px_rgba(0,0,0,0.7)] sm:shadow-[0_30px_90px_rgba(0,0,0,0.7)] p-2 sm:p-3.5 flex flex-col justify-between transform-gpu"
        style={{ backgroundColor: drop.bgColor, backfaceVisibility: "hidden" }}
      >
        {/* Full-Bleed Media Reel Container */}
        <div
          className="relative w-full h-full rounded-[1.2rem] sm:rounded-[1.4rem] overflow-hidden bg-black flex items-center justify-center"
          style={{ transform: "translateZ(0)", backfaceVisibility: "hidden" }}
        >
          <video
            src={drop.videoSrc}
            autoPlay
            loop
            muted
            playsInline
            poster={drop.posterSrc}
            className="w-full h-full object-cover opacity-95 pointer-events-none"
            style={{ backfaceVisibility: "hidden" }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

          {/* Bottom Flex Stack: Tagline, Brand Title & Action Button */}
          <div className="absolute inset-x-0 bottom-3.5 sm:bottom-5 px-4 sm:px-6 flex flex-col items-center justify-end z-20 pointer-events-none select-none">
            <span className="text-[9px] sm:text-[11px] font-mono uppercase tracking-[2px] sm:tracking-[3px] text-white/70 block mb-1">
              {drop.tagline}
            </span>
            <h3 className="text-2xl sm:text-4xl md:text-5xl font-display font-black uppercase tracking-tight text-white drop-shadow-[0_8px_24px_rgba(0,0,0,0.7)] mb-2 sm:mb-3 text-center">
              {drop.brand}
            </h3>
            <div className="pointer-events-auto">
              <ReelActionPill drop={drop} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const FeaturedStackingReels: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLDivElement>(null);
  const mobileBadgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const pin = pinRef.current;
    const root = rootRef.current;
    const badge = badgeRef.current;
    const mobileBadge = mobileBadgeRef.current;
    if (!section || !pin || !root) return;

    const cards = gsap.utils.toArray<HTMLElement>(root.querySelectorAll("[data-featured-slide]"));
    if (cards.length < 2) return;

    const mm = gsap.matchMedia();

    // 1. DESKTOP VIEW (>= 1024px): 3D Pinned Stacking Sequence & Perspective Tilt (UNCHANGED)
    mm.add("(min-width: 1024px)", () => {
      const g = 120; // z-depth step
      const t = 40;  // y-offset step
      const p = 1;

      // Initialize card positions in 3D perspective space
      cards.forEach((card, i) => {
        gsap.set(card, {
          z: -i * g,
          y: -i * t,
          zIndex: cards.length - i,
          autoAlpha: 1,
          transformOrigin: "center center",
        });
      });

      // Build 3D stacking scroll timeline
      const tl = gsap.timeline({ paused: true });

      cards.forEach((card, i) => {
        if (i === cards.length - 1) return;
        const w = i * p;

        // Slide the active card down out of view
        tl.to(
          card,
          {
            y: `+=${window.innerHeight * 0.9}`,
            ease: "power2.in",
            autoAlpha: 0,
            duration: p,
          },
          w
        );

        // Bring subsequent cards forward smoothly
        for (let j = i + 1; j < cards.length; j++) {
          const s = cards[j];
          tl.to(
            s,
            {
              z: `+=${g}`,
              y: `+=${t}`,
              ease: "power2.out",
              duration: p,
            },
            w
          );
        }
      });

      // ScrollTrigger pinning the stack
      const st = ScrollTrigger.create({
        trigger: pin,
        start: "top top",
        end: () => `+=${window.innerHeight * 2.5}`,
        pin: true,
        pinSpacing: true,
        scrub: 0.35,
        refreshPriority: 5,
        invalidateOnRefresh: true,
        onUpdate: (self) => tl.progress(self.progress),
      });

      // Interactive 3D tilt tracking cursor across card stack
      const tiltXTo = gsap.quickTo(root, "rotationX", { duration: 0.6, ease: "power3" });
      const tiltYTo = gsap.quickTo(root, "rotationY", { duration: 0.6, ease: "power3" });

      const onMouseMove = (e: MouseEvent) => {
        const rect = pin.getBoundingClientRect();
        const q = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        tiltXTo(-y * 6);
        tiltYTo(q * 10);
      };

      const onMouseLeave = () => {
        tiltXTo(0);
        tiltYTo(0);
      };

      pin.addEventListener("mousemove", onMouseMove, { passive: true });
      pin.addEventListener("mouseleave", onMouseLeave);

      return () => {
        st.kill();
        tl.kill();
        pin.removeEventListener("mousemove", onMouseMove);
        pin.removeEventListener("mouseleave", onMouseLeave);
      };
    });

    // 2. SCROLL-ONLY BADGE ROTATION (Synchronized for both Desktop and Mobile Badges)
    let badgeSt: ScrollTrigger | null = null;
    let badgeScrubTween: gsap.core.Tween | null = null;
    const activeBadges = [badge, mobileBadge].filter(Boolean);
    if (activeBadges.length > 0) {
      badgeScrubTween = gsap.fromTo(
        activeBadges,
        { rotation: 0 },
        { rotation: 720, ease: "none", paused: true }
      );
      badgeSt = ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        animation: badgeScrubTween,
        scrub: 0.2,
        refreshPriority: -1,
        invalidateOnRefresh: true,
      });
    }

    // 3. MOBILE & TABLET VIEW (< 1024px): Jitter-Free GSAP Scrubbed 3D Stacking
    mm.add("(max-width: 1023px)", () => {
      const g = 60; // compact z-depth step for mobile
      const t = 22; // compact y-offset step for mobile
      const p = 1.0;

      // Initialize card positions in 3D perspective space
      cards.forEach((card, i) => {
        gsap.set(card, {
          z: -i * g,
          y: -i * t,
          zIndex: cards.length - i,
          autoAlpha: 1,
          transformOrigin: "center center",
        });
      });

      // Build 3D stacking scroll timeline
      const tl = gsap.timeline({ paused: true });

      cards.forEach((card, i) => {
        if (i === cards.length - 1) return;
        const w = i * 1.2;

        // Slide the active card down out of view with smooth easing
        tl.to(
          card,
          {
            y: `+=${window.innerHeight * 0.72}`,
            ease: "power2.inOut",
            autoAlpha: 0,
            duration: p,
          },
          w
        );

        // Bring subsequent cards forward smoothly
        for (let j = i + 1; j < cards.length; j++) {
          const s = cards[j];
          tl.to(
            s,
            {
              z: `+=${g}`,
              y: `+=${t}`,
              ease: "power2.out",
              duration: p,
            },
            w
          );
        }
      });

      // Dwell buffer so Card 3 stays locked in focus before unpinning
      tl.to({}, { duration: 0.8 });

      // ScrollTrigger pinning the stack on mobile with smooth GSAP scrub
      const st = ScrollTrigger.create({
        trigger: pin,
        start: "top top",
        end: () => `+=${window.innerHeight * 2.8}`,
        pin: true,
        pinSpacing: true,
        scrub: 0.6,
        refreshPriority: 5,
        invalidateOnRefresh: true,
        animation: tl,
      });

      return () => {
        st.kill();
        tl.kill();
      };
    });

    return () => {
      if (badgeSt) badgeSt.kill();
      if (badgeScrubTween) badgeScrubTween.kill();
      mm.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="featured-drops"
      className="relative w-full bg-[#0a0a0c] text-white border-t border-white/10"
    >
      <div
        ref={pinRef}
        className="w-full h-[100svh] min-h-[480px] sm:min-h-[540px] flex flex-col justify-between pt-[calc(4.5rem+env(safe-area-inset-top))] sm:pt-24 lg:pt-12 pb-4 sm:pb-6 lg:pb-12 px-4 sm:px-6 md:px-12 max-w-7xl mx-auto box-border overflow-hidden relative"
      >
        {/* Top Centered Header Row with Squishy Physics & Signature Single-Color Chisel Highlight */}
        <div className="flex flex-col items-center justify-center text-center w-full pt-0.5 sm:pt-2 lg:pt-[clamp(16px,2.5svh,32px)] pb-0.5 shrink-0 select-none">
          <p className="font-serif italic text-white/80 text-[clamp(0.78rem,2.1svh,1.05rem)] lg:text-[clamp(0.95rem,min(1.4vw,2.1svh),1.25rem)] tracking-tight max-w-xl leading-snug">
            High-converting creator reels built for real brand ROI.
          </p>
          <h2 className="mt-1 sm:mt-1.5 text-[clamp(1.75rem,5svh,2.75rem)] lg:text-[clamp(2.5rem,min(5vw,7svh),4.75rem)] font-display font-black uppercase tracking-tight text-white leading-none flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <SquishyWord text="RECENT" />
            <HighlightedText colorClass="bg-white/20" textColorClass="text-white">
              CAMPAIGNS
            </HighlightedText>
          </h2>
        </div>

        {/* Mobile Centered Badge: Dynamically adaptive, horizontally centered & positioned slightly lower */}
        <div className="lg:hidden flex items-center justify-center w-full mt-2 sm:mt-3 mb-0.5 shrink-0 z-30 pointer-events-none select-none">
          <div
            ref={mobileBadgeRef}
            className="size-13 sm:size-15 will-change-transform translate-y-2 sm:translate-y-3"
            title="This is how we scroll"
          >
            <img
              src="/stickers/scroll.svg"
              alt="This is how we scroll rotating badge"
              className="w-full h-full object-contain filter invert opacity-90 drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]"
              draggable={false}
            />
          </div>
        </div>

        {/* Universal 3D Pinned Stack Container for both Mobile & Desktop */}
        <div className="relative w-full flex-1 flex items-center justify-center pb-2 pt-0.5 sm:py-4 min-h-[280px] sm:min-h-[360px]">
          <div
            ref={rootRef}
            className="relative w-[88vw] max-w-[340px] sm:max-w-2xl lg:max-w-4xl h-[52svh] sm:h-[clamp(320px,52svh,460px)] lg:h-[clamp(320px,54svh,480px)] max-h-[490px] min-h-[280px] perspective-[1000px] sm:perspective-[1400px] transform-style-3d"
          >
            {DROPS.map((drop, idx) => (
              <DesktopDropCard
                key={drop.id}
                drop={drop}
                index={idx}
                total={DROPS.length}
              />
            ))}
          </div>
        </div>

        {/* Desktop-Only Side Badge */}
        <div className="hidden lg:block absolute right-3 sm:right-6 xl:right-10 top-1/2 -translate-y-1/2 z-30 pointer-events-none select-none">
          <div
            ref={badgeRef}
            className="size-[clamp(80px,7.5vw,116px)] will-change-transform"
            title="This is how we scroll"
          >
            <img
              src="/stickers/scroll.svg"
              alt="This is how we scroll rotating badge"
              className="w-full h-full object-contain filter invert opacity-90 drop-shadow-[0_8px_24px_rgba(0,0,0,0.6)]"
              draggable={false}
            />
          </div>
        </div>
      </div>
    </section>
  );
};

export default FeaturedStackingReels;
