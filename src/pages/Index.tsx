import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import PersonaHome from '@/components/Home/persona/PersonaHome';
import { PersonaProvider } from '@/components/Home/persona/PersonaContext';
import Footer from '@/components/Home/Footer';
import SmoothScroll from '@/components/SmoothScroll';
import { getRole, getUserId, checkAuthStatus } from "@/lib/api";

interface IndexProps {
  initialPersona?: "creator" | "brand";
}

const Index: React.FC<IndexProps> = ({ initialPersona }) => {
  const navigate = useNavigate();

  useEffect(() => {
    const checkUserSession = async () => {
      let role = getRole();
      let userId = getUserId();

      if (!role || !userId) {
        const session = await checkAuthStatus();
        if (session.authenticated && session.role) {
          role = session.role;
        }
      }

      if (role === "creator") {
        navigate("/creator/dashboard", { replace: true });
      } else if (role === "brand") {
        navigate("/brand/dashboard", { replace: true });
      }
    };

    checkUserSession();
  }, [navigate]);
  return (
    <PersonaProvider initialPersona={initialPersona}>
      <div className="bg-background-light dark:bg-background-dark text-dark-void dark:text-snow font-mono transition-colors duration-300 antialiased selection:bg-primary selection:text-snow min-h-screen">
        {/* ScrollSmoother owns the page's scrolling from here down. Note what
            that excludes: PersonaNavbar portals itself to <body>, OUTSIDE this
            wrapper, because the smoother transforms its content and a transformed
            ancestor breaks both `fixed` and `sticky`. Anything else that has to
            stay on screen belongs out there too. */}
        <SmoothScroll>
          {/* border-x is scoped to md+ : at mobile widths the page fills the
              viewport, so the rule sat hard against both screen edges and read as
              a stray vertical line beside the content rather than a page frame. */}
          <main className="w-full max-w-[1920px] mx-auto md:border-x border-dark-void dark:border-dusty-grey/30 min-h-screen flex flex-col relative">
            {/* 1. Header */}
            {/* <Header /> */}

            {/* 2. Persona-toggling Hero + Signaling Factor + Earnings Calculator + FAQ (sellr rebrand) */}
            <PersonaHome initialPersona={initialPersona} />

            {/* Old video Hero — superseded by PersonaHome above, kept in the codebase but not rendered */}
            {/* <Hero /> */}

            {/* 3. Horizontal 9:16 UGC Reel Clip Showcase */}
            {/* <UGCShowcase /> */}
          
            {/* 4. Manifesto Feature Split */}
            {/* <FeatureSplit /> */}
          
            {/* 5. Interaction Model Guide */}
            {/* <IllustratedGuide /> */}
          
            {/* 6. Comparison Matrix */}
            {/* <ComparisonMatrix /> */}
          
            {/* 7. Footer */}
            <Footer />
          </main>
        </SmoothScroll>
      </div>
    </PersonaProvider>
  );
};

export default Index;
