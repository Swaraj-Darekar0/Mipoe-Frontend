import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImageCropInput } from "@/components/ui/ImageCropInput";
import { StatusPill } from "@/components/ui/PortalPrimitives";
import { useToast } from "@/hooks/use-toast";
import { createCampaign, uploadCampaignImage, getBrandProfile } from "@/lib/api";
import { compressImage } from "@/utils/imageCompression";
import { StudioPreviewRail } from "@/components/brand/StudioPreviewRail";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon,
  ArrowDown01Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Delete02Icon,
  InstagramIcon,
  Layers01Icon,
  Link01Icon,
  PlusSignIcon,
  Shield01Icon,
  SparklesIcon,
  UserMultipleIcon,
  YoutubeIcon,
} from "@hugeicons/core-free-icons";

interface UgcCampaignBuilderProps {
  businessCategory?: string;
  brandId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const FOLLOWER_RANGES = [
  { value: "0 - 1,000", label: "0 - 1K followers (Nano)", minCpv: 100 },
  { value: "1,000 - 5,000", label: "1K - 5K followers (Micro)", minCpv: 100 },
  { value: "5,000 - 10,000", label: "5K - 10K followers (Mid-Tier)", minCpv: 200 },
  { value: "10,000 - 50,000", label: "10K - 50K followers (Rising)", minCpv: 200 },
  { value: "50,000 - 100,000", label: "50K - 100K followers (Macro)", minCpv: 200 },
  { value: "100,000+", label: "100K+ followers (Elite / Celebrity)", minCpv: 200 },
];

export const UgcCampaignBuilder: React.FC<UgcCampaignBuilderProps> = ({
  businessCategory: initialBusinessCategory,
  brandId: initialBrandId,
  onSuccess,
  onCancel,
}) => {
  const navigate = useNavigate();
  const { toast } = useToast();

  // Brand profile & compliance state
  const [businessCategory, setBusinessCategory] = useState<string>(
    initialBusinessCategory || "Personal Agency"
  );
  const [resolvedBrandId, setResolvedBrandId] = useState<string>(
    initialBrandId || localStorage.getItem("brand_id") || "1"
  );

  useEffect(() => {
    if (!initialBusinessCategory || !initialBrandId) {
      getBrandProfile()
        .then((profile) => {
          if (profile.category) setBusinessCategory(profile.category);
          if (profile.id) setResolvedBrandId(String(profile.id));
        })
        .catch((err) => {
          console.error("Failed to load brand profile for UGC campaign builder", err);
        });
    }
  }, [initialBusinessCategory, initialBrandId]);

  // Campaign Category options based on businessCategory
  const getAvailableCampaignCategories = () => {
    if (businessCategory === "Personal Agency") {
      return [{ value: "promotional", label: "Promotional (YouTube, Gaming, Business)" }];
    } else if (businessCategory === "Product Based") {
      return [
        { value: "fashion", label: "Fashion & Apparel" },
        { value: "beauty", label: "Beauty & Cosmetics" },
        { value: "electronics", label: "Electronics & Tech" },
        { value: "home_kitchen", label: "Home & Kitchen" },
        { value: "fitness_wellness", label: "Fitness & Wellness" },
      ];
    }
    return [
      { value: "promotional", label: "Promotional (YouTube, Gaming, Business)" },
      { value: "fashion", label: "Fashion & Apparel" },
      { value: "beauty", label: "Beauty & Cosmetics" },
      { value: "electronics", label: "Electronics & Tech" },
      { value: "home_kitchen", label: "Home & Kitchen" },
      { value: "fitness_wellness", label: "Fitness & Wellness" },
      { value: "gaming", label: "Gaming" },
      { value: "education", label: "Education" },
      { value: "finance_crypto", label: "Finance & Crypto" },
    ];
  };

  // Form Fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("promotional");
  const [platform, setPlatform] = useState<string>("Instagram");
  const [followerRange, setFollowerRange] = useState<string>("0 - 1,000");
  const [assetLink, setAssetLink] = useState("");
  const [deadline, setDeadline] = useState("");

  // CPV Pricing
  const isBelow5k = followerRange === "0 - 1,000" || followerRange === "1,000 - 5,000";
  const minCpv = isBelow5k ? 100 : 200;
  const [cpv, setCpv] = useState<number>(100);
  const [displayCpv, setDisplayCpv] = useState<string>("100");
  const [basePayout, setBasePayout] = useState<number>(1000);
  const [minSpreadPct, setMinSpreadPct] = useState<number>(1.5);

  // Keep CPV aligned with minCpv when follower range changes
  useEffect(() => {
    if (cpv < minCpv) {
      setCpv(minCpv);
      setDisplayCpv(String(minCpv));
    }
  }, [minCpv, cpv]);

  // Sync category default
  useEffect(() => {
    const cats = getAvailableCampaignCategories();
    if (cats.length > 0 && !cats.some((c) => c.value === category)) {
      setCategory(cats[0].value);
    }
  }, [businessCategory]);

  // Interactive Guidelines / Instructions
  const [guidelines, setGuidelines] = useState<string[]>([
    "Feature the product prominently in the opening 3 seconds",
    "Share authentic personal experience highlighting key product benefits",
    "Tag our official handle and place required promotion link in bio/caption",
    "Adhere to all platform advertising and sponsored content disclosure standards",
  ]);

  // Advanced Options
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [hashtag, setHashtag] = useState("");
  const [audio, setAudio] = useState("");

  // 16:9 Cover Image
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  // Status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Minimum date for deadline: today
  const todayStr = new Date().toISOString().split("T")[0];

  const handleCpvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDisplayCpv(e.target.value);
  };

  const handleCpvBlur = () => {
    const parsed = parseFloat(displayCpv);
    if (!isNaN(parsed)) {
      let rounded = Math.round(parsed / 100) * 100;
      if (rounded < minCpv) rounded = minCpv;
      setCpv(rounded);
      setDisplayCpv(String(rounded));
    } else {
      setCpv(minCpv);
      setDisplayCpv(String(minCpv));
    }
  };

  const handleAddGuideline = () => {
    setGuidelines([...guidelines, ""]);
  };

  const handleUpdateGuideline = (index: number, val: string) => {
    const updated = [...guidelines];
    updated[index] = val;
    setGuidelines(updated);
  };

  const handleRemoveGuideline = (index: number) => {
    if (guidelines.length <= 1) return;
    setGuidelines(guidelines.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Please enter a campaign name.");
      return;
    }
    if (!platform) {
      setError("Please select a platform (Instagram or YouTube).");
      return;
    }
    if (!deadline) {
      setError("Please select a deadline date for the campaign.");
      return;
    }
    if (cpv < minCpv) {
      setError(`Minimum CPV for "${followerRange}" is ₹${minCpv}.`);
      return;
    }

    setLoading(true);

    try {
      let imageUrl = "";
      if (imageFile) {
        try {
          const compressed = await compressImage(imageFile);
          imageUrl = await uploadCampaignImage(compressed);
        } catch (uploadErr) {
          throw new Error("Failed to upload cover image. Please check image format and size.");
        }
      }

      // Format guidelines into requirements text
      const formattedRequirements = guidelines
        .map((g, idx) => `${idx + 1}. ${g.trim()}`)
        .filter((line) => line.split(". ")[1]?.length > 0)
        .join("\n");

      await createCampaign({
        brand_id: resolvedBrandId,
        platform,
        budget: 0,
        funds_allocated: 0,
        funds_distributed: 0,
        cpv,
        hashtag: hashtag.trim() || null,
        audio: audio.trim() || null,
        deadline,
        name: name.trim(),
        description: description.trim(),
        view_threshold: 1000,
        baseline_view_threshold: 10000,
        base_payout: Math.max(basePayout, 1000),
        min_spread_ratio: Math.max(minSpreadPct, 1.5) / 100,
        requirements: formattedRequirements || null,
        asset_link: assetLink.trim(),
        category,
        image_url: imageUrl,
        campaign_type: "influencer",
        follower_range: followerRange,
      });

      setSuccess("UGC / Influencer campaign launched successfully!");
      toast({
        title: "Campaign Launched!",
        description: `"${name}" is now live and accepting creator submissions.`,
      });

      if (onSuccess) {
        onSuccess();
      } else {
        setTimeout(() => {
          navigate("/brand/dashboard?tab=campaigns");
        }, 800);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("An unexpected error occurred while creating the campaign.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pb-20 lg:pb-6">
      <div className="lg:col-span-7 w-full bg-white rounded-2xl border border-black/10 shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        {/* Header Banner */}
        <div className="p-4 sm:p-5 border-b border-black/[0.08] bg-[#fafafb]">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-brand-blue/10 text-brand-blue flex items-center justify-center shrink-0 border border-brand-blue/20">
              <HugeiconsIcon icon={SparklesIcon} size={20} strokeWidth={1.8} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
                  UGC / Influencer Brief
                </h2>
                <StatusPill tone="brand">
                  <span className="inline-flex items-center gap-1">
                    <HugeiconsIcon icon={UserMultipleIcon} size={12} strokeWidth={1.8} aria-hidden="true" />
                    Influencer / UGC
                  </span>
                </StatusPill>
              </div>
              <p className="font-helvetica text-xs text-slate mt-0.5">
                Collaborate with verified creators to produce authentic short-form reels and drive conversions.
              </p>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-4 sm:p-5 space-y-6">
          {/* Cover Image Upload (16:9) */}
          <div className="space-y-1.5">
            <label className="block font-mono text-[11px] font-bold uppercase tracking-widest text-steel">
              Campaign Cover Banner (16:9)
            </label>
            <ImageCropInput
              value={imagePreview || ""}
              onChange={(file, previewUrl) => {
                setImagePreview(previewUrl);
                setImageFile(file);
              }}
              aspectRatio="16:9"
              accent="brand"
              label=""
              placeholder="Upload 16:9 campaign cover image for creator feeds"
              disabled={loading}
            />
            <p className="font-helvetica text-[11px] text-steel">
              Recommended ratio 16:9 (1280×720px). Updates live in the preview card.
            </p>
          </div>

          {/* Section 1: Campaign Details */}
          <div className="space-y-4 pt-4 border-t border-black/[0.08]">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-steel">
              1. Campaign Identity &amp; Brief
            </h3>

            <div className="space-y-1.5">
              <label className="block font-helvetica text-xs font-semibold text-ink">
                Campaign Name <span className="text-brand-blue">*</span>
              </label>
              <Input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Summer Skincare Routine Review"
                required
                className="min-h-[44px] rounded-xl border-black/15 text-sm font-helvetica focus-visible:border-brand-blue focus-visible:ring-brand-blue/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block font-helvetica text-xs font-semibold text-ink">
                  Product / Niche Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-black/15 bg-white text-sm font-helvetica text-ink focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition-colors duration-150"
                >
                  {getAvailableCampaignCategories().map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block font-helvetica text-xs font-semibold text-ink">
                  Target Platform <span className="text-brand-blue">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2 min-h-[44px]">
                  <button
                    type="button"
                    onClick={() => setPlatform("Instagram")}
                    className={`flex items-center justify-center gap-1.5 px-3 min-h-[44px] rounded-xl border text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                      platform === "Instagram"
                        ? "bg-brand-blue/10 border-brand-blue text-brand-blue"
                        : "bg-black/[0.02] border-black/10 text-slate hover:bg-black/[0.04]"
                    }`}
                  >
                    <HugeiconsIcon icon={InstagramIcon} size={15} strokeWidth={1.8} aria-hidden="true" />
                    Instagram
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlatform("YouTube")}
                    className={`flex items-center justify-center gap-1.5 px-3 min-h-[44px] rounded-xl border text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                      platform === "YouTube"
                        ? "bg-brand-blue/10 border-brand-blue text-brand-blue"
                        : "bg-black/[0.02] border-black/10 text-slate hover:bg-black/[0.04]"
                    }`}
                  >
                    <HugeiconsIcon icon={YoutubeIcon} size={15} strokeWidth={1.8} aria-hidden="true" />
                    YouTube
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block font-helvetica text-xs font-semibold text-ink">
                Campaign Description / Goal
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your campaign goals, brand tone, key talking points, and audience expectations..."
                rows={3}
                className="w-full font-helvetica text-sm p-3 rounded-xl border border-black/15 bg-white text-ink placeholder:text-steel focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition-colors duration-150"
              />
            </div>
          </div>

          {/* Section 2: Creator Follower Tier & CPV Payout */}
          <div className="space-y-4 pt-4 border-t border-black/[0.08]">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-steel">
                2. Target Creator Tier &amp; CPV Rate
              </h3>
              <StatusPill tone="brand">
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <HugeiconsIcon icon={Shield01Icon} size={12} strokeWidth={1.8} aria-hidden="true" />
                  Min CPV: ₹{minCpv}
                </span>
              </StatusPill>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block font-helvetica text-xs font-semibold text-ink">
                  Target Creator Follower Range
                </label>
                <select
                  value={followerRange}
                  onChange={(e) => setFollowerRange(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-black/15 bg-white text-sm font-helvetica text-ink focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition-colors duration-150"
                >
                  {FOLLOWER_RANGES.map((tier) => (
                    <option key={tier.value} value={tier.value}>
                      {tier.label}
                    </option>
                  ))}
                </select>
                <p className="font-helvetica text-[11px] text-steel">
                  Only creators meeting this follower bracket can apply.
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block font-helvetica text-xs font-semibold text-ink">
                    CPV (Per 1,000 Views) ₹
                  </label>
                  <span className="font-mono text-[11px] font-semibold text-brand-blue">
                    Multiples of ₹100
                  </span>
                </div>
                <Input
                  type="number"
                  step={100}
                  min={minCpv}
                  value={displayCpv}
                  onChange={handleCpvChange}
                  onBlur={handleCpvBlur}
                  placeholder={`Min ₹${minCpv}`}
                  className="min-h-[44px] rounded-xl border-black/15 font-mono tabular-nums text-sm focus-visible:border-brand-blue focus-visible:ring-brand-blue/20"
                />
                <p className="font-helvetica text-[11px] text-steel">
                  Rate per +1,000 views earned above the 10,000-view baseline.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1.5">
                <label className="block font-helvetica text-xs font-semibold text-ink">
                  10K Baseline Unlock (₹)
                </label>
                <Input
                  type="number"
                  min={1000}
                  step={100}
                  value={basePayout}
                  onChange={(e) => setBasePayout(Math.max(1000, Number(e.target.value) || 1000))}
                  className="min-h-[44px] rounded-xl border-black/15 font-mono tabular-nums text-sm focus-visible:border-brand-blue focus-visible:ring-brand-blue/20"
                />
                <p className="font-helvetica text-[11px] text-steel">
                  Unlocked once an accepted UGC reel crosses 10,000 views (min ₹1,000).
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block font-helvetica text-xs font-semibold text-ink">
                  Min Organic Spread Ratio (%)
                </label>
                <Input
                  type="number"
                  min={1.5}
                  max={25}
                  step={0.1}
                  value={minSpreadPct}
                  onChange={(e) => setMinSpreadPct(Math.max(1.5, Number(e.target.value) || 1.5))}
                  className="min-h-[44px] rounded-xl border-black/15 font-mono tabular-nums text-sm focus-visible:border-brand-blue focus-visible:ring-brand-blue/20"
                />
                <p className="font-helvetica text-[11px] text-steel">
                  Minimum (Shares + Saves) / Views ratio checked on UGC verification (floor 1.5%).
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Product Asset Link & Creative Brief */}
          <div className="space-y-4 pt-4 border-t border-black/[0.08]">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-steel">
              3. Product &amp; Creative Brief Link
            </h3>

            <div className="space-y-1.5">
              <label className="block font-helvetica text-xs font-semibold text-ink">
                Product / Creative Brief Link (Optional)
              </label>
              <div className="relative">
                <Input
                  type="url"
                  value={assetLink}
                  onChange={(e) => setAssetLink(e.target.value)}
                  placeholder="https://yourbrand.com/products/xyz or Google Drive creative brief"
                  className="min-h-[44px] rounded-xl border-black/15 pl-9 text-sm font-helvetica focus-visible:border-brand-blue focus-visible:ring-brand-blue/20"
                />
                <HugeiconsIcon icon={Link01Icon} size={16} strokeWidth={1.8} className="text-steel absolute left-3 top-3.5" aria-hidden="true" />
              </div>
              <p className="font-helvetica text-[11px] text-steel">
                Influencers use this link to inspect product specs, download brand assets, or request gifting.
              </p>
            </div>
          </div>

          {/* Section 4: Custom Influencer Guidelines */}
          <div className="space-y-4 pt-4 border-t border-black/[0.08]">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-steel">
                4. Influencer Guidelines &amp; Instructions
              </h3>
              <span className="font-mono text-[11px] text-steel tabular-nums">
                {guidelines.length} guideline{guidelines.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="bg-black/[0.02] p-3.5 sm:p-4 rounded-xl border border-black/[0.08] space-y-2.5">
              {guidelines.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-steel w-5 shrink-0 text-center tabular-nums">
                    {index + 1}.
                  </span>
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => handleUpdateGuideline(index, e.target.value)}
                    placeholder={`Guideline #${index + 1}...`}
                    className="flex-1 min-h-[40px] border border-black/15 rounded-lg px-3 py-1.5 font-helvetica text-xs sm:text-sm bg-white text-ink placeholder:text-steel focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition-colors duration-150"
                  />
                  {guidelines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveGuideline(index)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center text-steel hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors duration-150 cursor-pointer shrink-0"
                      title="Remove guideline"
                      aria-label={`Remove guideline ${index + 1}`}
                    >
                      <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddGuideline}
                className="mt-2 min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:bg-brand-blue/10 px-3 py-1.5 rounded-lg transition-colors duration-150 cursor-pointer"
              >
                <HugeiconsIcon icon={PlusSignIcon} size={15} strokeWidth={2} aria-hidden="true" />
                Add Guideline
              </button>
            </div>
          </div>

          {/* Section 5: Schedule & Advanced Rules */}
          <div className="space-y-4 pt-4 border-t border-black/[0.08]">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-steel">
              5. Schedule &amp; Advanced Rules
            </h3>

            <div className="space-y-1.5">
              <label className="block font-helvetica text-xs font-semibold text-ink">
                Campaign Deadline <span className="text-brand-blue">*</span>
              </label>
              <div className="relative">
                <Input
                  type="date"
                  min={todayStr}
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  required
                  className="min-h-[44px] rounded-xl border-black/15 pl-9 font-mono text-sm focus-visible:border-brand-blue focus-visible:ring-brand-blue/20"
                />
                <HugeiconsIcon icon={Clock01Icon} size={16} strokeWidth={1.8} className="text-steel absolute left-3 top-3.5" aria-hidden="true" />
              </div>
              <p className="font-helvetica text-[11px] text-steel">
                Last date for creators to submit approved content.
              </p>
            </div>

            {/* Optional Advanced Accordion */}
            <div className="border border-black/10 rounded-xl overflow-hidden">
              <button
                type="button"
                aria-expanded={isAdvancedOpen}
                onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
                className="w-full min-h-[44px] flex items-center justify-between p-3.5 text-left text-xs font-semibold text-ink hover:bg-black/[0.02] transition-colors duration-150 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <HugeiconsIcon icon={Layers01Icon} size={15} strokeWidth={1.8} className="text-brand-blue" aria-hidden="true" />
                  Advanced Tags &amp; Audio Rules (Optional)
                </span>
                <HugeiconsIcon
                  icon={ArrowDown01Icon}
                  size={16}
                  strokeWidth={1.8}
                  className={`text-steel transition-transform duration-300 [transition-timing-function:var(--ease-in-out)] ${
                    isAdvancedOpen ? "rotate-180 text-ink" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              <div className="inline-drawer-grid" data-open={isAdvancedOpen ? "true" : "false"} aria-hidden={!isAdvancedOpen}>
                <div className="inline-drawer-inner">
                  <div className="p-4 bg-[#fafafb] border-t border-black/[0.08] space-y-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate">
                        Mandatory Hashtags
                      </label>
                      <Input
                        type="text"
                        value={hashtag}
                        onChange={(e) => setHashtag(e.target.value)}
                        placeholder="#BrandName #Sponsored #SummerLook"
                        className="min-h-[40px] rounded-lg border-black/15 text-xs bg-white focus-visible:border-brand-blue focus-visible:ring-brand-blue/20"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate">
                        Sound / Audio Track Link
                      </label>
                      <Input
                        type="text"
                        value={audio}
                        onChange={(e) => setAudio(e.target.value)}
                        placeholder="https://instagram.com/reels/audio/... or trending audio name"
                        className="min-h-[40px] rounded-lg border-black/15 text-xs bg-white focus-visible:border-brand-blue focus-visible:ring-brand-blue/20"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Alerts */}
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-500/25 flex items-center gap-2.5 text-xs text-rose-700">
              <HugeiconsIcon icon={Alert02Icon} size={16} strokeWidth={1.8} className="text-rose-600 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-500/25 flex items-center gap-2.5 text-xs text-emerald-700">
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={16} strokeWidth={1.8} className="text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{success}</span>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-4 border-t border-black/[0.08] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel ? onCancel : () => navigate("/brand/dashboard")}
              disabled={loading}
              className="w-full sm:w-auto min-h-[44px] text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="brand"
              disabled={loading}
              className="w-full sm:w-auto min-h-[44px] text-xs lg:hidden"
            >
              {loading ? "Launching Campaign..." : "Launch UGC Campaign"}
            </Button>
          </div>
        </div>
      </div>

      {/* Right Sticky Preview & Economics Estimator */}
      <StudioPreviewRail
        mode="influencer"
        name={name}
        description={description}
        category={category}
        platform={platform}
        cpv={cpv}
        imagePreview={imagePreview}
        deadline={deadline}
        followerRange={followerRange}
        rulesCount={guidelines.filter((g) => g.trim()).length}
        loading={loading}
      />
    </form>
  );
};

export default UgcCampaignBuilder;
