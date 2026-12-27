import { useEffect, useState } from "react";
import BrandLayout from "@/layouts/BrandLayout";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { 
  fetchBrandCampaigns, 
  deleteCampaign, 
  Campaign, 
  verifyDeposit, 
  getWalletBalance,
  getBrandProfile,
  BrandProfile,
  getAffiliateStatus,
  getCachedBrandProfile,
  getCachedBrandCampaigns,
  getCachedAffiliateStatus
} from "@/lib/api";
import WalletOverview from "@/components/brand/WalletOverview";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2 } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowUpRight01Icon,
  Building03Icon,
  Delete02Icon,
  InstagramIcon,
  LockIcon,
  Search01Icon,
  YoutubeIcon,
} from "@hugeicons/core-free-icons";
import { useToast } from "@/hooks/use-toast";
import { BrandOnboarding } from "@/components/brand/BrandOnboarding";
import { AffiliateOnboarding } from "@/components/brand/AffiliateOnboarding";
import { ProductCatalog } from "@/components/brand/ProductCatalog";
import { AffiliateCampaigns } from "@/components/brand/AffiliateCampaigns";
import { AffiliateCRM } from "@/components/brand/AffiliateCRM";
import { TaxInvoicesTab } from "@/components/brand/TaxInvoicesTab";
import { PortalPageHeader, MetricCell, StatusPill, ConfirmDialog } from "@/components/ui/PortalPrimitives";

const BrandDashboard = () => {
  const cachedProfile = getCachedBrandProfile();
  const cachedCampaigns = getCachedBrandCampaigns();
  const cachedAffiliate = getCachedAffiliateStatus();

  const [campaigns, setCampaigns] = useState<Campaign[]>(() => (Array.isArray(cachedCampaigns) ? cachedCampaigns : []));
  const [loading, setLoading] = useState(() => !cachedCampaigns);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteCampaign, setConfirmDeleteCampaign] = useState<Campaign | null>(null);
  const [walletBalance, setWalletBalance] = useState(0);
  const [campaignQuery, setCampaignQuery] = useState("");
  const [campaignStatusFilter, setCampaignStatusFilter] = useState<"all" | "active" | "pending" | "closed">("all");
  const [campaignTypeFilter, setCampaignTypeFilter] = useState<"all" | "clipping" | "influencer">("all");
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Onboarding States
  const [profile, setProfile] = useState<BrandProfile | null>(() => cachedProfile);
  const [profileLoading, setProfileLoading] = useState(() => !cachedProfile);
  const [activeTab, setActiveTab] = useState<"campaigns" | "affiliate_campaigns" | "product_catalog" | "affiliate_crm" | "affiliate_onboarding" | "tax_invoices">("campaigns");
  const [affiliateStatus, setAffiliateStatus] = useState<"not_started" | "completed">(() => cachedAffiliate?.status || "not_started");
  const [affiliateLoading, setAffiliateLoading] = useState(() => !cachedAffiliate);
  const [integrationType, setIntegrationType] = useState<"shopify" | "custom">(() => {
    if (cachedAffiliate?.has_shopify_token || cachedAffiliate?.shopify_shop) return "shopify";
    if (cachedAffiliate?.custom_api_key) return "custom";
    return "shopify";
  });

  const fetchBalance = async () => {
    try {
      const data = await getWalletBalance();
      setWalletBalance(data.balance);
    } catch (error) {
      console.error("Failed to fetch wallet", error);
    }
  };

  const verifyTransaction = async (orderId: string) => {
    try {
      toast({ title: "Verifying Payment", description: "Please wait..." });
      const data = await verifyDeposit(orderId);
      setWalletBalance(data.new_balance);
      toast({ 
        title: "Success!", 
        description: `Deposit verified. New Balance: ₹${data.new_balance}`, 
        className: "bg-emerald-600 border-emerald-500 text-white" 
      });
      navigate("/brand/dashboard", { replace: true });
    } catch (error: any) {
      toast({ title: "Verification Failed", description: error.message, variant: "destructive" });
    }
  };

  const loadProfile = async (silent = false) => {
    if (!silent) {
      setProfileLoading(true);
      setError("");
    }
    try {
      const [data, statusData] = await Promise.all([
        getBrandProfile(true),
        getAffiliateStatus(true).catch((err) => {
          console.warn("Non-fatal affiliate status fetch error:", err);
          return null;
        }),
      ]);
      setProfile(data);
      if (statusData) {
        setAffiliateStatus(statusData.status === "completed" ? "completed" : "not_started");
        if (statusData.has_shopify_token || statusData.shopify_shop) {
          setIntegrationType("shopify");
        } else if (statusData.custom_api_key) {
          setIntegrationType("custom");
        }
      } else {
        setAffiliateStatus("not_started");
      }
    } catch (err: any) {
      console.error("Failed to load brand profile or status", err);
      setError(err?.message || "Failed to load brand profile. Please refresh or sign in again.");
    } finally {
      if (!silent) setProfileLoading(false);
      setAffiliateLoading(false);
    }
  };

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam === "tax_invoices") {
      setActiveTab("tax_invoices");
      return;
    }

    const isPersonalAgency = profile?.category === "Personal Agency";
    if (isPersonalAgency || !tabParam || tabParam === "campaigns") {
      setActiveTab("campaigns");
      return;
    }

    if (tabParam === "affiliate_campaigns" || tabParam === "product_catalog" || tabParam === "affiliate_crm") {
      if (!affiliateLoading && affiliateStatus !== "completed") {
        setActiveTab("affiliate_onboarding");
        toast({
          title: "Affiliate Onboarding Required",
          description: "Complete your tracking & gateway onboarding to unlock affiliate campaigns.",
        });
        navigate("/brand/dashboard?tab=affiliate_onboarding", { replace: true });
      } else {
        setActiveTab(tabParam as any);
      }
    } else if (tabParam === "affiliate_onboarding") {
      if (!affiliateLoading && affiliateStatus === "completed") {
        setActiveTab("affiliate_campaigns");
      } else {
        setActiveTab("affiliate_onboarding");
      }
    }
  }, [searchParams, affiliateStatus, affiliateLoading, profile?.category]);

  useEffect(() => {
    const success = searchParams.get("success");
    const integration = searchParams.get("integration");
    const errorParam = searchParams.get("error");

    if (success === "true" && integration === "shopify") {
      toast({
        title: "Shopify Connected!",
        description: "Your Shopify store has been successfully integrated.",
        className: "bg-emerald-600 border-emerald-500 text-white"
      });
      loadProfile(true);
      setActiveTab("product_catalog");
      navigate("/brand/dashboard?tab=product_catalog", { replace: true });
    } else if (errorParam) {
      toast({
        title: "Shopify Integration Failed",
        description: errorParam,
        variant: "destructive"
      });
      navigate("/brand/dashboard", { replace: true });
    }
  }, [searchParams]);

  useEffect(() => {
    loadProfile(Boolean(cachedProfile));
  }, []);

  useEffect(() => {
    if (!profile) return;
    const status = profile.onboarding_status;
    
    if (status === "verifying_pan" || status === "pending_verification") {
      const interval = setInterval(() => {
        loadProfile(true);
      }, status === "verifying_pan" ? 3000 : 8000);
      return () => clearInterval(interval);
    }
  }, [profile?.onboarding_status]);

  useEffect(() => {
    if (profile?.onboarding_status === "verified") {
      const loadDashboardData = async () => {
        try {
          if (!cachedCampaigns) setLoading(true);
          const [campaignData, balanceData] = await Promise.all([
            fetchBrandCampaigns(),
            getWalletBalance()
          ]);
          setCampaigns(Array.isArray(campaignData) ? campaignData : []);
          setWalletBalance(balanceData.balance);

          const orderId = searchParams.get("order_id");
          if (orderId) {
            verifyTransaction(orderId);
          }
        } catch (err) {
          if (err instanceof Error) setError(err.message);
          else setError("An unknown error occurred");
        } finally {
          setLoading(false);
        }
      };
      loadDashboardData();
    }
  }, [profile?.onboarding_status]);

  const executeDeleteCampaign = async () => {
    if (!confirmDeleteCampaign) return;
    const target = confirmDeleteCampaign;
    const funds = target.funds_allocated || 0;
    try {
      setDeletingId(target.id);
      await deleteCampaign(target.id);
      setCampaigns(prev => prev.filter(c => c.id !== target.id));
      if (funds > 0) {
        await fetchBalance();
        toast({
          title: "Campaign Deleted",
          description: `Campaign deleted and ₹${funds.toLocaleString()} refunded to your wallet.`,
          className: "bg-emerald-600 border-emerald-500 text-white"
        });
      } else {
        toast({
          title: "Campaign Deleted",
          description: "The campaign has been permanently removed."
        });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unknown error occurred";
      setError(msg);
      toast({ title: "Delete Failed", description: msg, variant: "destructive" });
    } finally {
      setDeletingId(null);
      setConfirmDeleteCampaign(null);
    }
  };

  if (profileLoading && !profile) {
    return (
      <BrandLayout>
        <div className="flex flex-col items-center justify-center py-20 text-slate">
          <Loader2 className="w-8 h-8 animate-spin text-brand-blue mb-3" />
          <p className="font-medium text-sm">Loading compliance dashboard...</p>
        </div>
      </BrandLayout>
    );
  }

  if (!profile && error) {
    return (
      <BrandLayout>
        <div className="max-w-lg mx-auto my-12 p-6 bg-white rounded-2xl border border-rose-200 text-center space-y-4">
          <p className="font-display font-bold text-base text-rose-700">Unable to load Brand Profile</p>
          <p className="text-xs text-slate">{error}</p>
          <Button type="button" variant="brand" onClick={() => loadProfile(false)} className="min-h-[44px]">
            Retry Connection
          </Button>
        </div>
      </BrandLayout>
    );
  }

  // If Verified, render normal dashboard
  if (profile?.onboarding_status === "verified") {
    const isPersonalAgency = profile?.category === "Personal Agency";

    const renderApprovalPill = (campaign: Campaign) => {
      if (campaign.campaign_approval === "pending_approval") {
        return <StatusPill tone="warning" showDot>Pending Approval</StatusPill>;
      }
      if (campaign.campaign_approval === "rejected") {
        return (
          <span title={`Rejection Reason: ${campaign.rejection_reason || "Unspecified"}`}>
            <StatusPill tone="danger">Rejected</StatusPill>
          </span>
        );
      }
      if (campaign.is_active) {
        return <StatusPill tone="success" showDot>Active</StatusPill>;
      }
      return <StatusPill tone="neutral" showDot>Inactive</StatusPill>;
    };

    const totalLockedEscrow = campaigns.reduce((sum, c) => sum + (c.funds_allocated || 0), 0);
    const activeCampaignCount = campaigns.filter(
      (c) => c.campaign_approval === "approved" && c.is_active
    ).length;
    const totalVerifiedViews = campaigns.reduce((sum, c) => sum + (c.total_view_count || 0), 0);

    const normalizedQuery = campaignQuery.trim().toLowerCase();
    const clippingCount = campaigns.filter((c) => (c.campaign_type || "influencer") === "clipping").length;
    const ugcCount = campaigns.filter((c) => (c.campaign_type || "influencer") !== "clipping").length;

    const filteredCampaigns = campaigns.filter((campaign) => {
      const cType = campaign.campaign_type || "influencer";
      if (campaignTypeFilter === "clipping" && cType !== "clipping") {
        return false;
      }
      if (campaignTypeFilter === "influencer" && cType === "clipping") {
        return false;
      }
      if (campaignStatusFilter === "active" && !(campaign.campaign_approval === "approved" && campaign.is_active)) {
        return false;
      }
      if (campaignStatusFilter === "pending" && campaign.campaign_approval !== "pending_approval") {
        return false;
      }
      if (
        campaignStatusFilter === "closed" &&
        campaign.campaign_approval !== "rejected" &&
        !(campaign.campaign_approval === "approved" && !campaign.is_active)
      ) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        campaign.name?.toLowerCase().includes(normalizedQuery) ||
        campaign.platform?.toLowerCase().includes(normalizedQuery)
      );
    });

    return (
      <BrandLayout>
        <div className="w-full space-y-5">
          {activeTab === "campaigns" && (
            <>
              <PortalPageHeader
                eyebrow="01 // CAMPAIGN LEDGER"
                title="Campaign"
                highlighted="Performance"
                accent="brand"
                subtitle="Monitor active creator pools, locked escrow capital, and verified campaign views."
              />
              
              <WalletOverview balance={walletBalance} onRefresh={fetchBalance} />

              {/* 4-Card Portfolio Escrow Summary */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <MetricCell
                  label="Available Vault"
                  value={`₹${walletBalance.toLocaleString("en-IN")}`}
                  sublabel="Unallocated balance"
                  valueClassName="text-ink"
                />
                <MetricCell
                  label="Locked in Escrow"
                  value={`₹${totalLockedEscrow.toLocaleString("en-IN")}`}
                  sublabel="Across active pools"
                  valueClassName="text-brand-blue"
                />
                <MetricCell
                  label="Active Campaigns"
                  value={activeCampaignCount}
                  sublabel={`${campaigns.length} total campaigns`}
                />
                <MetricCell
                  label="Verified Views"
                  value={totalVerifiedViews.toLocaleString("en-IN")}
                  sublabel="Cumulative reach"
                  valueClassName="text-emerald-700"
                />
              </div>
              
              <div className="bg-white rounded-2xl border border-black/10 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
                {/* CRM Search, Category & Status Filter Toolbar */}
                {!loading && campaigns.length > 0 && (
                  <div className="p-4 sm:px-5 border-b border-black/[0.08] bg-[#fafafb] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center gap-1 rounded-xl bg-black/[0.04] p-1 border border-black/[0.06]">
                        {(
                          [
                            { id: "all", label: `All Pools (${campaigns.length})` },
                            { id: "clipping", label: `Clipping (${clippingCount})` },
                            { id: "influencer", label: `UGC / Influencer (${ugcCount})` },
                          ] as const
                        ).map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setCampaignTypeFilter(cat.id)}
                            className={`min-h-[34px] px-3 rounded-lg font-mono text-[10.5px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                              campaignTypeFilter === cat.id
                                ? "bg-white text-ink shadow-xs border border-black/10"
                                : "text-slate hover:text-ink"
                            }`}
                          >
                            {cat.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                      <div className="relative flex-1 max-w-sm">
                        <HugeiconsIcon
                          icon={Search01Icon}
                          size={16}
                          strokeWidth={1.8}
                          className="text-steel absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <Input
                          type="search"
                          value={campaignQuery}
                          onChange={(e) => setCampaignQuery(e.target.value)}
                          placeholder="Search campaigns by name or platform..."
                          aria-label="Search campaigns"
                          className="pl-9 min-h-[44px] sm:min-h-[38px] bg-white border-black/10 text-sm font-helvetica focus-visible:border-brand-blue"
                        />
                      </div>
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
                      {(
                        [
                          { id: "all", label: "All" },
                          { id: "active", label: "Active" },
                          { id: "pending", label: "Pending" },
                          { id: "closed", label: "Paused / Rejected" },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setCampaignStatusFilter(tab.id)}
                          className={`min-h-[40px] sm:min-h-[34px] px-3 rounded-xl font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap border transition-colors cursor-pointer ${
                            campaignStatusFilter === tab.id
                              ? "bg-brand-blue text-white border-brand-blue"
                              : "bg-white text-slate border-black/10 hover:text-ink hover:border-black/25"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                      </div>
                    </div>
                  </div>
                )}

                {error && <div className="text-rose-600 text-sm p-4 border-b border-black/10 bg-rose-50/50">{error}</div>}
                {loading ? (
                  <div className="p-10 text-center text-slate font-helvetica text-sm">Loading campaigns...</div>
                ) : campaigns.length === 0 ? (
                  <div className="p-10 sm:p-12 text-center text-slate">
                    <HugeiconsIcon icon={Building03Icon} size={36} strokeWidth={1.6} className="mx-auto text-steel mb-3" aria-hidden="true" />
                    <p className="font-display font-bold text-lg text-ink">No campaigns created yet</p>
                    <p className="font-helvetica text-slate text-sm mt-1 mb-5">Launch your first creator campaign to start generating verified views.</p>
                    <Link to="/brand/create">
                      <Button variant="brand" className="min-h-[44px]">Create Campaign</Button>
                    </Link>
                  </div>
                ) : filteredCampaigns.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <p className="font-display font-bold text-sm text-ink">No matching campaigns</p>
                    <p className="font-helvetica text-xs text-slate">Try clearing your search or selecting another status filter.</p>
                  </div>
                ) : (
                  <>
                    {/* Mobile Cards */}
                    <div className="divide-y divide-black/[0.06] sm:hidden">
                      {filteredCampaigns.map(campaign => (
                        <div key={campaign.id} className="p-4 space-y-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              {campaign.campaign_approval === "approved" ? (
                                <Link
                                  to={`/brand/dashboard/${campaign.id}`}
                                  className="group font-display font-bold text-sm text-brand-blue hover:underline inline-flex items-center gap-1 max-w-full"
                                >
                                  <span className="truncate">{campaign.name}</span>
                                  <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} strokeWidth={2} className="shrink-0 icon-action-lift" aria-hidden="true" />
                                </Link>
                              ) : (
                                <span className="text-sm font-semibold text-slate flex items-center gap-1.5 truncate">
                                  <HugeiconsIcon icon={LockIcon} size={14} strokeWidth={1.8} className="text-steel shrink-0" aria-hidden="true" />
                                  <span className="truncate">{campaign.name}</span>
                                </span>
                              )}
                              <div className="flex items-center gap-2 mt-1 font-helvetica text-xs text-slate">
                                <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-black/10 bg-black/[0.03] text-ink">
                                  {(campaign.campaign_type || "influencer") === "clipping" ? "Clipping" : "UGC"}
                                </span>
                                {campaign.platform.toLowerCase() === "instagram" ? (
                                  <HugeiconsIcon icon={InstagramIcon} size={14} strokeWidth={1.8} className="text-ink" aria-hidden="true" />
                                ) : (
                                  <HugeiconsIcon icon={YoutubeIcon} size={14} strokeWidth={1.8} className="text-rose-600" aria-hidden="true" />
                                )}
                                <span className="capitalize">{campaign.platform}</span>
                              </div>
                            </div>
                            {renderApprovalPill(campaign)}
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-black/5 text-xs">
                            <div>
                              <span className="text-[10px] font-mono text-steel uppercase block">Locked</span>
                              <span className="font-mono font-bold tabular-nums text-ink">
                                ₹{(campaign?.funds_allocated || 0).toLocaleString()}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] font-mono text-steel uppercase block">CPV</span>
                              <span className="font-mono font-semibold tabular-nums text-slate">₹{campaign.cpv}</span>
                            </div>
                            <div>
                              <span className="text-[10px] font-mono text-steel uppercase block">Verified Views</span>
                              <span className="font-mono font-semibold tabular-nums text-slate">
                                {(campaign.total_view_count || 0).toLocaleString()}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5 text-xs">
                            <span className="font-mono text-steel tabular-nums">
                              {campaign.deadline ? new Date(campaign.deadline).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              }) : "No deadline"}
                            </span>
                            <div className="flex items-center gap-2">
                              {campaign.campaign_approval === "approved" && (
                                <Link
                                  to={`/brand/dashboard/${campaign.id}`}
                                  className="min-h-[44px] px-3 rounded-xl bg-brand-blue/10 text-brand-blue border border-brand-blue/25 font-mono text-[11px] font-bold inline-flex items-center gap-1"
                                >
                                  <span>Inspect</span>
                                  <HugeiconsIcon icon={ArrowUpRight01Icon} size={13} strokeWidth={2} aria-hidden="true" />
                                </Link>
                              )}
                              <button
                                type="button"
                                className="min-h-[44px] px-3 rounded-xl text-rose-600 hover:bg-rose-50 border border-rose-500/20 font-semibold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                                onClick={() => setConfirmDeleteCampaign(campaign)}
                                disabled={deletingId === campaign.id}
                              >
                                <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.8} aria-hidden="true" />
                                <span>{deletingId === campaign.id ? "Deleting..." : "Delete"}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Table */}
                    <div className="hidden sm:block overflow-x-auto">
                      <table className="min-w-full divide-y divide-black/10">
                        <thead>
                          <tr className="bg-black/[0.02] border-b border-black/10">
                            <th className="px-3.5 py-3 text-left text-[10px] font-mono font-bold text-steel uppercase tracking-widest">Status</th>
                            <th className="px-3.5 py-3 text-left text-[10px] font-mono font-bold text-steel uppercase tracking-widest">Campaign</th>
                            <th className="px-3.5 py-3 text-left text-[10px] font-mono font-bold text-steel uppercase tracking-widest">Type</th>
                            <th className="px-3.5 py-3 text-left text-[10px] font-mono font-bold text-steel uppercase tracking-widest">Platform</th>
                            <th className="px-3.5 py-3 text-left text-[10px] font-mono font-bold text-steel uppercase tracking-widest">Locked</th>
                            <th className="px-3.5 py-3 text-left text-[10px] font-mono font-bold text-steel uppercase tracking-widest">CPV</th>
                            <th className="px-3.5 py-3 text-left text-[10px] font-mono font-bold text-steel uppercase tracking-widest">Views</th>
                            <th className="px-3.5 py-3 text-left text-[10px] font-mono font-bold text-steel uppercase tracking-widest">Deadline</th>
                            <th className="px-3.5 py-3 text-right text-[10px] font-mono font-bold text-steel uppercase tracking-widest">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/[0.06] bg-white">
                          {filteredCampaigns.map(campaign => (
                            <tr key={campaign.id} className="hover:bg-black/[0.02] transition-colors duration-150 group">
                              <td className="px-3.5 py-3 font-semibold whitespace-nowrap">
                                {renderApprovalPill(campaign)}
                              </td>
                              <td className="px-3.5 py-3 font-helvetica font-semibold text-ink max-w-[200px]">
                                {campaign.campaign_approval === "approved" ? (
                                  <Link to={`/brand/dashboard/${campaign.id}`} className="inline-flex items-center gap-1 hover:underline text-brand-blue font-semibold transition-colors duration-150 max-w-full">
                                    <span className="truncate">{campaign.name}</span>
                                    <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} strokeWidth={2} className="icon-action-lift opacity-70 group-hover:opacity-100 shrink-0" aria-hidden="true" />
                                  </Link>
                                ) : (
                                  <span className="text-slate cursor-not-allowed flex items-center gap-1.5 w-fit max-w-full" title="Campaign is pending approval or rejected.">
                                    <HugeiconsIcon icon={LockIcon} size={14} strokeWidth={1.8} className="text-steel shrink-0" aria-hidden="true" />
                                    <span className="truncate">{campaign.name}</span>
                                  </span>
                                )}
                              </td>
                              <td className="px-3.5 py-3 whitespace-nowrap">
                                <span className={`font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                                  (campaign.campaign_type || "influencer") === "clipping"
                                    ? "border-black/15 text-ink bg-black/[0.04]"
                                    : "border-brand-blue/25 text-brand-blue bg-brand-blue/10"
                                }`}>
                                  {(campaign.campaign_type || "influencer") === "clipping" ? "Clipping" : "UGC"}
                                </span>
                              </td>
                              <td className="px-3.5 py-3 whitespace-nowrap">
                                <span className="inline-flex items-center gap-1.5 font-helvetica text-xs text-slate font-medium">
                                  {campaign.platform.toLowerCase() === "instagram" ? (
                                    <HugeiconsIcon icon={InstagramIcon} size={14} strokeWidth={1.8} className="text-ink" aria-hidden="true" />
                                  ) : (
                                    <HugeiconsIcon icon={YoutubeIcon} size={14} strokeWidth={1.8} className="text-rose-600" aria-hidden="true" />
                                  )}
                                  <span className="capitalize">{campaign.platform}</span>
                                </span>
                              </td>
                              <td className="px-3.5 py-3 font-mono text-xs font-semibold tabular-nums text-ink whitespace-nowrap">
                                ₹{(campaign?.funds_allocated || 0).toLocaleString()}
                              </td>
                              <td className="px-3.5 py-3 font-mono text-xs font-medium tabular-nums text-slate whitespace-nowrap">₹{campaign.cpv}</td>
                              <td className="px-3.5 py-3 font-mono text-xs font-semibold tabular-nums text-ink whitespace-nowrap">{(campaign.total_view_count || 0).toLocaleString()}</td>
                              <td className="px-3.5 py-3 font-mono text-xs text-steel whitespace-nowrap tabular-nums">
                                {campaign.deadline ? new Date(campaign.deadline).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric'
                                }) : "—"}
                              </td>
                              <td className="px-3.5 py-3 whitespace-nowrap text-right">
                                <button
                                  type="button"
                                  className="text-rose-600 hover:text-rose-700 text-xs font-semibold hover:underline disabled:opacity-50 transition-colors duration-150 cursor-pointer inline-flex items-center gap-1"
                                  onClick={() => setConfirmDeleteCampaign(campaign)}
                                  disabled={deletingId === campaign.id}
                                >
                                  <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.8} aria-hidden="true" />
                                  <span>{deletingId === campaign.id ? "Deleting..." : "Delete"}</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          {!isPersonalAgency && (
            <>
              {(activeTab === "affiliate_onboarding" ||
                activeTab === "affiliate_campaigns" ||
                activeTab === "product_catalog" ||
                activeTab === "affiliate_crm") &&
                (affiliateLoading ? (
                  <div className="flex flex-col items-center justify-center py-20 text-slate">
                    <Loader2 className="w-7 h-7 animate-spin text-brand-blue mb-3" />
                    <p className="font-helvetica text-sm font-medium">Checking affiliate onboarding status...</p>
                  </div>
                ) : affiliateStatus !== "completed" ? (
                  <div className="space-y-4">
                    <div className="bg-brand-blue/[0.05] border border-brand-blue/25 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
                      <HugeiconsIcon icon={LockIcon} size={18} strokeWidth={1.8} className="text-brand-blue shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p className="font-display font-bold text-sm text-ink">
                          Affiliate Features Locked Until Onboarding Is Completed
                        </p>
                        <p className="font-helvetica text-xs text-slate mt-0.5">
                          Finish connecting your tracking integration below to unlock Affiliate Campaigns, Product Catalog, and Affiliate CRM.
                        </p>
                      </div>
                    </div>
                    <AffiliateOnboarding
                      onOnboardingCompleted={() => {
                        setAffiliateStatus("completed");
                        setActiveTab("affiliate_campaigns");
                        navigate("/brand/dashboard?tab=affiliate_campaigns");
                      }}
                    />
                  </div>
                ) : (
                  <>
                    {activeTab === "affiliate_campaigns" && (
                      <AffiliateCampaigns />
                    )}
                    {activeTab === "product_catalog" && (
                      <ProductCatalog integrationType={integrationType} />
                    )}
                    {activeTab === "affiliate_crm" && (
                      <AffiliateCRM />
                    )}
                  </>
                ))}
            </>
          )}

          {activeTab === "tax_invoices" && (
            <TaxInvoicesTab />
          )}
        </div>

        <ConfirmDialog
          open={Boolean(confirmDeleteCampaign)}
          onOpenChange={(open) => {
            if (!open) setConfirmDeleteCampaign(null);
          }}
          title="Delete Campaign"
          description={
            (confirmDeleteCampaign?.funds_allocated || 0) > 0
              ? `This campaign still has ₹${(confirmDeleteCampaign?.funds_allocated || 0).toLocaleString()} allocated. Deleting it will refund the full remaining budget to your wallet and permanently remove all campaign data.`
              : `Are you sure you want to delete "${confirmDeleteCampaign?.name}"? This action cannot be undone.`
          }
          confirmLabel="Delete Campaign"
          variant="destructive"
          loading={deletingId !== null}
          onConfirm={executeDeleteCampaign}
        />
      </BrandLayout>
    );
  }

  // Render Onboarding Wizard
  return (
    <BrandOnboarding 
      profile={profile} 
      onProfileUpdated={loadProfile} 
    />
  );
};

export default BrandDashboard;