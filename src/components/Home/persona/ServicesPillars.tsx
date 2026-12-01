import React, { useEffect, useState } from "react";
import SlidingScribbleButton from "./SlidingScribbleButton";
import HighlightedText from "./HighlightedText";
import { SquishyWord } from "./SquishySectionHeading";
import { EdgeWarpVideoCarousel } from "./EdgeWarpVideoCarousel";

/**
 * Index-page "What We Deliver / WHAT WE DO" section featuring the full-bleed
 * gesture-driven EdgeWarpVideoCarousel fed automatically from `/assets/videos/v2`.
 */
export const ServicesPillars: React.FC = () => {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(min-width: 1024px)").matches : true
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <section
      id="services-pillars"
      className="relative w-full min-h-[100svh] lg:h-[100svh] lg:max-h-[100svh] lg:min-h-[560px] bg-[#f8f8f6] pt-16 sm:pt-20 lg:pt-[clamp(72px,8.5svh,96px)] pb-6 sm:pb-8 lg:pb-[clamp(16px,2.8svh,36px)] border-t border-black/5 flex flex-col justify-between items-center select-none overflow-x-clip lg:overflow-hidden"
    >
      <div className="w-full my-auto h-full flex flex-col justify-evenly lg:gap-[clamp(10px,2svh,24px)] items-center">
        {/* Services Section Heading with Squishy Physics & Signature Highlight */}
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 md:px-12 text-center shrink-0">
          {/* Subtitle: scales dynamically on both mobile (svh) and desktop (min of vw & svh) */}
          <p className="font-serif italic text-charcoal/80 text-[clamp(0.75rem,2.2svh,1.1rem)] lg:text-[clamp(0.95rem,min(1.6vw,2.4svh),1.65rem)] mb-0.5 tracking-normal">
            What We Deliver
          </p>
          {/* Heading: fluid svh-clamp on mobile, dual vw+svh adaptive clamp on desktop */}
          <h2 className="text-[clamp(1.6rem,5svh,2.25rem)] lg:text-[clamp(2.25rem,min(4.8vw,6.8svh),4.75rem)] font-display font-black uppercase tracking-tight text-ink leading-none flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
            <SquishyWord text="WHAT WE" />
            <HighlightedText colorClass="bg-[#0038ff]/20">
              DO
            </HighlightedText>
          </h2>
        </div>

        {/* Full-bleed edge-warped UGC video carousel (gesture + GSAP momentum, zero pills/arrows) */}
        <EdgeWarpVideoCarousel isDesktop={isDesktop} />

        {/* Centered Bottom CTA with Random Doodle Underline */}
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 md:px-12 mb-1 shrink-0 flex justify-center">
          <SlidingScribbleButton
            href="/login?role=creator"
            label="Explore Platform"
            accentColor="#0038ff"
          />
        </div>
      </div>
    </section>
  );
};

export default ServicesPillars;
