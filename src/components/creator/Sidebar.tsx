import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Analytics01Icon,
  ArrowDown01Icon,
  CompassIcon,
  DashboardSquare01Icon,
  LockIcon,
  Login03Icon,
  Logout01Icon,
  Megaphone01Icon,
  MenuTwoLineIcon,
  ScissorIcon,
  SentIcon,
  Settings02Icon,
  SparklesIcon,
  Store01Icon,
  User03Icon,
  Wallet01Icon,
} from '@hugeicons/core-free-icons';
import { fetchCreatorProfile, CreatorProfile as ApiCreatorProfile, logout as logoutApi, getUserId } from '@/lib/api';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

interface NavLinkProps {
  to: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick?: () => void;
  badge?: React.ReactNode;
}

const NavLink: React.FC<NavLinkProps> = ({ to, icon, children, onClick, badge }) => {
  const location = useLocation();

  const isActive = (() => {
    if (to.includes('?')) {
      const [toPath, toQuery] = to.split('?');
      if (location.pathname !== toPath) return false;
      const toParams = new URLSearchParams(toQuery);
      const currentParams = new URLSearchParams(location.search);
      for (const [key, value] of toParams.entries()) {
        if (currentParams.get(key) !== value) return false;
      }
      return true;
    }
    return location.pathname === to && !location.search;
  })();

  return (
    <Link
      to={to}
      onClick={onClick}
      className={`flex items-center justify-between gap-2 px-3 py-2 min-h-[44px] rounded-xl text-[13.5px] font-helvetica transition-colors duration-150 group ${
        isActive
          ? 'bg-creator-pink/20 text-ink font-semibold border-r-2 border-cobalt'
          : 'text-slate font-medium hover:bg-black/[0.03] hover:text-ink'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`shrink-0 transition-colors duration-150 ${
            isActive ? 'text-cobalt' : 'text-steel group-hover:text-ink'
          }`}
        >
          {icon}
        </span>
        <span className="truncate">{children}</span>
      </div>
      {badge}
    </Link>
  );
};

export interface CreatorSidebarContentProps {
  onNavigate?: () => void;
}

export const CreatorSidebarContent: React.FC<CreatorSidebarContentProps> = ({ onNavigate }) => {
  const [user, setUser] = useState<ApiCreatorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const isSettingsActive = ['/creator/profile', '/creator/withdrawals', '/creator/store'].includes(location.pathname);
  const [settingsOpen, setSettingsOpen] = useState(isSettingsActive);

  useEffect(() => {
    if (isSettingsActive) {
      setSettingsOpen(true);
    }
  }, [isSettingsActive]);

  useEffect(() => {
    let isMounted = true;
    const loadProfile = async () => {
      if (!getUserId()) {
        if (isMounted) setLoading(false);
        return;
      }
      try {
        const profile = await fetchCreatorProfile();
        if (isMounted) setUser(profile);
      } catch (error) {
        console.error('Failed to fetch user profile for sidebar:', error);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogout = async () => {
    if (onNavigate) {
      onNavigate();
    }
    await logoutApi();
    navigate('/');
  };

  const isGuest = !user && !loading;
  const guestLockBadge = isGuest ? (
    <HugeiconsIcon
      icon={LockIcon}
      size={14}
      strokeWidth={1.8}
      className="text-steel group-hover:text-cobalt transition-colors duration-150 shrink-0"
      aria-hidden="true"
    />
  ) : null;

  return (
    <div className="flex flex-col h-full text-ink">
      {/* Brand Header */}
      <div className="flex items-center gap-2 mb-5 pt-0.5 pr-10 md:pr-0">
        <Link
          to={user ? '/creator/dashboard' : '/creator/campaigns'}
          onClick={onNavigate}
          className="flex items-center gap-2 min-h-[44px]"
        >
          <span className="font-display text-xl font-bold tracking-tight text-ink lowercase">
            sellr<span className="text-cobalt">.</span>
          </span>
          <span className="bg-creator-pink/25 text-ink-deep border border-creator-pink/50 font-mono text-[9.5px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider whitespace-nowrap">
            CREATOR
          </span>
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex flex-col gap-1 flex-grow overflow-y-auto overscroll-contain pr-1">
        <div className="mb-1 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
          Workspace
        </div>
        <div className="flex flex-col gap-1 mb-3">
          <NavLink
            to="/creator/dashboard"
            icon={<HugeiconsIcon icon={DashboardSquare01Icon} size={18} strokeWidth={1.8} aria-hidden="true" />}
            onClick={onNavigate}
          >
            Dashboard
          </NavLink>
          <NavLink
            to="/creator/submissions"
            icon={<HugeiconsIcon icon={SentIcon} size={18} strokeWidth={1.8} aria-hidden="true" />}
            onClick={onNavigate}
            badge={guestLockBadge}
          >
            Submissions
          </NavLink>
          <NavLink
            to="/creator/wallet"
            icon={<HugeiconsIcon icon={Wallet01Icon} size={18} strokeWidth={1.8} aria-hidden="true" />}
            onClick={onNavigate}
            badge={guestLockBadge}
          >
            Wallet &amp; Payouts
          </NavLink>
        </div>

        <div className="mt-2 mb-1 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
          Discover Deals
        </div>
        <div className="flex flex-col gap-1 mb-3">
          <NavLink
            to="/creator/campaigns"
            icon={<HugeiconsIcon icon={CompassIcon} size={18} strokeWidth={1.8} aria-hidden="true" />}
            onClick={onNavigate}
          >
            All Campaigns
          </NavLink>
          <NavLink
            to="/creator/campaigns?type=influencer"
            icon={<HugeiconsIcon icon={SparklesIcon} size={18} strokeWidth={1.8} aria-hidden="true" />}
            onClick={onNavigate}
          >
            UGC / Reels
          </NavLink>
          <NavLink
            to="/creator/campaigns?type=clipping"
            icon={<HugeiconsIcon icon={ScissorIcon} size={18} strokeWidth={1.8} aria-hidden="true" />}
            onClick={onNavigate}
          >
            Clipping Pools
          </NavLink>
          <NavLink
            to="/creator/affiliate-campaigns"
            icon={<HugeiconsIcon icon={Megaphone01Icon} size={18} strokeWidth={1.8} aria-hidden="true" />}
            onClick={onNavigate}
          >
            Affiliate Programs
          </NavLink>
        </div>

        <div className="mt-2 mb-1 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
          Growth &amp; Store
        </div>
        <div className="flex flex-col gap-1 mb-2">
          <NavLink
            to="/creator/affiliate-analytics"
            icon={<HugeiconsIcon icon={Analytics01Icon} size={18} strokeWidth={1.8} aria-hidden="true" />}
            onClick={onNavigate}
            badge={guestLockBadge}
          >
            Analytics
          </NavLink>
          <NavLink
            to="/creator/store"
            icon={<HugeiconsIcon icon={Store01Icon} size={18} strokeWidth={1.8} aria-hidden="true" />}
            onClick={onNavigate}
            badge={guestLockBadge}
          >
            My Storefront
          </NavLink>
        </div>

        {/* Inline Sidebar Settings Drawer */}
        <div className="mt-2">
          <button
            type="button"
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen((prev) => !prev)}
            className={`w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13.5px] font-helvetica transition-colors duration-150 cursor-pointer ${
              isSettingsActive
                ? 'bg-creator-pink/15 text-ink font-semibold'
                : 'text-slate font-medium hover:bg-black/[0.03] hover:text-ink'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <HugeiconsIcon
                icon={Settings02Icon}
                size={18}
                strokeWidth={1.8}
                className={`shrink-0 transition-transform duration-300 [transition-timing-function:var(--ease-in-out)] ${
                  settingsOpen ? 'rotate-45 text-cobalt' : 'text-steel'
                }`}
                aria-hidden="true"
              />
              <span className="truncate">Settings</span>
            </span>
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              size={15}
              strokeWidth={1.8}
              className={`shrink-0 text-steel transition-transform duration-300 [transition-timing-function:var(--ease-in-out)] ${
                settingsOpen ? 'rotate-180 text-ink' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <div
            className="inline-drawer-grid"
            data-open={settingsOpen ? 'true' : 'false'}
            aria-hidden={!settingsOpen}
          >
            <div className="inline-drawer-inner">
              <div className="pl-3 mt-1 mb-2 flex flex-col gap-1 border-l border-black/10 ml-4">
                <NavLink
                  to="/creator/profile"
                  icon={<HugeiconsIcon icon={User03Icon} size={16} strokeWidth={1.8} aria-hidden="true" />}
                  onClick={onNavigate}
                  badge={guestLockBadge}
                >
                  Profile &amp; Socials
                </NavLink>
                <NavLink
                  to="/creator/withdrawals"
                  icon={<HugeiconsIcon icon={Wallet01Icon} size={16} strokeWidth={1.8} aria-hidden="true" />}
                  onClick={onNavigate}
                  badge={guestLockBadge}
                >
                  Withdrawal Ledger
                </NavLink>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Bottom User Profile Card & Logout */}
      <div className="mt-auto pt-4 border-t border-black/10 flex flex-col gap-1.5">
        {isGuest ? (
          <Link
            to="/login?role=creator"
            onClick={onNavigate}
            className="group flex items-center justify-between gap-2 p-2.5 rounded-xl bg-well hover:bg-black/[0.05] border border-black/[0.08] hover:border-cobalt/35 transition-colors duration-150 min-h-[44px]"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="size-8 rounded-full bg-obsidian text-white font-mono font-bold flex items-center justify-center text-xs shrink-0">
                ?
              </div>
              <div className="overflow-hidden min-w-0">
                <p className="font-display font-semibold text-xs text-ink truncate">Guest Explorer</p>
                <p className="font-mono text-[10px] text-slate truncate">Sign in to earn</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-cobalt shrink-0">
              <span>Login</span>
              <HugeiconsIcon
                icon={Login03Icon}
                size={14}
                strokeWidth={2}
                className="icon-action-stepin shrink-0"
                aria-hidden="true"
              />
            </span>
          </Link>
        ) : (
          <Link
            to="/creator/profile"
            onClick={onNavigate}
            className="flex items-center gap-3 p-2.5 rounded-xl bg-well hover:bg-black/[0.05] border border-black/[0.08] hover:border-black/15 transition-colors duration-150 min-h-[44px]"
          >
            <div
              className={`size-9 rounded-full font-mono font-bold flex items-center justify-center text-xs border shrink-0 ${
                loading
                  ? 'bg-black/[0.08] border-black/[0.08]'
                  : 'bg-obsidian text-white border-black/10'
              }`}
            >
              {loading ? null : (user?.username?.[0] || 'C').toUpperCase()}
            </div>
            <div className="overflow-hidden min-w-0 flex-1">
              <p className="font-display font-semibold text-xs text-ink truncate">
                {loading ? 'Loading...' : user?.username || 'Creator'}
              </p>
              <p className="font-mono text-[10px] text-slate truncate">
                {loading ? 'creator workspace' : user?.email || 'creator@email.com'}
              </p>
            </div>
          </Link>
        )}

        {user && (
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl font-mono text-[11px] font-bold uppercase tracking-wider text-slate hover:bg-rose-50 hover:text-rose-700 border border-transparent hover:border-rose-500/25 transition-colors duration-150 w-full min-h-[44px] cursor-pointer"
          >
            <HugeiconsIcon icon={Logout01Icon} size={16} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
            <span>Logout</span>
          </button>
        )}
      </div>
    </div>
  );
};

export const MobileCreatorSidebar: React.FC = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Open Navigation Menu"
          className="min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center rounded-xl text-charcoal hover:text-ink hover:bg-black/[0.04] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
        >
          <HugeiconsIcon icon={MenuTwoLineIcon} size={20} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="p-5 w-[84vw] max-w-xs sm:w-72 bg-white text-ink border-r border-black/10 flex flex-col h-dvh overflow-hidden"
      >
        <SheetTitle className="sr-only">Creator Navigation</SheetTitle>
        <CreatorSidebarContent onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
};

export const CreatorSidebar: React.FC = () => {
  return (
    <aside className="fixed top-0 left-0 z-40 h-full w-[248px] flex-col border-r border-black/10 bg-white text-ink p-5 hidden md:flex">
      <CreatorSidebarContent />
    </aside>
  );
};

export default CreatorSidebar;
