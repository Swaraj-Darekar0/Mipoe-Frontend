import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Analytics01Icon,
  ArrowLeft01Icon,
  Logout01Icon,
  MenuTwoLineIcon,
  Settings02Icon,
  Shield01Icon,
} from "@hugeicons/core-free-icons";
import { getBrandProfile, BrandProfile, logout as logoutApi, Campaign } from "@/lib/api";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export interface CampaignSidebarProps {
  campaign: Campaign | null;
  activeTab: "statistics" | "verification" | "settings";
  onTabChange: (tab: "statistics" | "verification" | "settings") => void;
  verificationCount?: number;
  isMobile?: boolean;
  onNavigate?: () => void;
}

export const CampaignSidebarContent: React.FC<CampaignSidebarProps> = ({
  campaign,
  activeTab,
  onTabChange,
  verificationCount = 0,
  onNavigate,
}) => {
  const [profile, setProfile] = useState<BrandProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;
    const loadProfile = async () => {
      try {
        const data = await getBrandProfile();
        if (isMounted) {
          setProfile(data);
        }
      } catch (error) {
        console.error("Failed to fetch brand profile for campaign sidebar:", error);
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
    await logoutApi();
    navigate("/");
  };

  const isClipping = campaign?.campaign_type?.toLowerCase() === "clipping";

  return (
    <div className="flex flex-col h-full text-ink">
      {/* Brand Header */}
      <div className="flex items-center gap-2 mb-4 pt-1 pr-10 md:pr-0">
        <Link to="/brand/dashboard" onClick={onNavigate} className="flex items-center gap-2 min-h-[44px]">
          <span className="font-display text-2xl font-bold tracking-tight text-ink lowercase">
            sellr<span className="text-brand-blue">.</span>
          </span>
          <span className="bg-brand-blue/10 text-brand-blue border border-brand-blue/25 font-mono text-[9.5px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
            Brand
          </span>
        </Link>
      </div>

      {/* Campaign Summary Card */}
      <div className="p-3 rounded-xl bg-black/[0.03] border border-black/[0.07] mb-5">
        <div className="flex items-center justify-between gap-1.5 mb-1.5">
          <span className="text-[10px] font-mono font-bold text-steel tabular-nums">
            #{campaign?.id ?? "---"}
          </span>
          <span
            className={`font-mono text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 border rounded-full ${
              isClipping
                ? "border-black/15 text-ink bg-white"
                : "border-brand-blue/25 text-brand-blue bg-brand-blue/10"
            }`}
          >
            {isClipping ? "Clipping" : "Influencer"}
          </span>
        </div>
        <p className="font-display font-bold text-xs text-ink truncate leading-snug" title={campaign?.name}>
          {campaign?.name || "Campaign Details"}
        </p>
        {campaign?.category && (
          <p className="font-mono text-[10px] text-slate uppercase tracking-wider mt-1 truncate">
            {campaign.category.replace("_", " / ")}
          </p>
        )}
      </div>

      {/* Campaign Navigation Tabs */}
      <div className="px-2 mb-2">
        <span className="text-[10px] font-mono uppercase font-bold text-steel tracking-[0.14em]">
          01 // Campaign Views
        </span>
      </div>
      <nav className="flex flex-col gap-1 flex-grow overflow-y-auto overscroll-contain pr-1">
        <button
          type="button"
          onClick={() => {
            onTabChange("statistics");
            onNavigate?.();
          }}
          className={`group w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-helvetica font-medium transition-colors duration-150 text-left cursor-pointer ${
            activeTab === "statistics"
              ? "bg-brand-blue/[0.08] text-ink font-semibold border-r-2 border-brand-blue"
              : "text-slate hover:bg-black/[0.03] hover:text-ink"
          }`}
        >
          <HugeiconsIcon
            icon={Analytics01Icon}
            size={16}
            strokeWidth={1.8}
            className={`shrink-0 icon-action-nudge ${activeTab === "statistics" ? "text-brand-blue" : "text-slate"}`}
            aria-hidden="true"
          />
          <span>Overview &amp; ROI</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onTabChange("verification");
            onNavigate?.();
          }}
          className={`group w-full min-h-[44px] flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-helvetica font-medium transition-colors duration-150 text-left cursor-pointer ${
            activeTab === "verification"
              ? "bg-brand-blue/[0.08] text-ink font-semibold border-r-2 border-brand-blue"
              : "text-slate hover:bg-black/[0.03] hover:text-ink"
          }`}
        >
          <div className="flex items-center gap-3">
            <HugeiconsIcon
              icon={Shield01Icon}
              size={16}
              strokeWidth={1.8}
              className={`shrink-0 icon-action-nudge ${activeTab === "verification" ? "text-brand-blue" : "text-slate"}`}
              aria-hidden="true"
            />
            <span>Content Verification</span>
          </div>
          {verificationCount > 0 && (
            <span
              className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                activeTab === "verification"
                  ? "bg-brand-blue text-white"
                  : "bg-brand-blue/10 text-brand-blue border border-brand-blue/20"
              }`}
            >
              {verificationCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            onTabChange("settings");
            onNavigate?.();
          }}
          className={`group w-full min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-helvetica font-medium transition-colors duration-150 text-left cursor-pointer ${
            activeTab === "settings"
              ? "bg-brand-blue/[0.08] text-ink font-semibold border-r-2 border-brand-blue"
              : "text-slate hover:bg-black/[0.03] hover:text-ink"
          }`}
        >
          <HugeiconsIcon
            icon={Settings02Icon}
            size={16}
            strokeWidth={1.8}
            className={`shrink-0 icon-action-nudge ${activeTab === "settings" ? "text-brand-blue" : "text-slate"}`}
            aria-hidden="true"
          />
          <span>Budget &amp; Settings</span>
        </button>
      </nav>

      {/* Brand User Footer Card */}
      <div className="mt-auto pt-4 border-t border-black/[0.08] flex flex-col gap-1.5">
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-black/[0.03] border border-black/[0.07]">
          <div className="size-9 rounded-full bg-brand-blue/10 text-brand-blue font-mono font-bold flex items-center justify-center text-sm border border-brand-blue/25 shrink-0 overflow-hidden">
            {loading ? (
              <div className="w-4 h-4 rounded-full bg-black/15" />
            ) : profile?.logo_url ? (
              <img src={profile.logo_url} alt={profile.username} className="w-full h-full object-cover" />
            ) : (
              (profile?.username?.[0] || "B").toUpperCase()
            )}
          </div>
          <div className="overflow-hidden min-w-0 flex-1">
            <p className="font-semibold text-xs text-ink truncate">{profile?.username || "Brand"}</p>
            <p className="font-mono text-[10px] text-slate truncate">{profile?.email || "brand@email.com"}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate hover:bg-rose-50 hover:text-rose-700 transition-colors w-full min-h-[44px] cursor-pointer"
        >
          <HugeiconsIcon icon={Logout01Icon} size={16} strokeWidth={1.8} aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export const MobileCampaignSidebar: React.FC<CampaignSidebarProps> = (props) => {
  const [open, setOpen] = useState(false);

  return (
    <header className="md:hidden sticky top-0 z-30 flex items-center justify-between min-h-[3.5rem] px-3 sm:px-4 bg-white/95 backdrop-blur-md border-b border-black/10">
      <div className="flex items-center justify-start gap-0.5 shrink-0">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Open Navigation Menu"
              className="min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center rounded-xl text-charcoal hover:text-ink hover:bg-black/[0.04] transition-colors focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
            >
              <HugeiconsIcon icon={MenuTwoLineIcon} size={20} strokeWidth={2} aria-hidden="true" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="p-5 w-72 bg-white border-r border-black/10 flex flex-col h-full overflow-hidden">
            <SheetTitle className="sr-only">Campaign Navigation</SheetTitle>
            <CampaignSidebarContent {...props} onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        <Link
          to="/brand/dashboard"
          className="group min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate hover:text-ink hover:bg-black/[0.04] transition-colors"
          title="Back to Dashboard"
          aria-label="Back to Dashboard"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={18} strokeWidth={2} className="icon-action-back" aria-hidden="true" />
        </Link>
      </div>

      <div className="flex items-center justify-center">
        <Link to="/brand/dashboard" className="flex items-center gap-2 min-h-[44px]">
          <span className="font-display text-xl font-bold tracking-tight text-ink lowercase">
            sellr<span className="text-brand-blue">.</span>
          </span>
          <span className="bg-brand-blue/10 text-brand-blue border border-brand-blue/25 font-mono text-[9.5px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
            Brand
          </span>
        </Link>
      </div>

      <div className="w-11 shrink-0" aria-hidden="true" />
    </header>
  );
};

export const CampaignSidebar: React.FC<CampaignSidebarProps> = (props) => {
  if (props.isMobile) {
    return <CampaignSidebarContent {...props} />;
  }

  return (
    <aside className="fixed top-0 left-0 z-40 h-full w-[248px] flex-col border-r border-black/10 bg-white p-5 hidden md:flex">
      <CampaignSidebarContent {...props} />
    </aside>
  );
};

export default CampaignSidebar;
