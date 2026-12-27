import React, { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";

const POLICY_LINKS = [
  { to: "/terms", label: "Terms & Conditions" },
  { to: "/privacy", label: "Privacy Policy" },
  { to: "/cookie-policy", label: "Cookie Policy" },
];

interface LegalLayoutProps {
  title: string;
  lastUpdated: string;
  children: React.ReactNode;
}

/** Shared Light Paper Canvas page shell for the Terms, Privacy and Cookie policy pages. */
const LegalLayout: React.FC<LegalLayoutProps> = ({ title, lastUpdated, children }) => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-dvh bg-canvas text-slate flex flex-col">
      <header className="sticky top-0 z-40 border-b border-black/10 bg-white/95 backdrop-blur-md pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 sm:px-6 h-14 sm:h-16">
          <Link
            to="/"
            className="min-h-[44px] inline-flex items-center font-display text-xl font-bold tracking-tight text-ink hover:text-lava transition-colors duration-150"
          >
            WeScroll<span className="text-lava">.</span>
          </Link>
          <Link
            to="/"
            className="min-h-[44px] inline-flex items-center gap-1.5 px-2.5 -mr-2.5 rounded-xl font-mono text-xs font-semibold uppercase tracking-wider text-slate hover:text-ink hover:bg-black/[0.04] transition-colors duration-150"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} size={15} strokeWidth={2} aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 sm:px-6 py-8 sm:py-12 md:py-16 pb-[calc(3rem+env(safe-area-inset-bottom))]">
        <nav
          aria-label="Policy Documents"
          className="mb-8 flex flex-wrap gap-2 border-b border-black/10 pb-3"
        >
          {POLICY_LINKS.map(({ to, label }) => {
            const active = pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`min-h-[40px] inline-flex items-center px-3 py-1.5 rounded-xl font-mono text-xs font-bold uppercase tracking-wider transition-colors duration-150 ${
                  active
                    ? "bg-lava/10 text-lava border border-lava/25"
                    : "text-slate hover:text-ink hover:bg-black/[0.04] border border-transparent"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-ink">{title}</h1>
        <p className="mt-2 font-mono text-xs uppercase tracking-wider text-steel">
          Last updated: {lastUpdated}
        </p>

        <div className="mt-8 sm:mt-10 space-y-8 sm:space-y-10 text-sm leading-relaxed md:text-[15px] text-slate">
          {children}
        </div>

        <footer className="mt-14 border-t border-black/10 pt-8 text-xs text-steel">
          <p>
            Questions about this document? Write to{" "}
            <a href="mailto:info@wescroll.in" className="font-semibold text-lava hover:underline">
              info@wescroll.in
            </a>
            .
          </p>
          <p className="mt-4 font-mono uppercase tracking-wider text-steel/80">© 2026 WeScroll · Mumbai, India</p>
        </footer>
      </main>
    </div>
  );
};

/** Numbered content section with the shared Light Paper heading style. */
export const LegalSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-3">
    <h2 className="font-display text-lg font-bold tracking-tight text-ink">{title}</h2>
    {children}
  </section>
);

/** "The short version" callout — a plain-English summary shown before the full text. */
export const ShortVersion: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <aside className="rounded-2xl border border-lava/25 bg-lava/[0.04] p-5 md:p-6">
    <p className="mb-3 font-mono text-xs font-bold uppercase tracking-wider text-lava">The short version</p>
    <ul className="list-disc space-y-2 pl-5 text-ink/90">{children}</ul>
  </aside>
);

export default LegalLayout;
