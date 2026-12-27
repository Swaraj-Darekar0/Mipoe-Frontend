import React, { useEffect, useState } from "react";
import { 
  fetchAdminCampaigns, 
  adminUpdateClip, 
  deleteClipAdmin, 
  Campaign, 
  SubmittedClipData, 
  AcceptedClipData,
  fetchAdminBrandsOnboarding,
  verifyBrandCompliance,
  AdminOnboardingBrand,
  approveCampaign,
  rejectCampaign,
  fetchAdminAffiliateCampaigns,
  approveAffiliateCampaign,
  rejectAffiliateCampaign,
  fetchAdminAffiliateDemos,
  reviewAdminAffiliateDemo,
  AdminAffiliateDemoGroup
} from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EyeIcon } from "@/components/ui/morphing-icons";
import { useNavigate } from "react-router-dom";
import { 
  ChevronDown, 
  Trash2, 
  XCircle, 
  CheckCircle, 
  Clock, 
  ExternalLink, 
  Calendar, 
  Hash, 
  ShieldCheck,
  Building,
  Video,
  Globe,
  Instagram,
  Youtube,
  FileText,
  User,
  Phone,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Menu
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AdminSidebar, AdminSection } from "@/components/admin/AdminSidebar";
import { ClipsGroupedTable } from "@/components/admin/ClipsGroupedTable";
import { AffiliateDemosGroupedTable } from "@/components/admin/AffiliateDemosGroupedTable";
import { QueueInspectorLayout } from "@/components/admin/QueueInspectorLayout";

const AdminPage = () => {
  const [activeSection, setActiveSection] = useState<AdminSection>("clips");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const navigate = useNavigate();
  const { toast } = useToast();

  // Auto-adapt sidebar state between tablet (icon rail) and desktop (expanded)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768 && window.innerWidth < 1024) {
        setSidebarOpen(false);
      } else if (window.innerWidth >= 1024) {
        setSidebarOpen(true);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Clips Tab States
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [clipsError, setClipsError] = useState("");

  // Brands Tab States
  const [brands, setBrands] = useState<AdminOnboardingBrand[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<AdminOnboardingBrand | null>(null);
  const [brandsLoading, setBrandsLoading] = useState(false);
  const [brandsError, setBrandsError] = useState("");
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [processingCompliance, setProcessingCompliance] = useState(false);

  // Campaigns Approval States
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [showCampaignRejectModal, setShowCampaignRejectModal] = useState(false);
  const [campaignRejectionReason, setCampaignRejectionReason] = useState("");
  const [processingCampaignApproval, setProcessingCampaignApproval] = useState(false);

  // Affiliate Campaign States
  const [affiliateCampaigns, setAffiliateCampaigns] = useState<any[]>([]);
  const [affiliateDemoGroups, setAffiliateDemoGroups] = useState<AdminAffiliateDemoGroup[]>([]);
  const [affiliateSubTab, setAffiliateSubTab] = useState<"campaigns" | "demos">("campaigns");
  const [selectedAffiliateCampaign, setSelectedAffiliateCampaign] = useState<any | null>(null);
  const [showAffiliateRejectModal, setShowAffiliateRejectModal] = useState(false);
  const [affiliateRejectionReason, setAffiliateRejectionReason] = useState("");
  const [processingAffiliateCampaignApproval, setProcessingAffiliateCampaignApproval] = useState(false);
  const [affiliatesLoading, setAffiliatesLoading] = useState(false);
  const [affiliatesError, setAffiliatesError] = useState("");

  // Load clips data
  const loadClips = () => {
    fetchAdminCampaigns()
      .then(setCampaigns)
      .catch((err: unknown) => {
        if (err instanceof Error) {
          setClipsError(err.message);
        } else {
          setClipsError("An unknown error occurred loading campaigns");
        }
      });
  };

  // Load onboarding brands data
  const loadBrands = async (silent = false) => {
    if (!silent) setBrandsLoading(true);
    setBrandsError("");
    try {
      const data = await fetchAdminBrandsOnboarding();
      const pendingData = data.filter(b => b.onboarding_status === "pending_verification");
      setBrands(pendingData);
      
      // Sync selected brand details
      if (selectedBrand) {
        const updated = pendingData.find(b => b.id === selectedBrand.id);
        if (updated) {
          setSelectedBrand(updated);
        } else {
          setSelectedBrand(null);
        }
      }
    } catch (err: any) {
      setBrandsError(err.message || "Failed to fetch brand onboarding requests");
    } finally {
      if (!silent) setBrandsLoading(false);
    }
  };

  // Load pending affiliate campaigns
  const loadAffiliateCampaigns = async (silent = false) => {
    if (!silent) setAffiliatesLoading(true);
    setAffiliatesError("");
    try {
      const [data, demoData] = await Promise.all([
        fetchAdminAffiliateCampaigns(),
        fetchAdminAffiliateDemos().catch(() => []),
      ]);
      setAffiliateCampaigns(data);
      setAffiliateDemoGroups(demoData);

      // Sync selected affiliate campaign details
      if (selectedAffiliateCampaign) {
        const updated = data.find(c => c.id === selectedAffiliateCampaign.id);
        if (updated) {
          setSelectedAffiliateCampaign(updated);
        } else {
          setSelectedAffiliateCampaign(null);
        }
      }
    } catch (err: any) {
      setAffiliatesError(err.message || "Failed to fetch affiliate campaigns");
    } finally {
      if (!silent) setAffiliatesLoading(false);
    }
  };

  useEffect(() => {
    loadClips();
    loadBrands();
    loadAffiliateCampaigns();
  }, []);

  // Poll brands list
  useEffect(() => {
    const interval = setInterval(() => {
      loadBrands(true);
      loadAffiliateCampaigns(true);
    }, 15000);
    return () => clearInterval(interval);
  }, [selectedBrand, selectedAffiliateCampaign]);

  const toggle = (id: number) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  const handleAction = async (
    clipId: number,
    status: "accepted" | "rejected",
    rejectionType: "soft" | "hard" = "soft"
  ) => {
    let feedback: string | undefined;
    if (status === "rejected") {
      const label = rejectionType === "hard" ? "Hard Reject (+1 Strike, -2 Levels, 72h Lock)" : "Soft Reject (24h Cooldown)";
      feedback = prompt(`${label} — Provide feedback for the creator (optional)`) || undefined;
    }
    try {
      await adminUpdateClip(clipId, {
        status,
        feedback,
        ...(status === "rejected" ? { rejection_type: rejectionType } : {}),
      });
      loadClips();
      toast({
        title: `Clip ${status === "accepted" ? "Approved" : rejectionType === "hard" ? "Hard Rejected (+Strike)" : "Soft Rejected"}`,
        description: "Status successfully updated on the server.",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unknown error occurred";
      toast({ title: "Operation Failed", description: msg, variant: "destructive" });
    }
  };

  const handleDelete = async (clipId: number) => {
    if (!window.confirm('Delete this clip?')) return;
    try {
      await deleteClipAdmin(clipId);
      loadClips();
      toast({
        title: "Clip Deleted",
        description: "The clip submission has been permanently deleted.",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unknown error occurred";
      toast({ title: "Operation Failed", description: msg, variant: "destructive" });
    }
  };

  const handleComplianceApproval = async (brandId: number) => {
    if (!window.confirm("Approve this brand application? This will unlock full dashboard capabilities.")) return;
    setProcessingCompliance(true);
    try {
      const res = await verifyBrandCompliance(brandId, { action: "approve" });
      toast({
        title: "Brand Approved",
        description: res.msg || "The brand's compliance status was updated successfully.",
      });
      setSelectedBrand(null);
      await loadBrands(true);
    } catch (err: any) {
      toast({ title: "Approval Failed", description: err.message, variant: "destructive" });
    } finally {
      setProcessingCompliance(false);
    }
  };

  const handleComplianceRejection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBrand) return;
    if (!rejectionReason.trim()) {
      alert("Please specify a rejection reason.");
      return;
    }

    setProcessingCompliance(true);
    try {
      const res = await verifyBrandCompliance(selectedBrand.id, {
        action: "reject",
        reason: rejectionReason
      });
      toast({
        title: "Brand Rejected",
        description: res.msg || "Compliance application rejected.",
      });
      setShowRejectModal(false);
      setRejectionReason("");
      setSelectedBrand(null);
      await loadBrands(true);
    } catch (err: any) {
      toast({ title: "Rejection Failed", description: err.message, variant: "destructive" });
    } finally {
      setProcessingCompliance(false);
    }
  };

  const handleCampaignApproval = async (campaignId: number) => {
    if (!window.confirm("Approve this campaign? It will be made available for creators to view and brands to fund.")) return;
    setProcessingCampaignApproval(true);
    try {
      await approveCampaign(campaignId);
      toast({
        title: "Campaign Approved",
        description: "The campaign was approved successfully.",
      });
      setSelectedCampaign(null);
      loadClips();
    } catch (err: any) {
      toast({ title: "Approval Failed", description: err.message, variant: "destructive" });
    } finally {
      setProcessingCampaignApproval(false);
    }
  };

  const handleCampaignRejection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCampaign) return;
    if (!campaignRejectionReason.trim()) {
      alert("Please specify a rejection reason.");
      return;
    }
    setProcessingCampaignApproval(true);
    try {
      await rejectCampaign(selectedCampaign.id, campaignRejectionReason);
      toast({
        title: "Campaign Rejected",
        description: "The campaign has been rejected and deactivated.",
      });
      setShowCampaignRejectModal(false);
      setCampaignRejectionReason("");
      setSelectedCampaign(null);
      loadClips();
    } catch (err: any) {
      toast({ title: "Rejection Failed", description: err.message, variant: "destructive" });
    } finally {
      setProcessingCampaignApproval(false);
    }
  };

  const handleAffiliateApproval = async (campaignId: number) => {
    if (!window.confirm("Approve this affiliate campaign? It will be made available in the marketplace for creators to view and apply.")) return;
    setProcessingAffiliateCampaignApproval(true);
    try {
      await approveAffiliateCampaign(campaignId);
      toast({
        title: "Affiliate Campaign Approved",
        description: "The campaign was approved successfully.",
      });
      setSelectedAffiliateCampaign(null);
      await loadAffiliateCampaigns();
    } catch (err: any) {
      toast({ title: "Approval Failed", description: err.message, variant: "destructive" });
    } finally {
      setProcessingAffiliateCampaignApproval(false);
    }
  };

  const handleAffiliateRejection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAffiliateCampaign) return;
    if (!affiliateRejectionReason.trim()) {
      alert("Please specify a rejection reason.");
      return;
    }
    setProcessingAffiliateCampaignApproval(true);
    try {
      await rejectAffiliateCampaign(selectedAffiliateCampaign.id, affiliateRejectionReason);
      toast({
        title: "Affiliate Campaign Rejected",
        description: "The campaign has been rejected.",
      });
      setShowAffiliateRejectModal(false);
      setAffiliateRejectionReason("");
      setSelectedAffiliateCampaign(null);
      await loadAffiliateCampaigns();
    } catch (err: any) {
      toast({ title: "Rejection Failed", description: err.message, variant: "destructive" });
    } finally {
      setProcessingAffiliateCampaignApproval(false);
    }
  };

  const formatUrl = (url: string) => {
    if (url.length > 50) {
      return url.substring(0, 30) + '...' + url.substring(url.length - 15);
    }
    return url;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const pendingBrandsCount = brands.length;
  const pendingCampaigns = campaigns.filter(c => c.campaign_approval === "pending_approval");
  const pendingCampaignsCount = pendingCampaigns.length;
  const pendingAffiliateCampaigns = affiliateCampaigns.filter(c => c.campaign_approval === "pending_approval");
  const pendingAffiliateCampaignsCount = pendingAffiliateCampaigns.length;

  const renderClipsTab = () => (
    <div className="space-y-4">
      {clipsError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-800 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <p>{clipsError}</p>
        </div>
      )}

      <ClipsGroupedTable
        campaigns={campaigns}
        onApprove={(clipId) => handleAction(clipId, "accepted")}
        onReject={(clipId, type) => handleAction(clipId, "rejected", type)}
        onDelete={handleDelete}
        formatUrl={formatUrl}
        formatDate={formatDate}
      />
    </div>
  );

  const renderBrandsTab = () => {
    const pendingBrands = brands;
    return (
      <div className="space-y-6">
        {brandsError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-800 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p>{brandsError}</p>
          </div>
        )}

        <QueueInspectorLayout
          queueTitle="Applications"
          queueCount={pendingBrands.length}
          hasSelection={Boolean(selectedBrand)}
          onClearSelection={() => setSelectedBrand(null)}
          queueContent={
            brandsLoading && pendingBrands.length === 0 ? (
              <div className="text-center py-20 text-gray-400 text-sm">Loading applications...</div>
            ) : pendingBrands.length === 0 ? (
              <div className="text-center py-20 text-gray-400 text-sm">No pending applications received.</div>
            ) : (
              <div className="space-y-2">
                {pendingBrands.map(brand => (
                  <button
                    key={brand.id}
                    onClick={() => {
                      setSelectedBrand(brand);
                      setShowRejectModal(false);
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all duration-150 ${
                      selectedBrand?.id === brand.id
                        ? "border-indigo-600 bg-indigo-50/50 shadow-sm"
                        : "border-gray-150 bg-white hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-bold text-gray-900 truncate text-sm">{brand.username}</span>
                      <span className="text-xs text-gray-400">#{brand.id}</span>
                    </div>
                    <p className="text-xs text-gray-500 truncate mb-2.5">{brand.email}</p>
                    
                    <div className="flex justify-between items-center">
                      <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 text-[11px]">
                        Pending Review
                      </Badge>

                      {brand.pan_verification_status === "SUCCESS" && (
                        <span className="text-xs text-green-600 font-semibold flex items-center gap-1">
                          <CheckCircle className="w-3.5 h-3.5" /> PAN Sync Ok
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )
          }
          inspectorContent={
            <div className="space-y-6">
          {selectedBrand ? (
            <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
              
              {/* Cover Banner */}
              <div className="h-32 bg-slate-100 relative">
                {selectedBrand.banner_url ? (
                  <img src={selectedBrand.banner_url} alt="banner" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-r from-indigo-500 to-purple-600" />
                )}
                
                {/* Logo position overlay */}
                <div className="absolute -bottom-8 left-6 w-16 h-16 rounded-xl border-2 border-white bg-white overflow-hidden shadow-md flex items-center justify-center">
                  {selectedBrand.logo_url ? (
                    <img src={selectedBrand.logo_url} alt="logo" className="w-full h-full object-cover" />
                  ) : (
                    <Building className="w-8 h-8 text-gray-400" />
                  )}
                </div>
              </div>

              {/* Identity Header */}
              <div className="pt-10 px-6 pb-6 border-b">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{selectedBrand.username}</h3>
                    <p className="text-sm text-gray-500">{selectedBrand.email}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-gray-400">Category</span>
                    <p className="font-bold text-indigo-600">{selectedBrand.category || "General"}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 mt-4 text-xs text-gray-600">
                  {selectedBrand.phone && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-4 h-4 text-gray-400" />
                      <span>{selectedBrand.phone}</span>
                    </div>
                  )}
                  {selectedBrand.website_url && (
                    <a
                      href={selectedBrand.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-indigo-600 hover:underline"
                    >
                      <Globe className="w-4 h-4" />
                      <span>Website Link</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Regulatory Compliance details */}
              <div className="p-6 space-y-6">
                
                {/* Business Verification (PAN Details) */}
                <div className="bg-slate-50 rounded-xl p-6 border border-slate-100">
                  <h4 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-indigo-600" />
                    Regulatory Compliance Document
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <span className="text-xs text-slate-400 block mb-0.5">PAN Card Number (Masked PII)</span>
                      <span className="font-mono font-bold text-slate-800 text-lg tracking-widest">{selectedBrand.masked_pan || "N/A"}</span>
                    </div>

                    <div>
                      <span className="text-xs text-slate-400 block mb-0.5">PAN Holder Registered Name</span>
                      <span className="font-semibold text-slate-800">{selectedBrand.pan_holder_name || "N/A"}</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-200/50">
                    <span className="text-xs text-slate-400 block mb-1">Business Registered Address</span>
                    <p className="text-sm text-slate-700 bg-white border rounded-lg p-3 whitespace-pre-wrap">{selectedBrand.business_address || "N/A"}</p>
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <span className="text-xs text-slate-400">Cashfree PG Status:</span>
                    <Badge className={
                      selectedBrand.pan_verification_status === "SUCCESS"
                        ? "bg-green-100 text-green-800 hover:bg-green-100"
                        : "bg-red-100 text-red-800 hover:bg-red-100"
                    }>
                      {selectedBrand.pan_verification_status || "PENDING"}
                    </Badge>
                  </div>
                </div>

                {/* Brand description / profile */}
                <div>
                  <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-2">Description</h4>
                  <p className="text-sm text-gray-600 leading-relaxed bg-gray-50/50 rounded-xl p-4 border border-gray-100 whitespace-pre-wrap">
                    {selectedBrand.description || "No description provided."}
                  </p>
                </div>

                {/* Social channels */}
                <div>
                  <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-3">Social Handles</h4>
                  <div className="flex gap-4">
                    {selectedBrand.instagram_url ? (
                      <a
                        href={selectedBrand.instagram_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-pink-50 border border-pink-100 text-pink-700 px-4 py-2 rounded-xl text-sm font-medium hover:bg-pink-100 transition"
                      >
                        <Instagram className="w-4 h-4" /> Instagram Account
                      </a>
                    ) : (
                      <span className="text-xs text-gray-400 italic">No Instagram URL</span>
                    )}

                    {selectedBrand.youtube_url ? (
                      <a
                        href={selectedBrand.youtube_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 bg-red-50 border border-red-100 text-red-700 px-4 py-2 rounded-xl text-sm font-medium hover:bg-red-100 transition"
                      >
                        <Youtube className="w-4 h-4" /> YouTube Channel
                      </a>
                    ) : (
                      <span className="text-xs text-gray-400 italic">No YouTube URL</span>
                    )}
                  </div>
                </div>

                {/* Action status note */}
                {selectedBrand.onboarding_status !== "pending_verification" && (
                  <div className={`p-4 rounded-xl border flex items-center gap-3 ${
                    selectedBrand.onboarding_status === "verified"
                      ? "bg-green-50 border-green-200 text-green-800"
                      : "bg-red-50 border-red-200 text-red-850"
                  }`}>
                    {selectedBrand.onboarding_status === "verified" ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                        <div>
                          <p className="font-semibold">Compliance Verified</p>
                          <p className="text-xs text-green-700">This brand was verified and dashboard limits have been unlocked.</p>
                        </div>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                        <div>
                          <p className="font-semibold">Compliance Rejected</p>
                          <p className="text-xs text-red-700 mt-0.5">Reason: {selectedBrand.rejection_reason || "Regulatory documents validation failed."}</p>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* Verification Control Actions */}
                {selectedBrand.onboarding_status === "pending_verification" && (
                  <div className="flex gap-4 border-t pt-6">
                    <Button
                      onClick={() => handleComplianceApproval(selectedBrand.id)}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white font-semibold py-3"
                      disabled={processingCompliance}
                    >
                      Approve compliance
                    </Button>
                    <Button
                      onClick={() => setShowRejectModal(true)}
                      variant="outline"
                      className="flex-1 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 font-semibold py-3"
                      disabled={processingCompliance}
                    >
                      Reject application
                    </Button>
                  </div>
                )}

              </div>

            </div>
          ) : (
            <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-gray-500 h-[600px] flex flex-col justify-center items-center">
              <ShieldCheck className="w-16 h-16 text-indigo-200 mb-4" />
              <h3 className="text-xl font-bold text-gray-700 mb-2">Compliance Review Panel</h3>
              <p className="text-gray-400 text-sm max-w-sm">
                Select a brand application from the list on the left to verify its credentials, view masked PAN documents, and manage approval status.
              </p>
            </div>
          )}
        </div>
          }
        />

      {/* Reject Modal dialog form */}
      {showRejectModal && selectedBrand && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form 
            onSubmit={handleComplianceRejection}
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-300"
          >
            <div className="flex items-center gap-3 text-red-600 mb-4">
              <AlertTriangle className="w-7 h-7" />
              <h4 className="text-lg font-bold text-gray-900">Reject Compliance Request</h4>
            </div>
            
            <p className="text-sm text-gray-600 mb-4">
              Specify the reason for rejecting <strong>{selectedBrand.username}</strong> onboarding request. This message will be shown to the brand dashboard.
            </p>

            <div className="mb-6">
              <label className="block text-xs font-bold uppercase text-gray-500 mb-2">Rejection Reason</label>
              <Textarea
                placeholder="e.g. Registered address does not match PAN holder registered records. Please resubmit business address."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={4}
                required
              />
            </div>

            <div className="flex gap-3 justify-end">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowRejectModal(false)}
                disabled={processingCompliance}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                className="bg-red-600 hover:bg-red-700 text-white"
                disabled={processingCompliance}
              >
                {processingCompliance ? "Processing..." : "Reject Brand"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

  const renderCampaignsTab = () => {
    const formatCategory = (category: string): string => {
      if (category === "promotional") return "Promotional (YouTube, Gaming, Business)";
      if (!category) return "General";
      return category
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" / ");
    };

    return (
      <div className="space-y-6">
        <QueueInspectorLayout
          queueTitle="Campaigns"
          queueCount={pendingCampaigns.length}
          hasSelection={Boolean(selectedCampaign)}
          onClearSelection={() => setSelectedCampaign(null)}
          queueContent={
            pendingCampaigns.length === 0 ? (
              <div className="text-center py-20 text-gray-400 text-sm">No campaigns pending approval.</div>
            ) : (
              <div className="space-y-2">
                {pendingCampaigns.map(camp => (
                  <button
                    key={camp.id}
                    onClick={() => {
                      setSelectedCampaign(camp);
                      setShowCampaignRejectModal(false);
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all duration-150 ${
                      selectedCampaign?.id === camp.id
                        ? "border-indigo-600 bg-indigo-50/50 shadow-sm"
                        : "border-gray-150 bg-white hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-bold text-gray-900 truncate text-sm">{camp.name}</span>
                      <span className="text-xs text-gray-400">#{camp.id}</span>
                    </div>
                    <div className="flex gap-1.5 flex-wrap my-2">
                      {camp.campaign_type && (
                        <span className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded ${
                          camp.campaign_type === 'clipping' 
                            ? 'bg-purple-100 text-purple-800' 
                            : 'bg-pink-100 text-pink-800'
                        }`}>
                          {camp.campaign_type === 'clipping' ? 'Clipping' : 'Influencer'}
                        </span>
                      )}
                      <span className="inline-flex items-center px-2 py-0.5 bg-gray-100 text-gray-800 text-[10px] font-semibold uppercase tracking-wider rounded">
                        {formatCategory(camp.category)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-xs text-gray-500">
                      <span>Budget: ₹{camp.budget.toLocaleString()}</span>
                      <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 text-[11px]">
                        Pending Approval
                      </Badge>
                    </div>
                  </button>
                ))}
              </div>
            )
          }
          inspectorContent={
            <div>
            {selectedCampaign ? (
              <div className="bg-[#0A0A0B] border border-zinc-800 text-zinc-100 rounded-2xl shadow-2xl overflow-hidden h-[600px] overflow-y-auto flex flex-col">
                {/* Visual Header / Banner */}
                <div className="p-6 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/40">
                  <div className="flex items-center gap-2">
                    <EyeIcon closed={false} size={20} strokeWidth={1.8} className="text-indigo-400" />
                    <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">Creator Dashboard Preview</span>
                  </div>
                  <Badge className="bg-amber-500/20 border border-amber-500/30 text-amber-400 uppercase text-[10px] font-bold tracking-wider px-2.5 py-0.5">
                    Pending Approval
                  </Badge>
                </div>

                <div className="p-6 md:p-8 flex-1">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 items-stretch">
                    
                    {/* Main Preview Content */}
                    <div className="md:col-span-2 flex flex-col gap-6">
                      
                      {/* Image Preview */}
                      <div className="w-full aspect-video bg-zinc-950 border border-zinc-800 overflow-hidden relative rounded-xl flex items-center justify-center">
                        {selectedCampaign.image_url ? (
                          <img
                            src={selectedCampaign.image_url}
                            alt={selectedCampaign.name}
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <div className="text-zinc-650 flex flex-col items-center gap-2 text-xs uppercase tracking-wider">
                            <AlertCircle size={32} className="opacity-40" />
                            No Preview Image Added
                          </div>
                        )}
                      </div>

                      {/* Header Title */}
                      <div className="flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-4 flex-wrap">
                          <div>
                            <h3 className="text-xl sm:text-2xl font-bold text-white leading-tight">
                              {selectedCampaign.name}
                            </h3>
                            <span className="text-xs text-zinc-505 mt-1 block">Brand ID: {selectedCampaign.brand_id}</span>
                          </div>
                          
                          <div className="flex gap-2 flex-wrap items-center">
                            {selectedCampaign.campaign_type && (
                              <span className={`inline-flex items-center px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest border rounded ${
                                selectedCampaign.campaign_type === 'clipping' 
                                  ? 'border-purple-500/40 text-purple-400 bg-purple-500/10' 
                                  : 'border-pink-500/40 text-pink-400 bg-pink-500/10'
                              }`}>
                                {selectedCampaign.campaign_type === 'clipping' ? 'Clipping' : 'Influencer'}
                              </span>
                            )}
                            {selectedCampaign.category && (
                              <span className="inline-flex items-center px-2.5 py-1 border border-zinc-700 text-[10px] font-semibold uppercase tracking-widest text-zinc-300 rounded">
                                {formatCategory(selectedCampaign.category)}
                              </span>
                            )}
                          </div>
                        </div>

                        {selectedCampaign.asset_link ? (
                          <a
                            href={selectedCampaign.asset_link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-400 hover:text-indigo-300 text-[11px] sm:text-xs underline font-medium flex items-center gap-1 w-fit mt-1"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            View campaign assets
                          </a>
                        ) : null}
                      </div>

                      {selectedCampaign.description && (
                        <div className="flex flex-col gap-3 border-t border-zinc-800/80 pt-6">
                          <h4 className="text-sm font-semibold text-zinc-200 uppercase tracking-wider">
                            Campaign Description
                          </h4>
                          <p className="text-xs sm:text-sm text-zinc-400 whitespace-pre-wrap leading-relaxed">
                            {selectedCampaign.description}
                          </p>
                        </div>
                      )}

                      {/* Requirements */}
                      <div className="flex flex-col gap-3 border-t border-zinc-800/80 pt-6">
                        <h4 className="text-sm font-semibold text-zinc-200 uppercase tracking-wider">
                          Requirements
                        </h4>
                        <div className="flex flex-col gap-2.5 text-xs sm:text-sm text-zinc-400">
                          {selectedCampaign.requirements ? (
                            selectedCampaign.requirements.split("\n").filter((req) => req.trim() !== "").map((req, index) => (
                              <div key={index} className="flex items-start gap-2.5 leading-relaxed">
                                <span className="text-zinc-650 select-none font-bold">•</span>
                                <span>{req}</span>
                              </div>
                            ))
                          ) : (
                            <>
                              <div className="flex items-start gap-2.5">
                                <span className="text-zinc-650 select-none">•</span>
                                <span>1. Don't use bots</span>
                              </div>
                              <div className="flex items-start gap-2.5">
                                <span className="text-zinc-650 select-none">•</span>
                                <span>2. Don't portray bad the brand image</span>
                              </div>
                              <div className="flex items-start gap-2.5">
                                <span className="text-zinc-650 select-none">•</span>
                                <span>3. Adhere to all platform guidelines</span>
                              </div>
                            </>
                          )}

                          {selectedCampaign.hashtag && (
                            <div className="text-indigo-400 font-mono text-xs mt-2 bg-indigo-955/20 border border-indigo-900/30 px-3 py-1.5 rounded w-fit">
                              Hashtag: #{selectedCampaign.hashtag.replace(/^#/, '')}
                            </div>
                          )}
                          {selectedCampaign.audio && (
                            <div className="text-purple-400 font-mono text-xs mt-1 bg-purple-955/20 border border-purple-900/30 px-3 py-1.5 rounded w-fit">
                              Audio: {selectedCampaign.audio}
                            </div>
                          )}
                        </div>
                      </div>

                    </div>

                    {/* Financials & Action Panel */}
                    <div className="flex flex-col gap-6 justify-between h-full">
                      <div className="bg-zinc-900/40 border border-zinc-800 p-5 rounded-xl flex flex-col gap-4">
                        <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Campaign Parameters</h4>
                        <div className="h-px bg-zinc-800" />
                        
                        <div className="space-y-4">
                          <div>
                            <span className="text-zinc-500 text-[10px] uppercase tracking-wider block">Total Budget</span>
                            <span className="font-bold text-xl text-white">₹{selectedCampaign.budget.toLocaleString()}</span>
                          </div>
                          
                          <div>
                            <span className="text-zinc-500 text-[10px] uppercase tracking-wider block">Cost Per View (CPV)</span>
                            <span className="font-bold text-base text-white">₹{selectedCampaign.cpv}</span>
                          </div>

                          <div>
                            <span className="text-zinc-500 text-[10px] uppercase tracking-wider block">View Threshold</span>
                            <span className="font-semibold text-sm text-white">
                              {selectedCampaign.view_threshold?.toLocaleString() || "0"} views
                            </span>
                          </div>
                          
                          <div>
                            <span className="text-zinc-500 text-[10px] uppercase tracking-wider block">Deadline Date</span>
                            <span className="font-semibold text-sm text-white">
                              {selectedCampaign.deadline ? formatDate(selectedCampaign.deadline) : "—"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 pt-6 border-t border-zinc-800/80 mt-auto">
                        <Button
                          onClick={() => handleCampaignApproval(selectedCampaign.id)}
                          className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3"
                          disabled={processingCampaignApproval}
                        >
                          Approve Campaign
                        </Button>
                        <Button
                          onClick={() => setShowCampaignRejectModal(true)}
                          variant="outline"
                          className="w-full border-red-800 text-red-400 hover:bg-red-955/30 hover:text-red-300 font-semibold py-3"
                          disabled={processingCampaignApproval}
                        >
                          Reject Campaign
                        </Button>
                      </div>

                    </div>

                  </div>
                </div>

              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-gray-500 h-[600px] flex flex-col justify-center items-center">
                <ShieldCheck className="w-16 h-16 text-indigo-200 mb-4" />
                <h3 className="text-xl font-bold text-gray-700 mb-2">Campaigns Approval Panel</h3>
                <p className="text-gray-400 text-sm max-w-sm">
                  Select a pending campaign from the list on the left to preview it as creators will see it, check its settings, and moderate its approval status.
                </p>
              </div>
            )}
          </div>
          }
        />

        {/* Campaign Reject Modal dialog form */}
        {showCampaignRejectModal && selectedCampaign && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <form 
              onSubmit={handleCampaignRejection}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-300"
            >
              <div className="flex items-center gap-3 text-red-600 mb-4">
                <AlertTriangle className="w-7 h-7" />
                <h4 className="text-lg font-bold text-gray-900">Reject Campaign Request</h4>
              </div>
              
              <p className="text-sm text-gray-600 mb-4">
                Specify the reason for rejecting <strong>{selectedCampaign.name}</strong>. This message will be shown on the brand's dashboard.
              </p>

              <div className="mb-6">
                <label className="block text-xs font-bold uppercase text-gray-500 mb-2">Rejection Reason</label>
                <Textarea
                  placeholder="e.g. Budget size mismatch, unacceptable image, or description details are unclear. Please revise."
                  value={campaignRejectionReason}
                  onChange={(e) => setCampaignRejectionReason(e.target.value)}
                  rows={4}
                  required
                />
              </div>

              <div className="flex gap-3 justify-end">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowCampaignRejectModal(false)}
                  disabled={processingCampaignApproval}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  className="bg-red-600 hover:bg-red-700 text-white"
                  disabled={processingCampaignApproval}
                >
                  {processingCampaignApproval ? "Processing..." : "Reject Campaign"}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  };

  const handleAffiliateDemoReview = async (
    demoId: number,
    status: "accepted" | "rejected",
    rejectionType?: "soft" | "hard"
  ) => {
    try {
      const res = await reviewAdminAffiliateDemo(demoId, status, undefined, rejectionType);
      toast({
        title: status === "accepted" ? "Demo Approved" : rejectionType === "hard" ? "Hard Strike Issued" : "Soft Rejected",
        description:
          status === "accepted" && res.base_payout_released
            ? `Released ₹${res.base_payout_released} base honorarium (Level ${res.creator_level ?? 1}).`
            : res.msg,
      });
      await loadAffiliateCampaigns(true);
    } catch (err: unknown) {
      toast({
        title: "Review Failed",
        description: err instanceof Error ? err.message : "Could not review affiliate demo",
        variant: "destructive",
      });
    }
  };

  const renderAffiliatesTab = () => {
    return (
      <div className="space-y-6">
        <QueueInspectorLayout
          queueTitle="Affiliate Campaigns"
          queueCount={pendingAffiliateCampaigns.length}
          hasSelection={Boolean(selectedAffiliateCampaign)}
          onClearSelection={() => setSelectedAffiliateCampaign(null)}
          queueContent={
            pendingAffiliateCampaigns.length === 0 ? (
              <div className="text-center py-20 text-gray-400 text-sm">No affiliate campaigns pending approval.</div>
            ) : (
              <div className="space-y-2">
                {pendingAffiliateCampaigns.map(camp => (
                  <button
                    key={camp.id}
                    onClick={() => {
                      setSelectedAffiliateCampaign(camp);
                      setShowAffiliateRejectModal(false);
                    }}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all duration-150 ${
                      selectedAffiliateCampaign?.id === camp.id
                        ? "border-indigo-600 bg-indigo-50/50 shadow-sm"
                        : "border-gray-150 bg-white hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-bold text-gray-900 truncate text-sm">{camp.name}</span>
                      <span className="text-xs text-gray-400">#{camp.id}</span>
                    </div>
                    <div className="flex gap-1.5 flex-wrap my-2">
                      <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded bg-blue-100 text-blue-800">
                        Product Catalog
                      </span>
                      {camp.brand_category && (
                        <span className="inline-flex items-center px-2 py-0.5 bg-gray-100 text-gray-800 text-[10px] font-semibold uppercase tracking-wider rounded">
                          {camp.brand_category}
                        </span>
                      )}
                    </div>
                    <div className="flex justify-between items-center text-xs text-gray-500 mt-2">
                      <span>Brand: {camp.brand_name || "Unknown"}</span>
                      <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 text-[11px]">
                        Pending
                      </Badge>
                    </div>
                  </button>
                ))}
              </div>
            )
          }
          inspectorContent={
            <div>
            {selectedAffiliateCampaign ? (
              <div className="bg-[#0A0A0B] border border-zinc-800 text-zinc-100 rounded-2xl shadow-2xl overflow-hidden h-[600px] overflow-y-auto flex flex-col">
                {/* Visual Header / Banner */}
                <div className="p-6 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/40">
                  <div className="flex items-center gap-2">
                    <EyeIcon closed={false} size={20} strokeWidth={1.8} className="text-indigo-400" />
                    <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">Creator Dashboard Preview</span>
                  </div>
                  <Badge className="bg-amber-500/20 border border-amber-500/30 text-amber-400 uppercase text-[10px] font-bold tracking-wider px-2.5 py-0.5">
                    Pending Approval
                  </Badge>
                </div>

                <div className="p-6 md:p-8 flex-1">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8 items-stretch">
                    
                    {/* Main Preview Content */}
                    <div className="md:col-span-2 flex flex-col gap-6">
                      
                      {/* Image Preview */}
                      <div className="w-full aspect-video bg-zinc-950 border border-zinc-800 overflow-hidden relative rounded-xl flex items-center justify-center">
                        {selectedAffiliateCampaign.image_url ? (
                          <img
                            src={selectedAffiliateCampaign.image_url}
                            alt={selectedAffiliateCampaign.name}
                            className="w-full h-full object-cover object-top"
                          />
                        ) : (
                          <div className="text-zinc-650 flex flex-col items-center gap-2 text-xs uppercase tracking-wider">
                            <AlertCircle size={32} className="opacity-40" />
                            No Preview Image Added
                          </div>
                        )}
                      </div>

                      {/* Header Title */}
                      <div className="flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-4 flex-wrap">
                          <div>
                            <h3 className="text-xl sm:text-2xl font-bold text-white leading-tight">
                              {selectedAffiliateCampaign.name}
                            </h3>
                            <span className="text-xs text-zinc-500 mt-1 block">Brand: {selectedAffiliateCampaign.brand_name} (ID: {selectedAffiliateCampaign.brand_id})</span>
                          </div>
                          
                          <div className="flex gap-2 flex-wrap items-center">
                            <span className="inline-flex items-center px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest border rounded border-blue-500/40 text-blue-400 bg-blue-50/10">
                              Product Catalog
                            </span>
                          </div>
                        </div>

                        {selectedAffiliateCampaign.brand_website && (
                          <a
                            href={selectedAffiliateCampaign.brand_website}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-indigo-400 hover:text-indigo-300 text-[11px] sm:text-xs underline font-medium flex items-center gap-1 w-fit mt-1"
                          >
                            <Globe className="w-3.5 h-3.5" />
                            Brand Website: {formatUrl(selectedAffiliateCampaign.brand_website)}
                          </a>
                        )}
                      </div>

                      {selectedAffiliateCampaign.description && (
                        <div className="flex flex-col gap-3 border-t border-zinc-800/80 pt-6">
                          <h4 className="text-sm font-semibold text-zinc-200 uppercase tracking-wider">
                            Campaign Description
                          </h4>
                          <p className="text-xs sm:text-sm text-zinc-400 whitespace-pre-wrap leading-relaxed">
                            {selectedAffiliateCampaign.description}
                          </p>
                        </div>
                      )}

                      {/* Associated Products */}
                      <div className="flex flex-col gap-3 border-t border-zinc-800/80 pt-6">
                        <h4 className="text-sm font-semibold text-zinc-200 uppercase tracking-wider">
                          Associated Products
                        </h4>
                        {selectedAffiliateCampaign.products && selectedAffiliateCampaign.products.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {selectedAffiliateCampaign.products.map((p: any) => (
                              <div key={p.id} className="bg-zinc-900 border border-zinc-800 p-3 rounded-lg flex flex-col justify-between gap-1">
                                <span className="font-semibold text-xs text-white truncate">{p.name}</span>
                                <div className="flex justify-between items-center mt-1 text-[11px]">
                                  <span className="text-indigo-400 font-bold">₹{p.price}</span>
                                  {p.product_url && (
                                    <a
                                      href={p.product_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-zinc-400 hover:text-white flex items-center gap-0.5 underline"
                                    >
                                      Link <ExternalLink className="w-2.5 h-2.5" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-500 italic">No products mapped to this campaign.</span>
                        )}
                      </div>

                    </div>

                    {/* Financials & Action Panel */}
                    <div className="flex flex-col gap-6 justify-between h-full">
                      <div className="bg-zinc-900/40 border border-zinc-800 p-5 rounded-xl flex flex-col gap-4">
                        <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-widest font-mono">Commission Details</h4>
                        <div className="h-px bg-zinc-800" />
                        
                        <div className="space-y-4">
                          <div>
                            <span className="text-zinc-500 text-[10px] uppercase tracking-wider block">Commission Model</span>
                            <span className="font-semibold text-white capitalize">{selectedAffiliateCampaign.commission_type}</span>
                          </div>
                          <div>
                            <span className="text-zinc-500 text-[10px] uppercase tracking-wider block">Commission Value</span>
                            <span className="font-bold text-lg text-white">
                              {selectedAffiliateCampaign.commission_type === 'percentage' 
                                ? `${selectedAffiliateCampaign.commission_value}%` 
                                : `₹${selectedAffiliateCampaign.commission_value}`}
                            </span>
                          </div>
                        </div>

                        <div className="h-px bg-zinc-800" />
                        
                        <div className="space-y-2 text-xs">
                          <div>
                            <span className="text-zinc-500 text-[10px] uppercase tracking-wider block">Start Date</span>
                            <span className="font-medium text-zinc-300">
                              {selectedAffiliateCampaign.start_date ? formatDate(selectedAffiliateCampaign.start_date) : "—"}
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-500 text-[10px] uppercase tracking-wider block">Deadline Date</span>
                            <span className="font-medium text-zinc-300">
                              {selectedAffiliateCampaign.deadline ? formatDate(selectedAffiliateCampaign.deadline) : "—"}
                            </span>
                          </div>
                        </div>

                      </div>

                      <div className="space-y-3 pt-6 border-t border-zinc-800/80 mt-auto">
                        <Button
                          onClick={() => handleAffiliateApproval(selectedAffiliateCampaign.id)}
                          className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 animate-pulse"
                          disabled={processingAffiliateCampaignApproval}
                        >
                          Approve Campaign
                        </Button>
                        <Button
                          onClick={() => setShowAffiliateRejectModal(true)}
                          variant="outline"
                          className="w-full border-red-800 text-red-400 hover:bg-red-955/30 hover:text-red-300 font-semibold py-3"
                          disabled={processingAffiliateCampaignApproval}
                        >
                          Reject Campaign
                        </Button>
                      </div>

                    </div>

                  </div>
                </div>

              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center text-gray-500 h-[600px] flex flex-col justify-center items-center">
                <ShieldCheck className="w-16 h-16 text-indigo-200 mb-4" />
                <h3 className="text-xl font-bold text-gray-700 mb-2">Affiliate Campaigns Approval Panel</h3>
                <p className="text-gray-400 text-sm max-w-sm">
                  Select a pending affiliate campaign from the list on the left to preview its commission details, landing page, and associated catalog items.
                </p>
              </div>
            )}
          </div>
          }
        />

        {/* Affiliate Campaign Reject Modal dialog form */}
        {showAffiliateRejectModal && selectedAffiliateCampaign && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <form 
              onSubmit={handleAffiliateRejection}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-300"
            >
              <div className="flex items-center gap-3 text-red-600 mb-4">
                <AlertTriangle className="w-7 h-7" />
                <h4 className="text-lg font-bold text-gray-900">Reject Affiliate Campaign</h4>
              </div>
              
              <p className="text-sm text-gray-600 mb-4">
                Specify the reason for rejecting <strong>{selectedAffiliateCampaign.name}</strong>. This message will be shown on the brand's dashboard.
              </p>

              <div className="mb-6">
                <label className="block text-xs font-bold uppercase text-gray-500 mb-2">Rejection Reason</label>
                <Textarea
                  placeholder="e.g. Unmatched domain name, description is incomplete, or product pricing is incorrect. Please revise."
                  value={affiliateRejectionReason}
                  onChange={(e) => setAffiliateRejectionReason(e.target.value)}
                  rows={4}
                  required
                />
              </div>

              <div className="flex gap-3 justify-end">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setShowAffiliateRejectModal(false)}
                  disabled={processingAffiliateCampaignApproval}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  className="bg-red-600 hover:bg-red-700 text-white"
                  disabled={processingAffiliateCampaignApproval}
                >
                  {processingAffiliateCampaignApproval ? "Processing..." : "Reject Campaign"}
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    );
  };

  const pendingClipsCount = campaigns.reduce(
    (sum, c) => sum + (c.submitted_clips?.filter((clip) => !clip.is_deleted_by_admin).length ?? 0),
    0
  );
  const pendingAffiliateDemosCount = affiliateDemoGroups.reduce(
    (sum, g) => sum + g.submitted_demos.length,
    0
  );

  const sectionTitleMap: Record<AdminSection, string> = {
    clips: "Clips Moderation & Review",
    affiliate_demos: "Affiliate Product Demos",
    brands: "Brand Compliance Verification",
    campaigns: "Campaigns Approval",
    affiliate_campaigns: "Affiliate Campaigns Approval",
  };

  const sectionBadgeMap: Record<AdminSection, number> = {
    clips: pendingClipsCount,
    affiliate_demos: pendingAffiliateDemosCount,
    brands: pendingBrandsCount,
    campaigns: pendingCampaignsCount,
    affiliate_campaigns: pendingAffiliateCampaignsCount,
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <AdminSidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        counts={{
          clips: pendingClipsCount,
          affiliate_demos: pendingAffiliateDemosCount,
          brands: pendingBrandsCount,
          campaigns: pendingCampaignsCount,
          affiliate_campaigns: pendingAffiliateCampaignsCount,
        }}
        open={sidebarOpen}
        onOpenChange={setSidebarOpen}
        mobileOpen={mobileSidebarOpen}
        onMobileOpenChange={setMobileSidebarOpen}
        onBackHome={() => navigate("/")}
        width={sidebarWidth}
        onWidthChange={setSidebarWidth}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <header className="sticky top-0 z-10 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-14 flex justify-between items-center gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation"
              className="md:hidden p-1.5 -ml-1 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-xl font-bold text-slate-900 truncate">
              {sectionTitleMap[activeSection]}
            </h1>
            {sectionBadgeMap[activeSection] > 0 && (
              <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 text-[11px] font-bold shrink-0">
                {sectionBadgeMap[activeSection]} Pending
              </Badge>
            )}
          </div>
          <button
            type="button"
            onClick={() => navigate("/")}
            className="hidden sm:inline-flex text-xs sm:text-sm font-semibold text-indigo-600 hover:underline shrink-0"
          >
            Back to Home
          </button>
        </header>

        <main className="p-3 sm:p-5 lg:p-6 max-w-7xl w-full mx-auto flex-1">
          {activeSection === "clips" ? (
            renderClipsTab()
          ) : activeSection === "affiliate_demos" ? (
            <div className="space-y-4">
              {affiliatesError && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-800 text-sm">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <p>{affiliatesError}</p>
                </div>
              )}
              <AffiliateDemosGroupedTable
                demoGroups={affiliateDemoGroups}
                onReviewDemo={handleAffiliateDemoReview}
                formatUrl={formatUrl}
              />
            </div>
          ) : activeSection === "brands" ? (
            renderBrandsTab()
          ) : activeSection === "campaigns" ? (
            renderCampaignsTab()
          ) : (
            renderAffiliatesTab()
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminPage;