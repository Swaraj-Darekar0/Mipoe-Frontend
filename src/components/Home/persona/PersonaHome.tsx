import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PersonaProvider, useOptionalPersona, usePersona } from "./PersonaContext";
import PersonaNavbar from "./PersonaNavbar";
import HeroCreator from "./HeroCreator";
import HeroBrand from "./HeroBrand";
import SignalingCarousel from "./SignalingCarousel";
import FeaturedStackingReels from "./FeaturedStackingReels";
import ServicesPillars from "./ServicesPillars";
import EarningsCalculator from "./EarningsCalculator";
import FAQAccordion from "./FAQAccordion";
import { personaContent } from "./personaContent";

gsap.registerPlugin(ScrollTrigger);

const PersonaBody: React.FC = () => {
  const { persona } = usePersona();
  const content = personaContent[persona];

  // Switching persona swaps the entire page body, and the two personas are not
  // the same height — the creator hero is one viewport, the brand hero another,
  // and the FAQ answers differ in length. ScrollSmoother's scroll range is
  // measured rather than live, so it has to be told.
  //
  // After the crossfade, not during: `mode="wait"` unmounts the outgoing hero
  // before mounting the incoming one, so measuring on the persona change itself
  // measures the gap between them.
  useEffect(() => {
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 160);
    return () => window.clearTimeout(id);
  }, [persona]);

  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`top-${persona}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12, ease: "easeOut" }}
        >
          {persona === "creator" ? <HeroCreator /> : <HeroBrand />}
          <SignalingCarousel persona={persona} label={content.carouselLabel} intro={content.carouselIntro} steps={content.steps} />
        </motion.div>
      </AnimatePresence>

      {/* Shared sections stay mounted across persona switches so videos and ScrollTriggers never tear down or re-buffer */}
      <FeaturedStackingReels />
      <ServicesPillars />

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`bottom-${persona}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12, ease: "easeOut" }}
        >
          <EarningsCalculator persona={persona} />
          <FAQAccordion persona={persona} />
        </motion.div>
      </AnimatePresence>
    </>
  );
};

interface PersonaHomeProps {
  initialPersona?: "creator" | "brand";
}

const PersonaHome: React.FC<PersonaHomeProps> = ({ initialPersona }) => {
  const existingPersonaContext = useOptionalPersona();
  const inner = (
    <div className="font-body">
      <PersonaNavbar />
      <PersonaBody />
    </div>
  );

  if (existingPersonaContext) {
    return inner;
  }

  return (
    <PersonaProvider initialPersona={initialPersona}>
      {/* The Index page wrapper still carries the legacy `font-mono` class for
          the sections below; reset back to the Notion-spec Inter stack here
          so the persona redesign doesn't inherit the old terminal typeface. */}
      {inner}
    </PersonaProvider>
  );
};

export default PersonaHome;
