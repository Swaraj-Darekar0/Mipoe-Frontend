import React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  InstagramIcon,
  ScissorIcon,
  Shield01Icon,
  SparklesIcon,
  YoutubeIcon,
} from "@hugeicons/core-free-icons";
import { MetricCell, StatusPill } from "@/components/ui/PortalPrimitives";

interface StudioPreviewRailProps {
  mode: "influencer" | "clipping";
  name: string;
  description: string;
  category: string;
  platform: string;
  cpv: number;
  imagePreview: string | null;
  deadline: string;
  followerRange?: string;
  viewThreshold?: number;
  rulesCount: number;
  loading: boolean;
}

export const StudioPreviewRail: React.FC<StudioPreviewRailProps> = ({
  mode,
  name,
  description,
  category,
  platform,
  cpv,
  imagePreview,
  deadline,
  followerRange,
  viewThreshold,
  rulesCount,
  loading,
}) => {
  const isClipping = mode === "clipping";
  const cost100k = (100000 / 1000) * (cpv || 100);
  const cost500k = (500000 / 1000) * (cpv || 100);
  const formattedDeadline = deadline
    ? new Date(deadline).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Open deadline";

  return (
    <div className="lg:col-span-5 lg:sticky lg:top-5 space-y-4">
      {/* Double-Bezel Live Creator Card Preview */}
      <div className="bg-[#f4f4f6] border border-black/[0.06] rounded-[20px] p-1.5">
        <div className="bg-white border border-black/[0.08] rounded-2xl p-4 sm:p-5 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/[0.06]">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
                LIVE MARKETPLACE PREVIEW
              </p>
              <p className="font-helvetica text-xs text-slate mt-0.5">
                How creators see this campaign in their feed
              </p>
            </div>
            <StatusPill tone="brand">
              <span className="inline-flex items-center gap-1">
                <HugeiconsIcon
                  icon={isClipping ? ScissorIcon : SparklesIcon}
                  size={12}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                {isClipping ? "Clipping" : "UGC"}
              </span>
            </StatusPill>
          </div>

          {/* Simulated Creator Card */}
          <div className="rounded-xl border border-black/10 overflow-hidden bg-white">
            <div className="aspect-video w-full bg-[#fafafb] border-b border-black/[0.06] relative overflow-hidden flex items-center justify-center">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Campaign cover preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-center p-4 text-steel">
                  <HugeiconsIcon
                    icon={isClipping ? ScissorIcon : SparklesIcon}
                    size={26}
                    strokeWidth={1.5}
                    className="mb-1.5 text-brand-blue/60"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[10px] uppercase tracking-wider">
                    16:9 Cover Preview
                  </span>
                </div>
              )}

              <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 bg-white/95 backdrop-blur-sm border border-black/10 rounded-full px-2.5 py-1">
                <HugeiconsIcon
                  icon={platform.toLowerCase() === "youtube" ? YoutubeIcon : InstagramIcon}
                  size={13}
                  strokeWidth={1.8}
                  className={platform.toLowerCase() === "youtube" ? "text-rose-600" : "text-ink"}
                  aria-hidden="true"
                />
                <span className="font-mono text-[10px] font-bold uppercase text-ink">
                  {platform}
                </span>
              </div>

              <div className="absolute bottom-2.5 right-2.5 bg-ink text-white rounded-full px-3 py-1 font-mono text-[11px] font-bold tabular-nums">
                ₹{(cpv || 100).toLocaleString("en-IN")} / 1K views
              </div>
            </div>

            <div className="p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-display font-bold text-sm text-ink leading-snug line-clamp-2">
                  {name.trim() || (isClipping ? "Untitled Clipping Pool" : "Untitled UGC Campaign")}
                </h4>
              </div>
              <p className="font-helvetica text-xs text-slate line-clamp-2 leading-relaxed">
                {description.trim() ||
                  "Clear guidelines, verified analytics, and automatic CPV payouts once your reel hits the benchmark."}
              </p>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-black/[0.06] text-[11px]">
                <div className="min-w-0">
                  <span className="font-mono text-[9px] uppercase text-steel block">Category</span>
                  <span className="font-helvetica font-semibold text-ink capitalize truncate block">
                    {category.replace("_", " ")}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="font-mono text-[9px] uppercase text-steel block">
                    {isClipping ? "Min Threshold" : "Follower Tier"}
                  </span>
                  <span className="font-mono font-bold text-ink truncate block tabular-nums">
                    {isClipping
                      ? `${(viewThreshold || 1000).toLocaleString("en-IN")} views`
                      : followerRange || "0 - 1,000"}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="font-mono text-[9px] uppercase text-steel block">Deadline</span>
                  <span className="font-mono font-semibold text-slate truncate block tabular-nums">
                    {formattedDeadline}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Payout Reach Estimator */}
          <div className="space-y-2.5 pt-1">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
              ESTIMATED PAYOUT ECONOMICS
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <MetricCell
                label="@ 100K Verified Views"
                value={`₹${cost100k.toLocaleString("en-IN")}`}
                sublabel={`${rulesCount} brief rules set`}
                valueClassName="text-brand-blue text-base sm:text-lg"
              />
              <MetricCell
                label="@ 500K Verified Views"
                value={`₹${cost500k.toLocaleString("en-IN")}`}
                sublabel="Performance capped"
                valueClassName="text-ink text-base sm:text-lg"
              />
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-black/[0.03] border border-black/[0.06] p-3 text-[11px] font-helvetica text-slate leading-relaxed">
            <HugeiconsIcon
              icon={Shield01Icon}
              size={15}
              strokeWidth={1.8}
              className="text-brand-blue shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              Zero upfront lock required to publish for review. Allocate escrow funds right after approval.
            </span>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="hidden lg:flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold text-sm transition-colors duration-150 disabled:opacity-50 cursor-pointer"
          >
            {loading
              ? "Launching Campaign..."
              : isClipping
              ? "Launch Clipping Campaign"
              : "Launch UGC Campaign"}
          </button>
        </div>
      </div>
    </div>
  );
};
