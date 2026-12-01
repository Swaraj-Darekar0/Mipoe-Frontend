import React, { useEffect, useRef } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Ensure ScrollTrigger is registered and immune to mobile URL-bar resizes
gsap.registerPlugin(ScrollTrigger);
if (typeof window !== "undefined") {
  ScrollTrigger.config({ ignoreMobileResize: true });
}

interface SmoothScrollProps {
  children: React.ReactNode;
  /** Seconds the content takes to catch up to the real scroll position. Defaults to 1.1 */
  smooth?: number;
}

/**
 * Global smooth scrolling powered by Lenis.
 * Synchronized directly with GSAP's ticker and ScrollTrigger.
 *
 * Unlike ScrollSmoother, Lenis does not transform a DOM wrapper with CSS translate3d,
 * meaning standard `position: fixed` and `position: sticky` work natively everywhere,
 * and ScrollTrigger pinning operates with zero jitter on both desktop and mobile viewports.
 */
const SmoothScroll: React.FC<SmoothScrollProps> = ({ children, smooth = 1.1 }) => {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    // Under prefers-reduced-motion, allow native scrolling without Lenis interpolation
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: smooth,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      touchMultiplier: 1.2,
      infinite: false,
    });
    lenisRef.current = lenis;

    // Direct synchronization: when Lenis scrolls, notify ScrollTrigger
    lenis.on("scroll", ScrollTrigger.update);

    // Sync GSAP ticker with Lenis raf
    const updateTicker = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(updateTicker);
    gsap.ticker.lagSmoothing(0);

    // Refresh ScrollTrigger once fonts and assets load
    document.fonts?.ready.then(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      gsap.ticker.remove(updateTicker);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [smooth]);

  return (
    <div id="smooth-wrapper" className="w-full min-h-dvh">
      <div id="smooth-content" className="w-full min-h-dvh">
        {children}
      </div>
    </div>
  );
};

export default SmoothScroll;
