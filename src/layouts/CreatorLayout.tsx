import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft01Icon } from '@hugeicons/core-free-icons';
import CreatorSidebar, { MobileCreatorSidebar } from '@/components/creator/Sidebar';
import { fetchCreatorProfile, getUserId, CreatorProfile as ApiCreatorProfile } from '@/lib/api';

interface CreatorLayoutProps {
  children: React.ReactNode;
}

const CreatorLayout: React.FC<CreatorLayoutProps> = ({ children }) => {
  const [user, setUser] = useState<ApiCreatorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;
    const loadProfile = async () => {
      try {
        if (!getUserId()) {
          if (isMounted) setLoading(false);
          return;
        }
        const profile = await fetchCreatorProfile();
        if (isMounted) setUser(profile);
      } catch {
        // Guest mode or unauthenticated
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  const topLevelPaths = new Set(['/creator/dashboard', '/creator/campaigns']);
  const isNestedRoute = !topLevelPaths.has(location.pathname);

  const getFallbackBackPath = (): string => {
    if (location.pathname.startsWith('/creator/dashboard/')) return '/creator/campaigns';
    if (location.pathname.startsWith('/creator/submit/')) return '/creator/campaigns';
    if (location.pathname.startsWith('/creator/affiliate-campaigns/')) return '/creator/affiliate-campaigns';
    if (location.pathname === '/creator/withdrawals') return '/creator/wallet';
    return user ? '/creator/dashboard' : '/creator/campaigns';
  };

  const handleBack = () => {
    if (window.history.length > 2) {
      navigate(-1);
      return;
    }
    navigate(getFallbackBackPath());
  };

  const homePath = user ? '/creator/dashboard' : '/creator/campaigns';

  return (
    <div className="min-h-dvh bg-canvas text-ink flex flex-col md:flex-row overflow-x-hidden selection:bg-creator-pink/30 selection:text-ink">
      {/* Desktop sidebar (248px per Creator_DESIGN.md) */}
      <CreatorSidebar />

      {/* Sticky mobile topbar (56px) */}
      <header className="md:hidden sticky top-0 z-40 grid grid-cols-3 items-center min-h-[3.5rem] pt-[env(safe-area-inset-top)] px-4 bg-white/95 backdrop-blur-md border-b border-black/[0.08]">
        <div className="flex items-center justify-start min-w-0">
          <MobileCreatorSidebar />
        </div>

        <div className="flex items-center justify-center">
          <Link to={homePath} className="flex items-center gap-1.5 whitespace-nowrap min-h-[44px]">
            <span className="font-display text-lg font-bold tracking-tight text-ink lowercase">
              sellr<span className="text-cobalt">.</span>
            </span>
            <span className="bg-creator-pink/25 text-ink-deep border border-creator-pink/50 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
              CREATOR
            </span>
          </Link>
        </div>

        <div className="flex items-center justify-end">
          {loading ? (
            <div
              aria-label="Loading creator profile"
              className="size-8 rounded-full bg-black/[0.06] border border-black/10 flex items-center justify-center"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin text-steel" />
            </div>
          ) : user ? (
            <Link
              to="/creator/profile"
              aria-label="Creator profile"
              className="min-h-[44px] min-w-[44px] flex items-center justify-end rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
            >
              <div className="size-8 rounded-full bg-obsidian text-white font-mono font-bold flex items-center justify-center text-xs border border-black/10 hover:bg-cobalt transition-colors duration-150">
                {(user?.username?.[0] || 'C').toUpperCase()}
              </div>
            </Link>
          ) : (
            <Link
              to="/login?role=creator"
              className="font-mono text-[11px] font-bold uppercase tracking-wider text-ink hover:text-cobalt px-2.5 min-h-[44px] inline-flex items-center rounded-lg bg-well hover:bg-cobalt/[0.08] border border-black/10 hover:border-cobalt/30 transition-colors duration-150 whitespace-nowrap"
            >
              Sign In
            </Link>
          )}
        </div>
      </header>

      {/* Main content area */}
      <main className="flex-1 w-full md:ml-[248px] min-w-0 px-4 py-4 md:px-6 lg:px-8 md:py-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:pb-8">
        <div className="mx-auto w-full max-w-[1440px]">
          {isNestedRoute && (
            <div className="md:hidden mb-3">
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 -ml-2 rounded-xl font-helvetica text-xs font-semibold text-slate hover:text-ink hover:bg-black/[0.04] active:scale-[0.98] transition-all cursor-pointer"
              >
                <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={2} aria-hidden="true" />
                <span>Back</span>
              </button>
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
};

export default CreatorLayout;
