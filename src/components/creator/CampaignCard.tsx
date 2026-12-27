import React, { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight02Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  ScissorIcon,
  SparklesIcon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons";

export interface CampaignCardProps {
  id: number;
  name?: string;
  platform?: string;
  budget?: number;
  cpv?: number;
  total_view_count?: number;
  hashtag?: string;
  audio?: string;
  deadline?: string;
  brand_id?: string;
  campaign_category?: string;
  submitted?: boolean;
  hideStatusActions?: boolean;
  image_url?: string;
  funds_distributed?: number;
  campaign_type?: "influencer" | "clipping" | "affiliate" | string;
  follower_range?: string;
  is_deadline_ended?: boolean;
  earned?: number;
  onClick?: () => void;
  ctaLabel?: string;
}

export const CampaignCard: React.FC<CampaignCardProps> = ({
  name = "Campaign",
  platform = "",
  budget = 0,
  cpv = 0,
  total_view_count = 0,
  deadline,
  submitted = false,
  hideStatusActions = false,
  image_url,
  funds_distributed = 0,
  campaign_type = "influencer",
  follower_range,
  is_deadline_ended = false,
  earned,
  onClick,
  ctaLabel,
}) => {
  const [imgError, setImgError] = useState(false);

  const views = Number(total_view_count) || 0;
  const totalBudget = Number(budget) || 0;
  const amountDistributed = Number(funds_distributed) || 0;
  const remainingBudget = Math.max(0, totalBudget - amountDistributed);

  const payoutPercent =
    totalBudget > 0 ? Math.min(Math.round((amountDistributed / totalBudget) * 100), 100) : 0;

  const numericCpv = Number(cpv) || 0;
  const ratePer1K = numericCpv >= 10 ? Math.round(numericCpv) : Math.round(numericCpv * 1000);

  const daysLeft = deadline
    ? Math.max(0, Math.ceil((new Date(deadline).getTime() - Date.now()) / (1000 * 3600 * 24)))
    : null;

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toLocaleString("en-IN");
  };

  const safePlatform = (platform || "").trim();
  const platformTag =
    safePlatform.toLowerCase() === "instagram"
      ? "IG REELS"
      : safePlatform.toLowerCase() === "youtube"
      ? "YT SHORTS"
      : safePlatform
      ? safePlatform.toUpperCase()
      : campaign_type === "affiliate"
      ? "AFFILIATE"
      : "CAMPAIGN";

  const resolvedCta =
    ctaLabel ||
    (is_deadline_ended
      ? "View Results"
      : !hideStatusActions && submitted
      ? "Submit Clip"
      : "View Brief & Join");

  return (
    <article
      onClick={onClick}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && onClick) {
          e.preventDefault();
          onClick();
        }
      }}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={`View deal for ${name}`}
      className={`group w-full h-full rounded-[16px] sm:rounded-[22px] bg-surface-soft p-1 sm:p-1.5 border border-black/[0.08] transition-[border-color,background-color] duration-150 [@media(hover:hover)]:hover:border-cobalt/35 [@media(hover:hover)]:hover:bg-[#eef1f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/40 ${
        onClick ? "cursor-pointer" : ""
      }`}
    >
      <div className="rounded-[12px] sm:rounded-2xl bg-white border border-black/[0.06] overflow-hidden flex flex-col justify-between h-full">
        {/* 16:9 Media Zone (Zero floating badge clutter) */}
        <div className="relative w-full aspect-video bg-surface-soft border-b border-black/[0.06] overflow-hidden shrink-0">
          {image_url && !imgError ? (
            <img
              src={image_url}
              alt={name}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <div className="w-full h-full bg-surface-soft flex flex-col items-center justify-center gap-1.5 px-3 text-center">
              <div className="size-8 sm:size-9 rounded-xl bg-white border border-black/[0.08] flex items-center justify-center text-ink">
                <HugeiconsIcon
                  icon={campaign_type === "clipping" ? ScissorIcon : SparklesIcon}
                  size={16}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </div>
              <span className="font-mono text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.12em] text-steel">
                {name.slice(0, 2).toUpperCase()} · {platformTag}
              </span>
            </div>
          )}
        </div>

        {/* Content Body (Compact 2-up on mobile, spacious on tablet/desktop) */}
        <div className="p-2.5 sm:p-4 lg:p-[18px] flex flex-col flex-1 justify-between gap-2 sm:gap-3.5">
          <div className="space-y-1.5 sm:space-y-3">
            {/* Row 1: Format Identity & Clean Status */}
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                <span className="font-mono text-[9px] sm:text-[10px] font-bold uppercase tracking-wider bg-well border border-black/[0.06] text-charcoal px-1.5 sm:px-2 py-0.5 rounded-md truncate">
                  {platformTag}
                </span>
                <span className="hidden sm:inline font-mono text-[10px] font-medium uppercase tracking-wider text-steel truncate">
                  {campaign_type === "clipping" ? "Clipping" : campaign_type === "affiliate" ? "Affiliate" : "UGC"}
                </span>
              </div>

              {!hideStatusActions && submitted ? (
                <span className="inline-flex items-center gap-1 font-mono text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-500/20 px-1.5 sm:px-2 py-0.5 rounded-full shrink-0">
                  <HugeiconsIcon icon={CheckmarkCircle02Icon} size={10} strokeWidth={2.2} aria-hidden="true" />
                  Joined
                </span>
              ) : is_deadline_ended ? (
                <span className="font-mono text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-steel bg-black/[0.05] px-1.5 sm:px-2 py-0.5 rounded-full shrink-0">
                  Ended
                </span>
              ) : null}
            </div>

            {/* Row 2: Clean 2-Line Helvetica Title */}
            <h3
              className="font-helvetica font-bold text-[12.5px] sm:text-[15px] leading-[1.28] text-ink line-clamp-2 min-h-[2rem] sm:min-h-[2.6rem] [@media(hover:hover)]:group-hover:text-cobalt transition-colors duration-150"
              title={name}
            >
              {name}
            </h3>

            {/* Row 3: Gestalt Proximity Reward & Pool Well */}
            <div className="rounded-lg sm:rounded-xl bg-well border border-black/[0.06] p-2 sm:p-3 space-y-1.5 sm:space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2">
                <div className="min-w-0">
                  <p className="hidden sm:block font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-steel">
                    Payout Rate
                  </p>
                  <p className="font-mono font-bold tabular-nums text-[12.5px] sm:text-[15px] text-emerald-600 leading-tight truncate">
                    ₹{ratePer1K.toLocaleString("en-IN")} <span className="text-[10px] sm:text-[11px] font-medium text-emerald-700/80">/ 1K</span>
                  </p>
                </div>

                <div className="flex items-center justify-between sm:block sm:text-right shrink-0">
                  <p className="hidden sm:block font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-steel">
                    Pool Left
                  </p>
                  <p className="font-mono font-semibold sm:font-bold tabular-nums text-[10.5px] sm:text-[13px] text-slate sm:text-ink leading-tight sm:mt-0.5">
                    ₹{formatNumber(remainingBudget)} <span className="sm:hidden">left</span>
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <div className="h-1 sm:h-1.5 w-full bg-black/[0.07] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${
                      payoutPercent >= 85 ? "bg-amber-500" : "bg-cobalt"
                    }`}
                    style={{ width: `${payoutPercent}%` }}
                  />
                </div>
                <div className="hidden sm:flex items-center justify-between text-[10px] font-mono text-steel tabular-nums">
                  <span>{payoutPercent}% claimed</span>
                  <span>of ₹{formatNumber(totalBudget)}</span>
                </div>
              </div>
            </div>

            {earned !== undefined && (
              <div className="flex items-center justify-between px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-lg sm:rounded-xl bg-emerald-50 border border-emerald-500/20 text-[11px] sm:text-xs">
                <span className="font-helvetica font-medium text-emerald-800 truncate">Earned</span>
                <span className="font-mono font-bold tabular-nums text-emerald-700">
                  ₹{earned.toLocaleString("en-IN")}
                </span>
              </div>
            )}
          </div>

          {/* Row 4 & Row 5: Metadata & Fitts Primary CTA */}
          <div className="space-y-2 sm:space-y-3 pt-0.5 sm:pt-1">
            <div className="hidden sm:flex items-center justify-between gap-2 text-[11.5px] font-helvetica text-slate min-w-0">
              <span className="inline-flex items-center gap-1 truncate">
                <HugeiconsIcon icon={UserMultipleIcon} size={13} strokeWidth={1.8} className="text-steel shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {campaign_type === "influencer" && follower_range ? follower_range : "Open to all"}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 shrink-0 font-mono text-[11px] tabular-nums">
                <HugeiconsIcon icon={Clock01Icon} size={13} strokeWidth={1.8} className="text-steel shrink-0" aria-hidden="true" />
                {is_deadline_ended
                  ? "Closed"
                  : daysLeft !== null
                  ? `${daysLeft}d left`
                  : `${formatNumber(views)} views`}
              </span>
            </div>

            <div
              className={`w-full min-h-[36px] sm:min-h-[44px] px-2.5 sm:px-4 rounded-lg sm:rounded-xl flex items-center justify-between gap-1 text-[11px] sm:text-[12.5px] font-display font-bold tracking-wide transition-colors duration-150 ${
                is_deadline_ended
                  ? "bg-black/[0.05] text-slate"
                  : !hideStatusActions && submitted
                  ? "bg-cobalt text-white [@media(hover:hover)]:group-hover:bg-cobalt-hover"
                  : "bg-obsidian text-white [@media(hover:hover)]:group-hover:bg-cobalt"
              }`}
            >
              <span className="truncate">{resolvedCta}</span>
              <span className="size-5 sm:size-6 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <HugeiconsIcon
                  icon={ArrowRight02Icon}
                  size={12}
                  strokeWidth={2.2}
                  className="icon-action-nudge"
                  aria-hidden="true"
                />
              </span>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};

export default CampaignCard;
