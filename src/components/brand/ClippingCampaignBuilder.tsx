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
  Coins01Icon,
  Delete02Icon,
  EyeIcon,
  InstagramIcon,
  Layers01Icon,
  Link01Icon,
  PlusSignIcon,
  ScissorIcon,
  Video01Icon,
  YoutubeIcon,
} from "@hugeicons/core-free-icons";

interface ClippingCampaignBuilderProps {
  businessCategory?: string;
  brandId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const ClippingCampaignBuilder: React.FC<ClippingCampaignBuilderProps> = ({
  businessCategory: initialBusinessCategory,
  brandId: initialBrandId,
  onSuccess,
  onCancel,
}) => {
  const navigate = useNavigate();
  const { toast } = useToast();

  // Brand profile & category state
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
          console.error("Failed to load brand profile for Clipping campaign builder", err);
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
    } else if (businessCategory === "SaaS Based") {
      return [
        { value: "software_tools", label: "Software & SaaS Tools" },
        { value: "gaming", label: "Gaming" },
        { value: "education", label: "Education & EdTech" },
        { value: "finance_crypto", label: "Finance & Crypto" },
      ];
    }
    return [
      { value: "promotional", label: "Promotional (YouTube, Gaming, Business)" },
      { value: "fashion", label: "Fashion & Apparel" },
      { value: "beauty", label: "Beauty & Cosmetics" },
      { value: "electronics", label: "Electronics & Tech" },
      { value: "home_kitchen", label: "Home & Kitchen" },
      { value: "fitness_wellness", label: "Fitness & Wellness" },
      { value: "software_tools", label: "Software Tools" },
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
  const [sourceVideoLink, setSourceVideoLink] = useState("");
  const [deadline, setDeadline] = useState("");

  // Sync category default
  useEffect(() => {
    const cats = getAvailableCampaignCategories();
    if (cats.length > 0 && !cats.some((c) => c.value === category)) {
      setCategory(cats[0].value);
    }
  }, [businessCategory]);

  // View Threshold: Multiples of 1000 views
  const [viewThreshold, setViewThreshold] = useState<number>(1000);
  const [displayViewThreshold, setDisplayViewThreshold] = useState<string>("1000");

  const handleViewThresholdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDisplayViewThreshold(e.target.value);
  };

  const handleViewThresholdBlur = () => {
    const parsed = parseFloat(displayViewThreshold);
    if (!isNaN(parsed) && parsed > 0) {
      const rounded = Math.max(1000, Math.round(parsed / 1000) * 1000);
      setViewThreshold(rounded);
      setDisplayViewThreshold(String(rounded));
    } else {
      setViewThreshold(1000);
      setDisplayViewThreshold("1000");
    }
  };

  // CPV per 1000 views: Multiples of 100 ₹
  const [cpv, setCpv] = useState<number>(100);
  const [displayCpv, setDisplayCpv] = useState<string>("100");

  const handleCpvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDisplayCpv(e.target.value);
  };

  const handleCpvBlur = () => {
    const parsed = parseFloat(displayCpv);
    if (!isNaN(parsed) && parsed > 0) {
      const rounded = Math.max(100, Math.round(parsed / 100) * 100);
      setCpv(rounded);
      setDisplayCpv(String(rounded));
    } else {
      setCpv(100);
      setDisplayCpv("100");
    }
  };

  // Interactive Clipping Rules & Instructions
  const [rules, setRules] = useState<string[]>([
    "Download raw source video from the provided asset link",
    "Hook viewers within the first 2 seconds to optimize viewer retention",
    "Render vertical format (9:16 aspect ratio, 1080×1920)",
    "Add punchy captions, key sound effects, and maintain original context",
  ]);

  const handleAddRule = () => {
    setRules([...rules, ""]);
  };

  const handleUpdateRule = (index: number, val: string) => {
    const updated = [...rules];
    updated[index] = val;
    setRules(updated);
  };

  const handleRemoveRule = (index: number) => {
    if (rules.length <= 1) return;
    setRules(rules.filter((_, i) => i !== index));
  };

  // Optional Advanced Accordion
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
    if (!sourceVideoLink.trim()) {
      setError("Source video link / cloud drive URL is required for clipping campaigns.");
      return;
    }
    if (!deadline) {
      setError("Please select a deadline date for the campaign.");
      return;
    }
    if (viewThreshold < 1000) {
      setError("View threshold must be at least 1,000 views.");
      return;
    }
    if (cpv < 100) {
      setError("CPV must be at least ₹100 per 1,000 views.");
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

      // Format clipping instructions
      const formattedRequirements = rules
        .map((r, idx) => `${idx + 1}. ${r.trim()}`)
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
        view_threshold: viewThreshold,
        requirements: formattedRequirements || null,
        asset_link: sourceVideoLink.trim(),
        category,
        image_url: imageUrl,
        campaign_type: "clipping",
      });

      setSuccess("Clipping campaign launched successfully!");
      toast({
        title: "Clipping Campaign Launched!",
        description: `"${name}" is now live for clipping editors to submit reels.`,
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
              <HugeiconsIcon icon={ScissorIcon} size={20} strokeWidth={1.8} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
                  Clipping Pool Brief
                </h2>
                <StatusPill tone="brand">
                  <span className="inline-flex items-center gap-1">
                    <HugeiconsIcon icon={Video01Icon} size={12} strokeWidth={1.8} aria-hidden="true" />
                    Clipping &amp; Short-Form
                  </span>
                </StatusPill>
              </div>
              <p className="font-helvetica text-xs text-slate mt-0.5">
                Incentivize video editors to extract high-engagement vertical clips from your source footage.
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
              placeholder="Upload 16:9 campaign cover image for video editors"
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
                placeholder="e.g. Founders Podcast Episode #24 Viral Clips"
                required
                className="min-h-[44px] rounded-xl border-black/15 text-sm font-helvetica focus-visible:border-brand-blue focus-visible:ring-brand-blue/20"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block font-helvetica text-xs font-semibold text-ink">
                  Content Category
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
                Campaign Description / Context
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain footage themes, highlighted speakers, high-energy moments, and hook recommendations..."
                rows={3}
                className="w-full font-helvetica text-sm p-3 rounded-xl border border-black/15 bg-white text-ink placeholder:text-steel focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition-colors duration-150"
              />
            </div>
          </div>

          {/* Section 2: Source Asset & Performance Benchmarks */}
          <div className="space-y-4 pt-4 border-t border-black/[0.08]">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-steel">
              2. Source Video &amp; Payout Benchmarks
            </h3>

            <div className="space-y-1.5">
              <label className="block font-helvetica text-xs font-semibold text-ink">
                Long-form Source Video Link / Cloud Drive URL <span className="text-brand-blue">*</span>
              </label>
              <div className="relative">
                <Input
                  type="url"
                  value={sourceVideoLink}
                  onChange={(e) => setSourceVideoLink(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or Google Drive / Dropbox link"
                  required
                  className="min-h-[44px] rounded-xl border-black/15 pl-9 text-sm font-helvetica focus-visible:border-brand-blue focus-visible:ring-brand-blue/20"
                />
                <HugeiconsIcon icon={Link01Icon} size={16} strokeWidth={1.8} className="text-steel absolute left-3 top-3.5" aria-hidden="true" />
              </div>
              <p className="font-helvetica text-[11px] text-steel">
                Editors download footage from this source link to cut short-form clips.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block font-helvetica text-xs font-semibold text-ink">
                    View Threshold
                  </label>
                  <span className="font-mono text-[11px] font-semibold text-brand-blue">
                    Multiples of 1,000
                  </span>
                </div>
                <div className="relative">
                  <Input
                    type="number"
                    step={1000}
                    min={1000}
                    value={displayViewThreshold}
                    onChange={handleViewThresholdChange}
                    onBlur={handleViewThresholdBlur}
                    placeholder="e.g. 1000"
                    className="min-h-[44px] rounded-xl border-black/15 pl-9 font-mono tabular-nums text-sm focus-visible:border-brand-blue focus-visible:ring-brand-blue/20"
                  />
                  <HugeiconsIcon icon={EyeIcon} size={16} strokeWidth={1.8} className="text-steel absolute left-3 top-3.5" aria-hidden="true" />
                </div>
                <p className="font-helvetica text-[11px] text-steel">
                  Minimum views a clip must hit before payout unlocks (min 1,000).
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block font-helvetica text-xs font-semibold text-ink">
                    CPV per 1,000 Views (₹)
                  </label>
                  <span className="font-mono text-[11px] font-semibold text-brand-blue">
                    Multiples of ₹100
                  </span>
                </div>
                <div className="relative">
                  <Input
                    type="number"
                    step={100}
                    min={100}
                    value={displayCpv}
                    onChange={handleCpvChange}
                    onBlur={handleCpvBlur}
                    placeholder="e.g. 100"
                    className="min-h-[44px] rounded-xl border-black/15 pl-9 font-mono tabular-nums text-sm focus-visible:border-brand-blue focus-visible:ring-brand-blue/20"
                  />
                  <HugeiconsIcon icon={Coins01Icon} size={16} strokeWidth={1.8} className="text-steel absolute left-3 top-3.5" aria-hidden="true" />
                </div>
                <p className="font-helvetica text-[11px] text-steel">
                  Rate paid to editors per 1,000 verified views achieved.
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Custom Clipping Instructions & Rules */}
          <div className="space-y-4 pt-4 border-t border-black/[0.08]">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-steel">
                3. Clipping Instructions &amp; Rules
              </h3>
              <span className="font-mono text-[11px] text-steel tabular-nums">
                {rules.length} rule{rules.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="bg-black/[0.02] p-3.5 sm:p-4 rounded-xl border border-black/[0.08] space-y-2.5">
              {rules.map((rule, index) => (
                <div key={index} className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-steel w-5 shrink-0 text-center tabular-nums">
                    {index + 1}.
                  </span>
                  <input
                    type="text"
                    value={rule}
                    onChange={(e) => handleUpdateRule(index, e.target.value)}
                    placeholder={`Rule #${index + 1}...`}
                    className="flex-1 min-h-[40px] border border-black/15 rounded-lg px-3 py-1.5 font-helvetica text-xs sm:text-sm bg-white text-ink placeholder:text-steel focus:outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 transition-colors duration-150"
                  />
                  {rules.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveRule(index)}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center text-steel hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors duration-150 cursor-pointer shrink-0"
                      title="Remove rule"
                      aria-label={`Remove rule ${index + 1}`}
                    >
                      <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddRule}
                className="mt-2 min-h-[40px] inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:bg-brand-blue/10 px-3 py-1.5 rounded-lg transition-colors duration-150 cursor-pointer"
              >
                <HugeiconsIcon icon={PlusSignIcon} size={15} strokeWidth={2} aria-hidden="true" />
                Add Rule
              </button>
            </div>
          </div>

          {/* Section 4: Schedule & Advanced Rules */}
          <div className="space-y-4 pt-4 border-t border-black/[0.08]">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-widest text-steel">
              4. Schedule &amp; Advanced Rules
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
                Deadline date after which clip submissions will close.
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
                        placeholder="#ClippingCampaign #ViralPodcast #Highlight"
                        className="min-h-[40px] rounded-lg border-black/15 text-xs bg-white focus-visible:border-brand-blue focus-visible:ring-brand-blue/20"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate">
                        Audio / Track Directives
                      </label>
                      <Input
                        type="text"
                        value={audio}
                        onChange={(e) => setAudio(e.target.value)}
                        placeholder="e.g. Original speaker audio or trending background music"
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
              {loading ? "Launching Campaign..." : "Launch Clipping Campaign"}
            </Button>
          </div>
        </div>
      </div>

      {/* Right Sticky Preview & Economics Estimator */}
      <StudioPreviewRail
        mode="clipping"
        name={name}
        description={description}
        category={category}
        platform={platform}
        cpv={cpv}
        imagePreview={imagePreview}
        deadline={deadline}
        viewThreshold={viewThreshold}
        rulesCount={rules.filter((r) => r.trim()).length}
        loading={loading}
      />
    </form>
  );
};

export default ClippingCampaignBuilder;
