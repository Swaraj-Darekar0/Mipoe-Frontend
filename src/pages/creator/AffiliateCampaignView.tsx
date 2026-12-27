import React, { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link, useSearchParams } from "react-router-dom";
import CreatorLayout from "@/layouts/CreatorLayout";
import { 
  getCreatorAffiliateCampaignById,
  getCreatorAffiliateCampaigns, 
  getCreatorConversions, 
  joinAffiliateCampaign,
  getCreatorAffiliateDemos,
  submitAffiliateDemo,
  fetchCreatorProfile,
  AffiliateDemoClip,
  AffiliateProfile,
  CreatorAffiliateCampaign,
  getUserId,
  checkAuthStatus
} from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  ArrowLeft, 
  Clock, 
  Coins, 
  Sparkles, 
  Target, 
  Award, 
  Layers, 
  Briefcase,
  AlertCircle,
  TrendingUp,
  Info,
  Loader2,
  LogIn,
  ShieldCheck
} from "lucide-react";
import { MetricCell, StatusPill } from "@/components/ui/PortalPrimitives";
import { CopyIcon } from "@/components/ui/morphing-icons";

const AffiliateCampaignView: React.FC = () => {
  const { campaign_id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  const [userId, setUserId] = useState<string | null>(() => getUserId());
  const [campaign, setCampaign] = useState<CreatorAffiliateCampaign | null>(null);
  const [conversions, setConversions] = useState<any[]>([]);
  const [demos, setDemos] = useState<AffiliateDemoClip[]>([]);
  const [affiliateProfile, setAffiliateProfile] = useState<AffiliateProfile | null>(null);
  const [demoUrl, setDemoUrl] = useState("");
  const [submittingDemo, setSubmittingDemo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [copied, setCopied] = useState(false);

  // Sync auth state
  useEffect(() => {
    let isMounted = true;
    const verifyUser = async () => {
      const currentId = getUserId();
      if (currentId) {
        if (isMounted) setUserId(currentId);
        return;
      }
      try {
        const res = await checkAuthStatus();
        if (isMounted && res.authenticated && res.user_id) {
          setUserId(res.user_id);
        }
      } catch {
        // Guest mode
      }
    };
    verifyUser();
    return () => {
      isMounted = false;
    };
  }, []);

  const loadCampaignData = useCallback(async () => {
    try {
      setLoading(true);
      const currentUserId = getUserId();
      const numericId = Number(campaign_id);
      const [directCamp, allConversions, demoRows, profData] = await Promise.all([
        getCreatorAffiliateCampaignById(numericId).catch(async () => {
          const allCamps = await getCreatorAffiliateCampaigns();
          return allCamps.find((c) => c.id === numericId) || null;
        }),
        currentUserId ? getCreatorConversions().catch(() => []) : Promise.resolve([]),
        currentUserId ? getCreatorAffiliateDemos(numericId).catch(() => []) : Promise.resolve([]),
        currentUserId ? fetchCreatorProfile().catch(() => null) : Promise.resolve(null),
      ]);

      if (!directCamp) {
        toast({
          title: "Error",
          description: "Affiliate campaign not found.",
          variant: "destructive"
        });
        navigate(currentUserId ? "/creator/affiliate-campaigns" : "/creator/campaigns");
        return;
      }

      setCampaign(directCamp);
      setDemos(demoRows);
      if (profData?.affiliate_profile) setAffiliateProfile(profData.affiliate_profile);
      const campaignConversions = allConversions.filter(
        (conv: any) => conv.campaign_id === numericId
      );
      setConversions(campaignConversions);
    } catch (err: any) {
      toast({
        title: "Load Error",
        description: err.message || "Failed to load campaign statistics.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [campaign_id, navigate, toast]);

  useEffect(() => {
    loadCampaignData();
  }, [loadCampaignData]);

  const handleJoin = async () => {
    const currentUserId = getUserId();
    if (!currentUserId) {
      const returnUrl = `/creator/affiliate-campaigns/${campaign_id}?join=true`;
      navigate(`/login?role=creator&redirect=${encodeURIComponent(returnUrl)}`);
      return;
    }
    if (!campaign) return;
    setJoining(true);
    try {
      await joinAffiliateCampaign(campaign.id);
      toast({
        title: "Joined!",
        description: "You are now part of this affiliate program.",
        className: "bg-emerald-600 border-emerald-500 text-white"
      });
      await loadCampaignData();
    } catch (err: any) {
      toast({
        title: "Failed to Join",
        description: err.message || "Something went wrong.",
        variant: "destructive"
      });
    } finally {
      setJoining(false);
    }
  };

  useEffect(() => {
    if (searchParams.get("join") === "true") {
      const currentUserId = getUserId();
      if (
        currentUserId &&
        campaign &&
        campaign.application_status !== "active" &&
        campaign.application_status !== "applied" &&
        campaign.application_status !== "rejected"
      ) {
        handleJoin();
      }
    }
  }, [searchParams, campaign]);

  const handleCopyLink = () => {
    if (!campaign || !campaign.affiliate_code) return;
    const referralUrl = `${window.location.origin}/affiliate/${campaign.affiliate_code}`;
    navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    toast({
      title: "Link Copied!",
      description: "Referral URL copied to clipboard.",
      className: "bg-emerald-600 border-emerald-500 text-white"
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmitDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaign || !demoUrl.trim()) return;
    setSubmittingDemo(true);
    try {
      await submitAffiliateDemo(campaign.id, demoUrl.trim());
      setDemoUrl("");
      toast({
        title: "Product Demo Submitted",
        description: `Enters Admin triage automatically once it crosses ${(campaign.min_views_threshold ?? 2500).toLocaleString()} views.`,
        className: "bg-emerald-600 border-emerald-500 text-white",
      });
      await loadCampaignData();
    } catch (err: unknown) {
      toast({
        title: "Submission Blocked",
        description: err instanceof Error ? err.message : "Could not submit demo reel.",
        variant: "destructive",
      });
    } finally {
      setSubmittingDemo(false);
    }
  };

  if (loading) {
    const spinner = (
      <div className="flex flex-col items-center justify-center h-[60vh] text-slate">
        <Loader2 className="w-6 h-6 animate-spin text-cobalt mb-3" />
        <p className="font-mono text-xs uppercase tracking-wider">Synchronizing campaign metrics...</p>
      </div>
    );
    if (!userId) {
      return (
        <div className="min-h-screen bg-canvas flex flex-col">
          <header className="h-16 border-b border-black/10 bg-white px-4 flex items-center justify-between">
            <Link to="/" className="font-display text-2xl font-bold tracking-tight text-ink">
              WeScroll<span className="text-cobalt">.</span>
            </Link>
          </header>
          <div className="flex-1 flex items-center justify-center">
            {spinner}
          </div>
        </div>
      );
    }
    return (
      <CreatorLayout>
        {spinner}
      </CreatorLayout>
    );
  }

  if (!campaign) return null;

  const totalEarnings = conversions.reduce((sum, c) => sum + c.commission_amount, 0);
  const totalSales = conversions.length;
  const daysLeft = Math.ceil(
    (new Date(campaign.deadline).getTime() - new Date().getTime()) / (1000 * 3600 * 24)
  );

  const affiliateContent = (
    <div className="space-y-6">
      {/* Desktop Breadcrumb Link (Mobile back handled cleanly by CreatorLayout header) */}
      <div className="hidden md:flex items-center">
        <Link 
          to={userId ? "/creator/affiliate-campaigns" : "/creator/campaigns"} 
          className="inline-flex items-center gap-2 font-helvetica text-xs font-semibold text-slate hover:text-ink transition-colors duration-150 min-h-[36px]"
        >
          <ArrowLeft className="w-4 h-4" />
          {userId ? "Back to Affiliate Programs" : "Back to Marketplace"}
        </Link>
      </div>

      {/* Campaign Hero Card */}
      <div className="rounded-[22px] bg-surface-soft p-1.5 border border-black/[0.08]">
        <div className="bg-white border border-black/[0.06] rounded-2xl p-5 sm:p-6 md:p-7 flex flex-col md:flex-row gap-6 md:gap-8 items-start">
          {/* Cover Image */}
          <div className="w-full md:w-56 aspect-video md:aspect-square bg-well rounded-2xl overflow-hidden shrink-0 border border-black/[0.08]">
            {campaign.image_url ? (
              <img 
                src={campaign.image_url} 
                alt={campaign.name} 
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full bg-surface-soft flex flex-col items-center justify-center text-steel">
                <Sparkles className="w-8 h-8 text-ink mb-1.5" />
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-steel">Affiliate</span>
              </div>
            )}
          </div>

          {/* Details */}
          <div className="space-y-5 flex-1 w-full min-w-0">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill tone="neutral">
                  Product Store
                </StatusPill>
                {campaign.application_status === "active" ? (
                  <StatusPill tone="success" showDot>Active Partner</StatusPill>
                ) : campaign.application_status === "applied" ? (
                  <StatusPill tone="warning" showDot>Applied (Reviewing)</StatusPill>
                ) : campaign.application_status === "rejected" ? (
                  <StatusPill tone="danger">Rejected</StatusPill>
                ) : (
                  <StatusPill tone="neutral">Open Program</StatusPill>
                )}
              </div>

              <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-ink leading-tight">
                {campaign.name}
              </h1>
              <p className="font-helvetica text-slate text-sm leading-relaxed max-w-2xl">
                {campaign.description || "Promote this program via your custom referral links and earn automated commissions."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-mono font-medium text-slate">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-steel" />
                <span>Deadline: {new Date(campaign.deadline).toLocaleDateString()} ({daysLeft > 0 ? `${daysLeft} days left` : "Ended"})</span>
              </div>
            </div>

            {/* CTA Join / Copy Panel */}
            <div className="bg-well border border-black/[0.08] rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              {campaign.application_status === "active" ? (
                <>
                  <div className="space-y-1 w-full sm:w-auto min-w-0">
                    <span className="text-[10px] font-mono text-steel font-bold block uppercase tracking-widest">Your Referral Link</span>
                    <span className="text-xs text-cobalt font-mono font-bold truncate block w-full sm:max-w-xs md:max-w-md">
                      {window.location.origin}/affiliate/{campaign.affiliate_code}
                    </span>
                  </div>
                  <Button
                    variant={copied ? "default" : "creator"}
                    onClick={handleCopyLink}
                    className={`w-full sm:w-auto font-display font-bold text-xs px-5 min-h-[44px] rounded-xl shrink-0 ${
                      copied ? "bg-emerald-600 hover:bg-emerald-600 text-white" : ""
                    }`}
                  >
                    <CopyIcon copied={copied} size={16} strokeWidth={1.8} className="mr-1.5" />
                    {copied ? "Copied Link" : "Copy Link"}
                  </Button>
                </>
              ) : campaign.application_status === "applied" ? (
                <>
                  <div className="space-y-1 w-full sm:w-auto text-left">
                    <span className="font-helvetica text-xs text-ink block font-semibold">Your application is under review</span>
                    <span className="font-helvetica text-[11px] text-slate block">Once approved, your custom referral link unlocks here.</span>
                  </div>
                  <Button
                    disabled
                    variant="outline"
                    className="w-full sm:w-auto font-semibold text-xs min-h-[44px] px-6 rounded-xl shrink-0"
                  >
                    <Clock className="w-4 h-4 mr-1.5 text-steel" />
                    Pending Approval
                  </Button>
                </>
              ) : campaign.application_status === "rejected" ? (
                <>
                  <div className="space-y-1 w-full sm:w-auto text-left">
                    <span className="font-helvetica text-xs text-rose-700 block font-semibold">Application Closed</span>
                    <span className="font-helvetica text-[11px] text-slate block">Your application was not approved for this campaign.</span>
                  </div>
                  <Button
                    disabled
                    className="w-full sm:w-auto bg-rose-50 text-rose-600 font-semibold text-xs min-h-[44px] px-6 rounded-xl shrink-0 border border-rose-200"
                  >
                    Rejected
                  </Button>
                </>
              ) : (
                <>
                  <div className="space-y-1 w-full sm:w-auto text-left">
                    <span className="font-helvetica text-xs text-ink block font-semibold">Ready to partner with this brand?</span>
                    <span className="font-helvetica text-[11px] text-slate block">
                      {!userId 
                        ? "Sign in with Google to generate your custom referral link."
                        : "Join to unlock tracking links and storefront listing."}
                    </span>
                  </div>
                  <Button
                    disabled={joining}
                    variant="creator"
                    onClick={handleJoin}
                    className="w-full sm:w-auto font-display font-bold text-xs min-h-[44px] px-6 rounded-xl shrink-0 flex items-center justify-center gap-2"
                  >
                    {!userId && <LogIn className="w-4 h-4" />}
                    {joining ? "Joining..." : !userId ? "Sign in to Join Campaign" : "Join Affiliate Program"}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-5">
        <MetricCell
          label="Your Earnings"
          value={`₹${totalEarnings.toLocaleString("en-IN")}`}
          sublabel="Cumulative commissions"
          valueClassName="text-emerald-600"
        />
        <MetricCell
          label="Total Referrals"
          value={totalSales}
          sublabel="Verified orders"
          valueClassName="text-ink"
        />
        <MetricCell
          label="Conversion Rate"
          value={totalSales > 0 ? "100%" : "0%"}
          sublabel="Checkout attribution"
        />
      </div>

      {/* Bottom Details Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Commission breakdown details */}
          <div className="bg-white border border-black/[0.08] rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="font-display font-bold text-ink text-base flex items-center gap-2">
              <Coins className="w-5 h-5 text-emerald-600" />
              Commission Breakdown
            </h3>
            
            <div className="bg-well p-4 border border-black/[0.06] rounded-2xl space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-helvetica text-xs text-slate font-medium block">
                    Verified sale commission ({campaign.rto_hold_days ?? 7}-day RTO escrow hold)
                  </span>
                  <span className="font-mono text-xl font-bold tabular-nums text-emerald-600 block mt-1">
                    {campaign.commission_type === "percentage" 
                      ? `${campaign.commission_value}% of sale value` 
                      : `₹${campaign.commission_value} fixed per sale`}
                  </span>
                </div>
                <div className="sm:text-right">
                  <span className="font-helvetica text-xs text-slate font-medium block">
                    Demo Honorarium ({(campaign.min_views_threshold ?? 2500).toLocaleString()}+ views)
                  </span>
                  <span className="font-mono text-base font-bold tabular-nums text-ink block mt-1">
                    ₹{(campaign.base_payout ?? 1000).toLocaleString()} base
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Product Demo Reels Card */}
          {campaign.application_status === "active" && (
            <div className="bg-white border border-black/[0.08] rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-ink text-base">
                    Product Demo Reels
                  </h3>
                  <p className="font-helvetica text-xs text-slate">
                    Demos posted within ±24h unlock ₹{(campaign.base_payout ?? 1000).toLocaleString()} after {(campaign.min_views_threshold ?? 2500).toLocaleString()} views & Admin check.
                  </p>
                </div>
                {affiliateProfile && (
                  <span className="font-mono text-[11px] font-semibold text-slate bg-well px-2.5 py-1 rounded-full border border-black/[0.06]">
                    L{affiliateProfile.level} · {affiliateProfile.daily_remaining}/{affiliateProfile.daily_cap} today
                  </span>
                )}
              </div>

              <form onSubmit={handleSubmitDemo} className="flex flex-col sm:flex-row gap-2.5">
                <Input
                  type="url"
                  placeholder="https://www.instagram.com/reel/..."
                  value={demoUrl}
                  onChange={(e) => setDemoUrl(e.target.value)}
                  disabled={submittingDemo || Boolean(affiliateProfile?.banned || affiliateProfile?.cooldown_active)}
                  required
                  className="flex-1"
                />
                <Button
                  type="submit"
                  variant="creator"
                  disabled={submittingDemo || Boolean(affiliateProfile?.banned || affiliateProfile?.cooldown_active)}
                  className="min-h-[40px] shrink-0"
                >
                  {submittingDemo ? "Submitting..." : "Submit Demo Reel"}
                </Button>
              </form>

              {demos.length > 0 && (
                <div className="space-y-2 pt-1">
                  {demos.map((d) => (
                    <div
                      key={d.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-well border border-black/[0.06] text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <a
                          href={d.clip_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-cobalt hover:underline truncate block"
                        >
                          {d.clip_url}
                        </a>
                        <span className="font-mono text-[11px] text-slate block mt-0.5 tabular-nums">
                          {d.view_count.toLocaleString()} / {(d.min_views_threshold ?? 2500).toLocaleString()} views · R_spread {(d.spread_ratio * 100).toFixed(2)}%
                        </span>
                        {d.feedback && (
                          <span className="font-helvetica text-[11px] text-rose-700 block mt-0.5">{d.feedback}</span>
                        )}
                      </div>
                      <StatusPill
                        tone={
                          d.status === "accepted"
                            ? "success"
                            : d.status === "rejected"
                            ? "danger"
                            : d.is_qualified
                            ? "warning"
                            : "neutral"
                        }
                      >
                        {d.status === "accepted"
                          ? d.base_payout_paid
                            ? `Approved · ₹${d.base_payout_amount}`
                            : "Approved"
                          : d.status === "rejected"
                          ? d.rejection_type === "hard"
                            ? "Hard Strike"
                            : "Soft Reject"
                          : d.is_qualified
                          ? "In Admin Queue"
                          : "Qualifying (<2.5K)"}
                      </StatusPill>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Referral Transactions Table */}
          <div className="bg-white border border-black/[0.08] rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="font-display font-bold text-ink text-base flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-cobalt" />
              Referral Conversions ({conversions.length})
            </h3>

            {conversions.length === 0 ? (
              <div className="bg-well p-8 border border-dashed border-black/15 rounded-2xl text-center text-slate">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 text-steel" />
                <p className="font-display font-bold text-xs text-ink">No referrals logged yet</p>
                <p className="font-helvetica text-[11px] text-slate mt-1">Share your referral link to start generating verified conversions.</p>
              </div>
            ) : (
              <>
                <div className="space-y-3 sm:hidden">
                  {conversions.map((conv) => (
                    <div key={conv.id} className="bg-well border border-black/[0.08] rounded-xl p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-helvetica font-bold text-ink text-sm truncate">{conv.product_name || "General Conversion"}</p>
                          <p className="font-mono text-[10px] text-steel truncate mt-0.5">{conv.order_id}</p>
                        </div>
                        <span className="font-mono font-bold tabular-nums text-sm text-emerald-600 shrink-0">+₹{conv.commission_amount}</span>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-black/5 text-xs">
                        <span className="font-mono text-slate">Order: ₹{conv.order_amount}</span>
                        <StatusPill
                          tone={
                            conv.status === "completed"
                              ? "success"
                              : conv.status === "pending_rto_hold" || conv.status === "insufficient_budget"
                              ? "warning"
                              : conv.status === "fraud_self_purchase" || conv.status === "rto_cancelled"
                              ? "danger"
                              : "neutral"
                          }
                        >
                          {conv.status === "completed"
                            ? "Cleared"
                            : conv.status === "pending_rto_hold"
                            ? `RTO Hold${conv.release_at ? ` · ${new Date(conv.release_at).toLocaleDateString()}` : ""}`
                            : conv.status === "rto_cancelled"
                            ? "RTO Cancelled"
                            : conv.status === "fraud_self_purchase"
                            ? "Blocked · Self-Order"
                            : conv.status === "insufficient_budget"
                            ? "Pending Funds"
                            : conv.status}
                        </StatusPill>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-black/10 text-steel font-mono font-bold uppercase tracking-widest text-[10px]">
                        <th className="py-3 px-4">Order ID</th>
                        <th className="py-3 px-4">Plan/Product</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">Commission</th>
                        <th className="py-3 px-4">Date</th>
                        <th className="py-3 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/[0.06] text-slate">
                      {conversions.map((conv) => (
                        <tr key={conv.id} className="hover:bg-well transition-colors duration-150">
                          <td className="py-3 px-4 font-mono text-steel">{conv.order_id}</td>
                          <td className="py-3 px-4 font-helvetica font-semibold text-ink">{conv.product_name || "General Conversion"}</td>
                          <td className="py-3 px-4 font-mono font-semibold tabular-nums text-ink">₹{conv.order_amount}</td>
                          <td className="py-3 px-4 font-mono font-bold tabular-nums text-emerald-600">+₹{conv.commission_amount}</td>
                          <td className="py-3 px-4 font-mono text-steel">{new Date(conv.created_at || conv.timestamp).toLocaleDateString()}</td>
                          <td className="py-3 px-4">
                            <StatusPill
                              tone={
                                conv.status === "completed"
                                  ? "success"
                                  : conv.status === "pending_rto_hold" || conv.status === "insufficient_budget"
                                  ? "warning"
                                  : conv.status === "fraud_self_purchase" || conv.status === "rto_cancelled"
                                  ? "danger"
                                  : "neutral"
                              }
                            >
                              {conv.status === "completed"
                                ? "Cleared"
                                : conv.status === "pending_rto_hold"
                                ? `RTO Hold${conv.release_at ? ` · ${new Date(conv.release_at).toLocaleDateString()}` : ""}`
                                : conv.status === "rto_cancelled"
                                ? "RTO Cancelled"
                                : conv.status === "fraud_self_purchase"
                                ? "Blocked · Self-Order"
                                : conv.status === "insufficient_budget"
                                ? "Pending Funds"
                                : conv.status}
                            </StatusPill>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Sidebar Plans info */}
        <div className="space-y-6">
          <div className="bg-white border border-black/[0.08] rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="font-display font-bold text-ink text-base flex items-center gap-2">
              <Layers className="w-5 h-5 text-cobalt" />
              Mapped Programs & Plans
            </h3>
            
            <div className="space-y-3">
              {campaign.products && campaign.products.length > 0 ? (
                campaign.products.map(p => (
                  <div key={p.id} className="bg-well p-4 border border-black/[0.06] rounded-2xl flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="font-helvetica font-bold text-ink text-xs block truncate">{p.name}</span>
                      <span className="text-[10px] font-mono text-steel block mt-0.5">Plan ID: {p.id}</span>
                    </div>
                    <span className="font-mono font-bold tabular-nums text-sm text-ink shrink-0">₹{p.price}</span>
                  </div>
                ))
              ) : (
                <p className="font-helvetica text-xs text-slate">All sales conversion events qualify.</p>
              )}
            </div>
          </div>

          <div className="bg-white border border-black/[0.08] rounded-2xl p-5 sm:p-6 space-y-4">
            <h3 className="font-display font-bold text-ink text-base flex items-center gap-2">
              <Target className="w-5 h-5 text-cobalt" />
              Creator Requirements
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 border-b border-black/[0.06] text-xs gap-4">
                <span className="font-helvetica text-slate font-medium">Follower Cap</span>
                <span className="text-ink font-mono font-bold text-right">
                  {campaign.creator_requirements?.min_followers 
                    ? `${campaign.creator_requirements.min_followers.toLocaleString()}+ followers`
                    : "Open to all"}
                </span>
              </div>
              
              <div className="flex items-center justify-between py-2 text-xs gap-4">
                <span className="font-helvetica text-slate font-medium">Platform Focus</span>
                <span className="text-ink font-helvetica font-bold text-right">
                  {campaign.creator_requirements?.platform || "Any"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (!userId) {
    return (
      <div className="min-h-screen bg-canvas text-ink flex flex-col font-sans selection:bg-creator-pink/30 selection:text-ink">
        <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-black/[0.08]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
              <Link to="/" className="font-display text-2xl font-bold tracking-tight text-ink shrink-0">
                WeScroll<span className="text-cobalt">.</span>
              </Link>
              <div className="h-4 w-px bg-black/10 shrink-0" />
              <button
                onClick={() => navigate("/creator/campaigns")}
                className="min-h-[44px] flex items-center gap-1.5 font-helvetica text-xs font-semibold text-slate hover:text-ink transition-colors duration-150 cursor-pointer truncate"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Back to Marketplace</span>
                <span className="sm:hidden">Marketplace</span>
              </button>
            </div>

            <Link
              to={`/login?role=creator&redirect=${encodeURIComponent(`/creator/affiliate-campaigns/${campaign_id}?join=true`)}`}
              className="min-h-[44px] flex items-center gap-2 px-4 py-2 rounded-xl bg-obsidian hover:bg-cobalt text-white font-display font-bold text-xs sm:text-sm transition-colors duration-150 shrink-0"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Sign in to Earn</span>
              <span className="sm:hidden">Sign in</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {affiliateContent}
        </main>

        <aside className="bg-white text-ink py-6 border-t border-black/[0.08] mt-12">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
            <div className="space-y-1">
              <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-mono font-bold text-cobalt uppercase tracking-widest">
                <ShieldCheck className="w-4 h-4" />
                Partner with verified brands
              </div>
              <p className="font-helvetica text-sm text-slate">
                Sign in with Google for custom referral links and automated daily commissions.
              </p>
            </div>

            <Link
              to={`/login?role=creator&redirect=${encodeURIComponent(`/creator/affiliate-campaigns/${campaign_id}?join=true`)}`}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-obsidian hover:bg-cobalt text-white font-display font-bold text-xs sm:text-sm shrink-0 flex items-center gap-2 transition-colors duration-150"
            >
              <LogIn className="w-4 h-4" />
              <span>Connect with Google to Join</span>
            </Link>
          </div>
        </aside>
      </div>
    );
  }

  return (
    <CreatorLayout>
      {affiliateContent}
    </CreatorLayout>
  );
};

export default AffiliateCampaignView;
