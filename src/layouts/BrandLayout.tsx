import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import BrandSidebar, { BrandSidebarContent } from "@/components/brand/Sidebar";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { MenuIcon } from "@/components/ui/morphing-icons";

interface BrandLayoutProps {
  children: React.ReactNode;
  sidebar?: "dashboard" | "none" | React.ReactNode;
  mobileSidebar?: React.ReactNode;
  fullWidth?: boolean;
}

const BrandLayout: React.FC<BrandLayoutProps> = ({
  children,
  sidebar = "dashboard",
  mobileSidebar,
  fullWidth = false,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  // 1. None Context: preserve a sticky mobile top bar with Back affordance on mobile, full-width canvas on desktop
  if (sidebar === "none") {
    return (
      <div className="min-h-dvh bg-canvas text-ink selection:bg-brand-blue/15 selection:text-ink overflow-x-hidden flex flex-col">
        <header className="md:hidden sticky top-0 z-40 grid grid-cols-3 items-center min-h-[3.5rem] pt-[env(safe-area-inset-top)] px-3 sm:px-4 bg-white/95 backdrop-blur-md border-b border-black/10">
          <div className="flex items-center justify-start">
            <Link
              to="/brand/dashboard"
              aria-label="Back to Dashboard"
              title="Back to Dashboard"
              className="group min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center rounded-xl text-charcoal hover:text-ink hover:bg-black/[0.04] transition-colors duration-150"
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                size={18}
                strokeWidth={2}
                className="icon-action-back"
                aria-hidden="true"
              />
            </Link>
          </div>
          <div className="flex items-center justify-center">
            <Link to="/brand/dashboard" className="flex items-center gap-1.5 whitespace-nowrap min-h-[44px]">
              <span className="font-display text-lg font-bold tracking-tight text-ink">
                WeScroll<span className="text-brand-blue">.</span>
              </span>
              <span className="bg-brand-blue/10 text-brand-blue border border-brand-blue/25 font-mono text-[9.5px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Brand
              </span>
            </Link>
          </div>
          <div className="w-11" aria-hidden="true" />
        </header>
        <main className={`flex-1 w-full ${fullWidth ? "" : "max-w-7xl mx-auto"} p-3 sm:p-4 md:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))]`}>
          {children}
        </main>
      </div>
    );
  }

  // 2. Custom element sidebar context (e.g. CampaignSidebar, AffiliateCampaignSidebar)
  const isCustomSidebar = typeof sidebar !== "string" && React.isValidElement(sidebar);
  const showMobileBack = isCustomSidebar || location.pathname === "/brand/create";

  return (
    <div className="min-h-dvh bg-canvas text-ink flex flex-col md:flex-row selection:bg-brand-blue/15 selection:text-ink overflow-x-hidden">
      {/* Desktop Sidebar */}
      {isCustomSidebar ? sidebar : <BrandSidebar />}

      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-40 grid grid-cols-3 items-center min-h-[3.5rem] pt-[env(safe-area-inset-top)] px-3 sm:px-4 bg-white/95 backdrop-blur-md border-b border-black/10">
        {/* Top Left: Toggle button + contextual left-col Back button (consistent Fitts's Law placement) */}
        <div className="flex items-center justify-start gap-0.5 shrink-0">
          {mobileSidebar ? (
            mobileSidebar
          ) : (
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open Navigation Menu"
                  className="min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center rounded-xl text-charcoal hover:text-ink hover:bg-black/[0.04] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/30"
                >
                  <MenuIcon open={mobileOpen} size={20} strokeWidth={2} />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="p-5 w-[84vw] max-w-xs sm:w-72 bg-white border-r border-black/10 flex flex-col h-dvh overflow-hidden">
                <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                {isCustomSidebar && React.isValidElement(sidebar) ? (
                  React.cloneElement(sidebar as React.ReactElement<any>, {
                    isMobile: true,
                    onNavigate: () => setMobileOpen(false),
                  })
                ) : (
                  <BrandSidebarContent onNavigate={() => setMobileOpen(false)} />
                )}
              </SheetContent>
            </Sheet>
          )}
          {showMobileBack && (
            <Link
              to="/brand/dashboard"
              className="group min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate hover:text-ink hover:bg-black/[0.04] transition-colors duration-150"
              title="Back to Dashboard"
              aria-label="Back to Dashboard"
            >
              <HugeiconsIcon
                icon={ArrowLeft01Icon}
                size={18}
                strokeWidth={2}
                className="icon-action-back"
                aria-hidden="true"
              />
            </Link>
          )}
        </div>

        {/* Center / Middle: WeScroll. logo with Brand badge */}
        <div className="flex items-center justify-center">
          <Link to="/brand/dashboard" className="flex items-center gap-1.5 whitespace-nowrap min-h-[44px]">
            <span className="font-display text-lg font-bold tracking-tight text-ink">
              WeScroll<span className="text-brand-blue">.</span>
            </span>
            <span className="bg-brand-blue/10 text-brand-blue border border-brand-blue/25 font-mono text-[9.5px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
              Brand
            </span>
          </Link>
        </div>

        <div className="w-11 shrink-0" aria-hidden="true" />
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full md:ml-[248px] min-w-0 min-h-dvh bg-canvas p-3 sm:p-4 md:p-5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className={fullWidth ? "w-full" : "max-w-7xl mx-auto"}>
          {children}
        </div>
      </main>
    </div>
  );
};

export default BrandLayout;
