import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Analytics01Icon,
  ArrowDown01Icon,
  Building03Icon,
  DashboardSquare01Icon,
  Invoice01Icon,
  LockIcon,
  Logout01Icon,
  Megaphone01Icon,
  MenuTwoLineIcon,
  ScissorIcon,
  Settings02Icon,
  ShoppingBag01Icon,
  SparklesIcon,
  UserMultipleIcon,
} from '@hugeicons/core-free-icons';
import {
  getBrandProfile,
  getAffiliateStatus,
  getCachedAffiliateStatus,
  BrandProfile,
  logout as logoutApi,
} from '@/lib/api';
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
  locked?: boolean;
}

const NavLink: React.FC<NavLinkProps> = ({ to, icon, children, onClick, locked = false }) => {
  const location = useLocation();

  const isActive = (() => {
    if (locked) return false;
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
    if (location.pathname !== to) return false;
    if (to === '/brand/dashboard') {
      const currentParams = new URLSearchParams(location.search);
      return !currentParams.has('tab');
    }
    return true;
  })();

  return (
    <Link
      to={to}
      onClick={onClick}
      className={`flex items-center gap-3 px-3 py-2 min-h-[44px] rounded-xl text-sm font-helvetica transition-colors duration-150 group ${
        isActive
          ? 'bg-brand-blue/[0.08] text-ink font-semibold border-r-2 border-brand-blue'
          : 'text-slate font-medium hover:bg-black/[0.03] hover:text-ink'
      }`}
    >
      <span
        className={`shrink-0 transition-all duration-150 icon-action-nudge ${
          isActive ? 'text-brand-blue' : 'text-steel group-hover:text-charcoal'
        }`}
      >
        {icon}
      </span>
      <span className="truncate flex-1">{children}</span>
      {locked && (
        <HugeiconsIcon
          icon={LockIcon}
          size={13}
          strokeWidth={1.8}
          className="shrink-0 text-steel"
          aria-label="Onboarding required"
        />
      )}
    </Link>
  );
};

interface LaunchButtonProps {
  to: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary';
}

const LaunchButton: React.FC<LaunchButtonProps> = ({
  to,
  icon,
  children,
  onClick,
  variant = 'primary',
}) => {
  const location = useLocation();
  const isActive = (location.pathname + location.search) === to;

  const activeStyles =
    variant === 'primary'
      ? 'bg-brand-blue text-white border border-brand-blue'
      : 'bg-ink text-white border border-ink';

  const inactiveStyles =
    variant === 'primary'
      ? 'bg-brand-blue/[0.08] text-ink hover:bg-brand-blue/[0.14] border border-brand-blue/25'
      : 'bg-black/[0.03] text-ink hover:bg-black/[0.06] border border-black/10';

  return (
    <Link
      to={to}
      onClick={onClick}
      className={`group flex items-center gap-2.5 px-3 py-2 min-h-[44px] rounded-xl text-xs font-helvetica font-semibold transition-colors duration-150 ${
        isActive ? activeStyles : inactiveStyles
      }`}
    >
      <span
        className={`shrink-0 icon-action-launch ${
          isActive
            ? 'text-white'
            : variant === 'primary'
            ? 'text-brand-blue'
            : 'text-charcoal'
        }`}
      >
        {icon}
      </span>
      <span className="truncate">{children}</span>
    </Link>
  );
};

export interface BrandSidebarContentProps {
  onNavigate?: () => void;
}

export const BrandSidebarContent: React.FC<BrandSidebarContentProps> = ({ onNavigate }) => {
  const [profile, setProfile] = useState<BrandProfile | null>(null);
  const [affiliateStatus, setAffiliateStatus] = useState<'not_started' | 'completed'>(
    () => getCachedAffiliateStatus()?.status || 'not_started'
  );
  const [affiliateLoaded, setAffiliateLoaded] = useState<boolean>(() => Boolean(getCachedAffiliateStatus()));
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;
    const loadProfile = async () => {
      try {
        const [data, affData] = await Promise.all([
          getBrandProfile(),
          getAffiliateStatus().catch(() => null),
        ]);
        if (isMounted) {
          setProfile(data);
          if (affData) {
            setAffiliateStatus(affData.status === 'completed' ? 'completed' : 'not_started');
          }
          setAffiliateLoaded(true);
        }
      } catch (error) {
        console.error('Failed to fetch brand profile for sidebar:', error);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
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

  const isSaas = profile?.category?.toLowerCase().includes('saas');
  const isPersonalAgency = profile?.category === 'Personal Agency';
  const affiliateLocked = affiliateLoaded && affiliateStatus !== 'completed';
  const location = useLocation();
  const isFinanceActive =
    location.pathname === '/brand/transactions' ||
    new URLSearchParams(location.search).get('tab') === 'tax_invoices';
  const [financeOpen, setFinanceOpen] = useState(isFinanceActive);

  useEffect(() => {
    if (isFinanceActive) {
      setFinanceOpen(true);
    }
  }, [isFinanceActive]);

  return (
    <div className="flex flex-col h-full text-ink">
      {/* Brand Header */}
      <div className="flex items-center gap-2 mb-5 pt-0.5 pr-10 md:pr-0">
        <Link to="/brand/dashboard" onClick={onNavigate} className="flex items-center gap-2 min-h-[44px]">
          <span className="font-display text-xl font-bold tracking-tight text-ink lowercase">
            sellr<span className="text-brand-blue">.</span>
          </span>
          <span className="bg-brand-blue/10 text-brand-blue border border-brand-blue/20 font-mono text-[9.5px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider whitespace-nowrap">
            BRAND PORTAL
          </span>
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex flex-col gap-1 flex-grow overflow-y-auto overscroll-contain pr-1">
        {/* Overview Section */}
        <div className="mb-1 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
          01 // OVERVIEW
        </div>
        <div className="flex flex-col gap-1 mb-2">
          <NavLink
            to="/brand/dashboard"
            icon={<HugeiconsIcon icon={DashboardSquare01Icon} size={16} strokeWidth={1.8} aria-hidden="true" />}
            onClick={onNavigate}
          >
            Dashboard
          </NavLink>
        </div>

        {/* Campaigns Section */}
        <div className="mt-2 mb-1 px-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
          02 // CAMPAIGNS
        </div>
        <div className="flex flex-col gap-1.5 mb-2">
          <LaunchButton
            to="/brand/create?type=influencer"
            icon={<HugeiconsIcon icon={SparklesIcon} size={15} strokeWidth={1.8} aria-hidden="true" />}
            onClick={onNavigate}
            variant="primary"
          >
            New UGC Campaign
          </LaunchButton>
          <LaunchButton
            to="/brand/create?type=clipping"
            icon={<HugeiconsIcon icon={ScissorIcon} size={15} strokeWidth={1.8} aria-hidden="true" />}
            onClick={onNavigate}
            variant="secondary"
          >
            New Clipping Pool
          </LaunchButton>
        </div>

        {/* Affiliate Settings Section */}
        {!isPersonalAgency && (
          <>
            <div className="mt-2 mb-1 px-3 flex items-center justify-between gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
              <span>03 // AFFILIATE</span>
              {affiliateLocked && (
                <span className="px-1.5 py-0.5 rounded bg-brand-blue/10 text-brand-blue text-[8.5px] tracking-wider">
                  Setup
                </span>
              )}
            </div>
            <div className="flex flex-col gap-1 mb-2">
              <NavLink
                to={affiliateLocked ? '/brand/dashboard?tab=affiliate_onboarding' : '/brand/dashboard?tab=affiliate_campaigns'}
                icon={<HugeiconsIcon icon={Megaphone01Icon} size={16} strokeWidth={1.8} aria-hidden="true" />}
                onClick={onNavigate}
                locked={affiliateLocked}
              >
                Affiliate Campaigns
              </NavLink>
              {!isSaas && (
                <NavLink
                  to={affiliateLocked ? '/brand/dashboard?tab=affiliate_onboarding' : '/brand/dashboard?tab=product_catalog'}
                  icon={<HugeiconsIcon icon={ShoppingBag01Icon} size={16} strokeWidth={1.8} aria-hidden="true" />}
                  onClick={onNavigate}
                  locked={affiliateLocked}
                >
                  Product Catalog
                </NavLink>
              )}
              <NavLink
                to={affiliateLocked ? '/brand/dashboard?tab=affiliate_onboarding' : '/brand/dashboard?tab=affiliate_crm'}
                icon={<HugeiconsIcon icon={UserMultipleIcon} size={16} strokeWidth={1.8} aria-hidden="true" />}
                onClick={onNavigate}
                locked={affiliateLocked}
              >
                Affiliate CRM
              </NavLink>
            </div>
          </>
        )}

        {/* Finance & Settings Inline Drawer */}
        <div className="mt-2">
          <button
            type="button"
            aria-expanded={financeOpen}
            onClick={() => setFinanceOpen((prev) => !prev)}
            className={`w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-helvetica transition-colors duration-150 cursor-pointer ${
              isFinanceActive
                ? 'bg-brand-blue/[0.06] text-ink font-semibold'
                : 'text-slate font-medium hover:bg-black/[0.03] hover:text-ink'
            }`}
          >
            <span className="flex items-center gap-3 min-w-0">
              <HugeiconsIcon
                icon={Settings02Icon}
                size={16}
                strokeWidth={1.8}
                className={`shrink-0 transition-transform duration-300 [transition-timing-function:var(--ease-in-out)] ${
                  financeOpen ? 'rotate-45 text-brand-blue' : 'text-steel'
                }`}
                aria-hidden="true"
              />
              <span className="truncate">Finance &amp; Tax</span>
            </span>
            <HugeiconsIcon
              icon={ArrowDown01Icon}
              size={15}
              strokeWidth={1.8}
              className={`shrink-0 text-steel transition-transform duration-300 [transition-timing-function:var(--ease-in-out)] ${
                financeOpen ? 'rotate-180 text-ink' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          <div
            className="inline-drawer-grid"
            data-open={financeOpen ? 'true' : 'false'}
            aria-hidden={!financeOpen}
          >
            <div className="inline-drawer-inner">
              <div className="pl-3 mt-1 mb-2 flex flex-col gap-1 border-l border-black/10 ml-4">
                <NavLink
                  to="/brand/transactions"
                  icon={<HugeiconsIcon icon={Analytics01Icon} size={16} strokeWidth={1.8} aria-hidden="true" />}
                  onClick={onNavigate}
                >
                  Transaction Log
                </NavLink>
                <NavLink
                  to="/brand/dashboard?tab=tax_invoices"
                  icon={<HugeiconsIcon icon={Invoice01Icon} size={16} strokeWidth={1.8} aria-hidden="true" />}
                  onClick={onNavigate}
                >
                  GST &amp; Invoices (ITC)
                </NavLink>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Brand User Footer Card */}
      <div className="mt-auto pt-4 border-t border-black/10 flex flex-col gap-1.5">
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-black/[0.03] border border-black/[0.08] min-h-[44px]">
          <div
            className={`size-9 rounded-full font-mono font-bold flex items-center justify-center text-xs border shrink-0 overflow-hidden ${
              loading
                ? 'bg-black/[0.08] border-black/[0.08]'
                : profile?.logo_url
                ? 'bg-white border-black/10'
                : 'bg-ink text-white border-black/10'
            }`}
          >
            {loading ? null : profile?.logo_url ? (
              <img src={profile.logo_url} alt={profile.username} className="w-full h-full object-cover" />
            ) : (
              (profile?.username?.[0] || 'B').toUpperCase()
            )}
          </div>
          <div className="overflow-hidden min-w-0 flex-1">
            <p className="font-display font-semibold text-xs text-ink truncate">
              {loading ? 'Loading...' : profile?.username || 'Brand'}
            </p>
            <p className="font-mono text-[10px] text-slate truncate">
              {loading ? 'brand workspace' : profile?.email || 'brand@email.com'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl font-mono text-[11px] font-bold uppercase tracking-wider text-slate hover:bg-rose-50 hover:text-rose-700 border border-transparent hover:border-rose-500/25 transition-colors duration-150 w-full min-h-[44px] cursor-pointer"
        >
          <HugeiconsIcon icon={Logout01Icon} size={16} strokeWidth={2} className="shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export const MobileBrandSidebar: React.FC = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  return (
    <header className="md:hidden sticky top-0 z-40 flex items-center justify-between min-h-[3.5rem] pt-[env(safe-area-inset-top)] px-3 sm:px-4 bg-white/95 backdrop-blur-md border-b border-black/10">
      <div className="w-11 flex items-center justify-start shrink-0">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Open Navigation Menu"
              className="min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center rounded-xl text-charcoal hover:text-ink hover:bg-black/[0.04] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              <HugeiconsIcon icon={MenuTwoLineIcon} size={20} strokeWidth={2} aria-hidden="true" />
            </button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="p-5 w-[84vw] max-w-xs sm:w-72 bg-white text-ink border-r border-black/10 flex flex-col h-dvh overflow-hidden"
          >
            <SheetTitle className="sr-only">Brand Navigation</SheetTitle>
            <BrandSidebarContent onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </div>

      <div className="flex items-center justify-center">
        <Link to="/brand/dashboard" className="flex items-center gap-2 whitespace-nowrap">
          <span className="font-display text-lg font-bold tracking-tight text-ink lowercase">
            sellr<span className="text-brand-blue">.</span>
          </span>
          <span className="bg-brand-blue/10 text-brand-blue border border-brand-blue/25 font-mono text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
            BRAND
          </span>
        </Link>
      </div>

      <div className="w-11 shrink-0" aria-hidden="true" />
    </header>
  );
};

export const BrandSidebar: React.FC = () => {
  return (
    <aside className="fixed top-0 left-0 z-40 h-full w-[248px] flex-col border-r border-black/10 bg-white text-ink p-5 hidden md:flex">
      <BrandSidebarContent />
    </aside>
  );
};

export default BrandSidebar;
