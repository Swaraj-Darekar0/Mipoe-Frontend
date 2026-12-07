import React, { useState, useEffect } from "react";
import Stepper, { Step } from "@/components/ui/Stepper";
import { ImageCropInput } from "@/components/ui/ImageCropInput";
import { 
  submitBrandProfile, 
  BrandProfile 
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  Building2, 
  FileText, 
  CheckCircle2, 
  ChevronRight, 
  Instagram, 
  Youtube, 
  UserCheck, 
  Sparkles,
  ShieldCheck,
  Globe
} from "lucide-react";
import { useNavigate } from "react-router-dom";

interface BrandOnboardingProps {
  profile: BrandProfile | null;
  onProfileUpdated: (silent?: boolean) => Promise<void>;
}

export const BrandOnboarding: React.FC<BrandOnboardingProps> = ({ profile, onProfileUpdated }) => {
  const { toast } = useToast();
  const navigate = useNavigate();

  // Determine current step index for visual stepper (3 steps total)
  const getStepIndex = () => {
    if (!profile) return 1;
    const status = profile.onboarding_status;
    if (status === "not_started") return 1;
    if (status === "pending_verification" || status === "verified" || status === "rejected") return 3;
    return 2;
  };

  const [activeStep, setActiveStep] = useState(getStepIndex());

  // Step 1 (Brand & Business Details) States
  const [brandUsername, setBrandUsername] = useState(profile?.username || "");
  const [brandEmail, setBrandEmail] = useState(profile?.email || "");
  const [businessAddress, setBusinessAddress] = useState(profile?.business_address || "");
  const [savingStep1, setSavingStep1] = useState(false);
  const [step1Error, setStep1Error] = useState("");

  // Step 2 (Profile Setup & Socials) States
  const [category, setCategory] = useState(profile?.category || "Personal Agency");
  const [websiteUrl, setWebsiteUrl] = useState(profile?.website_url || "");
  const [description, setDescription] = useState(profile?.description || "");
  const [logoUrl, setLogoUrl] = useState(profile?.logo_url || "");
  const [logoPreviewUrl, setLogoPreviewUrl] = useState("");
  const [logoFileToUpload, setLogoFileToUpload] = useState<File | null>(null);
  const [instagramUrl, setInstagramUrl] = useState(profile?.instagram_url || "");
  const [youtubeUrl, setYoutubeUrl] = useState(profile?.youtube_url || "");
  
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [submittingProfile, setSubmittingProfile] = useState(false);

  // Simulated OAuth States
  const [oauthModalOpen, setOauthModalOpen] = useState(false);
  const [oauthProvider, setOauthProvider] = useState<"instagram" | "youtube" | null>(null);
  const [mockInputName, setMockInputName] = useState("");

  const getInstagramHandle = (url: string) => {
    if (!url) return "";
    const parts = url.split("/");
    return "@" + parts[parts.length - 1];
  };

  const getYoutubeChannel = (url: string) => {
    if (!url) return "";
    const parts = url.split("/");
    const name = parts[parts.length - 1];
    return decodeURIComponent(name).replace(/_/g, " ");
  };

  // Initialize values from profile
  useEffect(() => {
    if (profile) {
      if (profile.username) setBrandUsername(profile.username);
      if (profile.email) setBrandEmail(profile.email);
      if (profile.business_address) setBusinessAddress(profile.business_address);
      if (profile.category) setCategory(profile.category);
      if (profile.website_url) setWebsiteUrl(profile.website_url);
      if (profile.description) setDescription(profile.description);
      if (profile.logo_url) setLogoUrl(profile.logo_url);
      if (profile.instagram_url) setInstagramUrl(profile.instagram_url);
      if (profile.youtube_url) setYoutubeUrl(profile.youtube_url);
      
      const calculatedStep = getStepIndex();
      setActiveStep((prev) => Math.max(prev, calculatedStep));
    }
  }, [profile]);

  const handleStep1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStep1Error("");
    setSavingStep1(true);
    try {
      const trimmedUser = brandUsername.trim();
      const trimmedEmail = brandEmail.trim();
      if (!trimmedUser) {
        setStep1Error("Brand name cannot be empty.");
        setSavingStep1(false);
        return;
      }
      if (!trimmedEmail) {
        setStep1Error("Business email cannot be empty.");
        setSavingStep1(false);
        return;
      }

      const { updateBrandProfile } = await import("@/lib/api");
      await updateBrandProfile({
        username: trimmedUser,
        email: trimmedEmail,
        business_address: businessAddress.trim(),
      });
      setActiveStep(2);
      await onProfileUpdated(true);
    } catch (err: any) {
      setStep1Error(err.message || "Failed to update brand profile credentials.");
    } finally {
      setSavingStep1(false);
    }
  };

  const handleProfileSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError("");
    setSubmittingProfile(true);

    if (!logoUrl && !logoFileToUpload) {
      setProfileError("Please select a brand logo first.");
      setSubmittingProfile(false);
      return;
    }
    if (!instagramUrl && !youtubeUrl) {
      setProfileError("Please connect at least one social media channel (Instagram or YouTube).");
      setSubmittingProfile(false);
      return;
    }
    if (category === "SaaS Based" && (!websiteUrl || !websiteUrl.trim())) {
      setProfileError("Website URL is required for SaaS Based brands.");
      setSubmittingProfile(false);
      return;
    }

    try {
      let finalLogoUrl = logoUrl;

      // If a new file is staged, upload it now
      if (logoFileToUpload) {
        setUploadingLogo(true);
        try {
          const { uploadBrandLogo } = await import("@/lib/api");
          const res = await uploadBrandLogo(logoFileToUpload);
          if (res && (res.logo_url || (res as any).url)) {
            finalLogoUrl = res.logo_url || (res as any).url;
            setLogoUrl(finalLogoUrl);
          }
        } catch (uploadErr: any) {
          console.error("Logo upload failed:", uploadErr);
          setProfileError(uploadErr.message || "Failed to upload logo image.");
          setSubmittingProfile(false);
          setUploadingLogo(false);
          return;
        } finally {
          setUploadingLogo(false);
        }
      }

      const res = await submitBrandProfile({
        logo_url: finalLogoUrl,
        banner_url: null,
        description: description,
        category: category as any,
        instagram_url: instagramUrl,
        youtube_url: youtubeUrl,
        website_url: websiteUrl,
      });

      toast({
        title: "Brand Profile Ready!",
        description: res.msg || "Your brand profile is verified and active.",
        className: "bg-emerald-50 border-emerald-200 text-emerald-950",
      });

      await onProfileUpdated(true);
      setActiveStep(3);
    } catch (err: any) {
      setProfileError(err.message || "An error occurred while submitting your profile.");
    } finally {
      setSubmittingProfile(false);
    }
  };

  const handleConfirmOAuthModal = () => {
    if (!mockInputName.trim()) {
      toast({
        title: "Input required",
        description: "Please enter a username or channel name.",
        variant: "destructive",
      });
      return;
    }

    if (oauthProvider === "instagram") {
      const sanitized = mockInputName.replace("@", "").trim();
      setInstagramUrl(`https://instagram.com/${sanitized}`);
      toast({
        title: "Instagram Linked",
        description: `Connected @${sanitized} to your brand profile.`,
        className: "bg-pink-50 border-pink-200 text-pink-900",
      });
    } else if (oauthProvider === "youtube") {
      const sanitized = mockInputName.trim().replace(/\s+/g, "_");
      setYoutubeUrl(`https://youtube.com/@${sanitized}`);
      toast({
        title: "YouTube Linked",
        description: `Connected ${mockInputName} to your brand profile.`,
        className: "bg-red-50 border-red-200 text-red-900",
      });
    }

    setOauthModalOpen(false);
    setMockInputName("");
    setOauthProvider(null);
  };

  const onboardingStatus = profile?.onboarding_status;

  return (
    <>
      <Stepper
        layout="split"
        accent="brand"
        activeStep={activeStep}
        onStepChange={(step) => setActiveStep(step)}
        stepLabels={["Brand Details", "Profile & Socials", "Review & Launch"]}
        onboardingTitle="Brand Onboarding"
        hideFooter={true}
        disableStepIndicators={false}
        sidebarHeader={
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-blue/10 border border-brand-blue/20 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-brand-blue" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-wider text-steel">Signed in as</p>
              <p className="font-display font-bold text-sm text-ink truncate">{profile?.username || "Brand Account"}</p>
            </div>
          </div>
        }
        sidebarFooter={
          <div className="space-y-2 text-xs text-slate">
            <p className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
              Zero-Fee UPI &amp; Base L2 Deposits
            </p>
            <p className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-brand-blue flex-shrink-0" />
              Instant Creator Campaign Distribution
            </p>
          </div>
        }
      >
        {/* Step 1: Brand Credentials & Registered Business Details */}
        <Step>
          <div className="space-y-5 text-left py-1">
            <div className="flex items-center gap-3 pb-4 border-b border-black/10">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-ink">Brand Identity &amp; Credentials</h3>
                <p className="text-xs text-slate">Configure your official brand name and primary business address.</p>
              </div>
            </div>

            <form onSubmit={handleStep1Submit} className="space-y-5">
              <div className="bg-black/[0.02] p-4 sm:p-5 rounded-2xl border border-black/10 space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-semibold text-ink">
                      Brand Name / Trade Name <span className="text-rose-600">*</span>
                    </label>
                    {profile?.username && brandUsername !== profile.username && (
                      <button
                        type="button"
                        onClick={() => setBrandUsername(profile.username)}
                        className="text-[11px] text-brand-blue hover:text-brand-blue/80 font-semibold hover:underline cursor-pointer"
                      >
                        Use default ({profile.username})
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Input
                      type="text"
                      value={brandUsername}
                      placeholder={profile?.username || "Enter brand name"}
                      onChange={(e) => setBrandUsername(e.target.value)}
                      className="font-medium bg-white"
                      required
                    />
                  </div>
                  <p className="text-[11px] text-slate mt-1">
                    Your brand name displayed to creators across campaign briefs and agreements.
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-ink">
                      Business Contact Email <span className="text-rose-600">*</span>
                    </label>
                  </div>
                  <Input
                    type="email"
                    value={brandEmail}
                    placeholder={profile?.email || "business@brand.com"}
                    onChange={(e) => setBrandEmail(e.target.value)}
                    className="font-medium bg-white"
                    required
                  />
                  <p className="text-[11px] text-slate mt-1">
                    Direct email for invoice receipts, campaign notifications, and tax certificates.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink mb-1.5">
                    Registered Business Address
                  </label>
                  <Textarea
                    placeholder="Enter city, state, and address for invoicing..."
                    value={businessAddress}
                    onChange={(e) => setBusinessAddress(e.target.value)}
                    rows={2}
                    className="bg-white"
                  />
                  <p className="text-[11px] text-slate mt-1">
                    Used on your deposit invoices. (You can also link a GSTIN later from the sidebar).
                  </p>
                </div>
              </div>

              {step1Error && (
                <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-700 font-medium">
                  {step1Error}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  variant="brand"
                  disabled={savingStep1}
                  className="min-h-[44px] px-6 flex items-center gap-2 text-sm"
                >
                  {savingStep1 ? "Saving..." : "Save & Proceed to Profile Setup"}
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </form>
          </div>
        </Step>

        {/* Step 2: Brand Profile Setup */}
        <Step>
          <div className="space-y-5 text-left py-1">
            <div className="flex items-center gap-3 pb-4 border-b border-black/10">
              <div className="w-10 h-10 rounded-xl bg-brand-blue/10 border border-brand-blue/20 text-brand-blue flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-ink">Setup Brand Profile Customizations</h3>
                <p className="text-xs text-slate">Configure business category, branding logo, and social media channels.</p>
              </div>
            </div>

            <form onSubmit={handleProfileSetupSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-ink mb-2.5">Business Category</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: "Personal Agency",
                      title: "Personal Agency",
                      benefits: ["Clipping", "Influencer UGC"],
                      description: "Best for agencies managing creator networks or talent.",
                      badgeColor: "bg-brand-blue/10 text-brand-blue border-brand-blue/25"
                    },
                    {
                      id: "Product Based",
                      title: "Product Based",
                      benefits: ["Clipping", "Influencer UGC", "Affiliate"],
                      description: "Best for e-commerce and physical product brands.",
                      badgeColor: "bg-emerald-50 text-emerald-700 border-emerald-200"
                    },
                    {
                      id: "SaaS Based",
                      title: "SaaS Based",
                      benefits: ["Clipping", "Influencer UGC", "Affiliate"],
                      description: "Best for software platforms and subscription tools.",
                      badgeColor: "bg-brand-blue/10 text-brand-blue border-brand-blue/25"
                    }
                  ].map((opt) => {
                    const isSelected = category === opt.id;
                    return (
                      <button
                        type="button"
                        key={opt.id}
                        onClick={() => setCategory(opt.id)}
                        className={`flex flex-col justify-between border-2 rounded-xl p-3.5 transition-colors duration-150 text-left h-full cursor-pointer ${
                          isSelected
                            ? "border-brand-blue bg-brand-blue/[0.04] ring-2 ring-brand-blue/15"
                            : "border-black/10 hover:border-black/25 bg-white"
                        }`}
                      >
                        <div>
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-bold text-xs text-ink">{opt.title}</span>
                            <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                              isSelected ? "border-brand-blue bg-brand-blue" : "border-black/25"
                            }`}>
                              {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>
                          </div>
                          <p className="text-[11px] text-slate mb-2 leading-relaxed">
                            {opt.description}
                          </p>
                        </div>
                        <div className="mt-auto pt-2 border-t border-dashed border-black/10 w-full">
                          <div className="flex flex-wrap gap-1">
                            {opt.benefits.map((b) => (
                              <span
                                key={b}
                                className={`text-[9.5px] px-1.5 py-0.5 rounded font-semibold border ${
                                  isSelected
                                    ? opt.badgeColor
                                    : "bg-black/[0.03] text-slate border-black/10"
                                }`}
                              >
                                {b}
                              </span>
                            ))}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Official Website URL</label>
                <div className="relative">
                  <Input
                    type="url"
                    placeholder="https://yourbrand.com"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    className="pr-9"
                  />
                  <Globe className="w-4 h-4 text-steel absolute right-3 top-3" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1.5">Brand Description</label>
                <Textarea
                  placeholder="Describe your brand products, campaign styles, and audience..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                />
              </div>

              <div>
                <ImageCropInput
                  value={logoPreviewUrl || logoUrl}
                  onChange={(file, previewUrl) => {
                    setLogoPreviewUrl(previewUrl);
                    setLogoFileToUpload(file);
                    if (file || previewUrl) {
                      setProfileError("");
                    } else {
                      setLogoUrl("");
                    }
                  }}
                  aspectRatio="1:1"
                  disabled={uploadingLogo}
                  label="Brand Logo (Mandatory)"
                />
              </div>

              <div className="border-t border-black/10 pt-4">
                <div className="mb-3">
                  <h4 className="text-xs font-bold text-ink">Social Media Channels (Mandatory)</h4>
                  <p className="text-[11px] text-slate">
                    Connect either your Instagram Professional Account, your YouTube Channel, or both.
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  {/* Instagram Connection */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-black/[0.02] border border-black/10 rounded-xl gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="bg-black/[0.05] border border-black/10 p-2 rounded-lg text-ink flex-shrink-0">
                        <Instagram className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-ink">Instagram Professional Account</p>
                        {instagramUrl ? (
                          <p className="text-[11px] text-emerald-700 font-medium truncate">Connected as {getInstagramHandle(instagramUrl)}</p>
                        ) : (
                          <p className="text-[11px] text-slate">Not connected</p>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0">
                      {instagramUrl ? (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setInstagramUrl("")}
                          className="text-rose-700 hover:text-rose-800 hover:bg-rose-50 border-rose-200 text-xs min-h-[44px] w-full sm:w-auto"
                        >
                          Disconnect
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="brand"
                          onClick={() => {
                            setOauthProvider("instagram");
                            setMockInputName("brand_instagram");
                            setOauthModalOpen(true);
                          }}
                          className="text-xs min-h-[44px] w-full sm:w-auto"
                        >
                          Connect Account
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* YouTube Connection */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-black/[0.02] border border-black/10 rounded-xl gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="bg-black/[0.05] border border-black/10 p-2 rounded-lg text-ink flex-shrink-0">
                        <Youtube className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-ink">YouTube Channel</p>
                        {youtubeUrl ? (
                          <p className="text-[11px] text-emerald-700 font-medium truncate">Connected as {getYoutubeChannel(youtubeUrl)}</p>
                        ) : (
                          <p className="text-[11px] text-slate">Not connected</p>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0">
                      {youtubeUrl ? (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setYoutubeUrl("")}
                          className="text-rose-700 hover:text-rose-800 hover:bg-rose-50 border-rose-200 text-xs min-h-[44px] w-full sm:w-auto"
                        >
                          Disconnect
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="brand"
                          onClick={() => {
                            setOauthProvider("youtube");
                            setMockInputName("Brand Official Channel");
                            setOauthModalOpen(true);
                          }}
                          className="text-xs min-h-[44px] w-full sm:w-auto"
                        >
                          Connect Channel
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {profileError && <p className="text-rose-700 text-xs font-medium">{profileError}</p>}

              <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActiveStep(1)}
                  className="text-xs min-h-[44px]"
                >
                  Back to Details
                </Button>
                <Button
                  type="submit"
                  variant="brand"
                  className="min-h-[44px] px-6 flex items-center justify-center gap-2 text-sm"
                  disabled={submittingProfile}
                >
                  {submittingProfile ? "Completing Setup..." : "Complete & Launch Brand"}
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </form>
          </div>
        </Step>

        {/* Step 3: Complete & Ready */}
        <Step>
          <div className="space-y-6 text-left py-2">
            <div className="text-center py-6 sm:py-8 space-y-4">
              <div className="w-16 h-16 bg-emerald-50 text-emerald-700 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h3 className="font-display text-2xl font-bold text-ink">Brand Setup Complete!</h3>
              <p className="text-xs text-slate max-w-md mx-auto leading-relaxed">
                Your brand identity has been verified. You can now deposit budget via UPI or Base L2, create UGC/clipping campaigns, and partner with top creators.
              </p>
              <div className="pt-4 flex flex-col sm:flex-row justify-center gap-3">
                <Button
                  type="button"
                  variant="brand"
                  onClick={() => navigate("/brand/dashboard")}
                  className="min-h-[44px] px-6 inline-flex items-center gap-2 text-sm"
                >
                  Go to Brand Dashboard
                  <ChevronRight className="w-4 h-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/brand/create?type=influencer")}
                  className="min-h-[44px] text-brand-blue border-brand-blue/25 hover:bg-brand-blue/5 px-5 text-sm"
                >
                  Launch UGC Campaign
                </Button>
              </div>
            </div>
          </div>
        </Step>
      </Stepper>

      {/* Accessible OAuth Dialog */}
      <Dialog open={oauthModalOpen} onOpenChange={setOauthModalOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader className="text-left">
            <div className="flex items-center gap-3 pr-8">
              <div className="p-2.5 bg-brand-blue/10 border border-brand-blue/20 text-brand-blue rounded-xl shrink-0">
                {oauthProvider === "instagram" ? (
                  <Instagram className="w-5 h-5" />
                ) : (
                  <Youtube className="w-5 h-5" />
                )}
              </div>
              <div>
                <DialogTitle className="font-display text-base font-bold text-ink">
                  Connect {oauthProvider === "instagram" ? "Instagram" : "YouTube"}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate">
                  Enter your official social handle or channel name.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <Input
            type="text"
            placeholder={oauthProvider === "instagram" ? "@yourbrand" : "Your Channel Name"}
            value={mockInputName}
            onChange={(e) => setMockInputName(e.target.value)}
            autoFocus
          />

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOauthModalOpen(false);
                setMockInputName("");
              }}
              className="min-h-[44px] text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="brand"
              onClick={handleConfirmOAuthModal}
              className="min-h-[44px] text-xs"
            >
              Connect Channel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
