import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight02Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Copy01Icon,
  Megaphone01Icon,
} from "@hugeicons/core-free-icons";
import { CreatorAffiliateCampaign } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export interface AffiliateCampaignCardProps {
  campaign: CreatorAffiliateCampaign & {
    product_name?: string;
    commission_rate?: number;
    total_pool?: number;
  };
  onJoin: (id: number) => Promise<void>;
  joiningId: number | null;
  onCardClick: (id: number) => void;
  image_url?: string;
}

export const AffiliateCampaignCard: React.FC<AffiliateCampaignCardProps> = ({
  campaign,
  onJoin,
  joiningId,
  onCardClick,
  image_url,
}) => {
  const { toast } = useToast();
  const [imgError, setImgError] = useState(false);
  const [copied, setCopied] = useState(false);

  const isJoined = campaign.joined;
  const isSaas = campaign.campaign_type === "saas_subscription";
  const displayName = campaign.name || campaign.product_name || "Affiliate Program";
  const coverImage = image_url || campaign.image_url;

  const daysLeft = campaign.deadline
    ? Math.max(0, Math.ceil((new Date(campaign.deadline).getTime() - Date.now()) / (1000 * 3600 * 24)))
    : null;

  const handleCopyLink = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!campaign.affiliate_code) return;

    const referralUrl = `${window.location.origin}/affiliate/${campaign.affiliate_code}`;
    navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    toast({
      title: "Referral Link Copied",
      description: "Share it in your reels, bio, or storefront to earn commissions.",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const handleJoinClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onJoin(campaign.id);
  };

  const renderCommissionLabel = () => {
    if (isSaas && campaign.commission_schedule) {
      const schedule = campaign.commission_schedule;
      const intervals = Object.keys(schedule);
      if (intervals.length > 0) {
        return intervals
          .map((interval) => {
            const data = schedule[interval];
            const valStr = data.type === "percentage" ? `${data.value}%` : `₹${data.value}`;
            return `${interval.charAt(0).toUpperCase() + interval.slice(1)}: ${valStr}`;
          })
          .join(" · ");
      }
    }
    if (campaign.commission_value !== undefined) {
      return campaign.commission_type === "percentage"
        ? `${campaign.commission_value}% per sale`
        : `₹${campaign.commission_value.toLocaleString("en-IN")} per order`;
    }
    if (campaign.commission_rate !== undefined) {
      return `₹${campaign.commission_rate.toLocaleString("en-IN")} per sale`;
    }
    return "Commission per sale";
  };

  return (
    <article
      onClick={() => onCardClick(campaign.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onCardClick(campaign.id);
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`View affiliate program ${displayName}`}
      className="group w-full max-w-[380px] rounded-[22px] bg-surface-soft p-1.5 border border-black/[0.08] transition-[border-color,background-color] duration-150 [@media(hover:hover)]:hover:border-cobalt/35 [@media(hover:hover)]:hover:bg-[#eef1f8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/40 cursor-pointer"
    >
      <div className="rounded-2xl bg-white border border-black/[0.06] overflow-hidden flex flex-col h-full">
        {/* Clean 16:9 Media Banner */}
        <div className="relative w-full aspect-video bg-surface-soft border-b border-black/[0.06] overflow-hidden shrink-0">
          {coverImage && !imgError ? (
            <img
              src={coverImage}
              alt={displayName}
              loading="lazy"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full bg-surface-soft flex flex-col items-center justify-center gap-1.5 text-steel">
              <div className="size-9 rounded-xl bg-white border border-black/[0.08] flex items-center justify-center text-ink">
                <HugeiconsIcon icon={Megaphone01Icon} size={17} strokeWidth={1.8} aria-hidden="true" />
              </div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
                {isSaas ? "SAAS PARTNER" : "STORE DROP"}
              </span>
            </div>
          )}
        </div>

        {/* Content Core */}
        <div className="p-4 sm:p-[18px] flex flex-col flex-1 justify-between gap-3.5">
          <div className="space-y-3">
            {/* Row 1: Identity & Approval Pill */}
            <div className="flex items-center justify-between gap-2 min-w-0">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider bg-well border border-black/[0.06] text-charcoal px-2 py-0.5 rounded-md truncate">
                {isSaas ? "SAAS AFFILIATE" : "PRODUCT STORE"}
              </span>

              {campaign.application_status === "active" && (
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-500/20 px-2 py-0.5 rounded-full shrink-0">
                  <HugeiconsIcon icon={CheckmarkCircle02Icon} size={11} strokeWidth={2.2} aria-hidden="true" />
                  Approved
                </span>
              )}
              {campaign.application_status === "applied" && (
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-500/20 px-2 py-0.5 rounded-full shrink-0">
                  In Review
                </span>
              )}
              {campaign.application_status === "rejected" && (
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-500/20 px-2 py-0.5 rounded-full shrink-0">
                  Closed
                </span>
              )}
            </div>

            {/* Row 2: Title & Concise Subtitle */}
            <div className="space-y-1">
              <h3
                className="font-helvetica font-bold text-[15px] sm:text-[16px] leading-[1.3] text-ink line-clamp-2 min-h-[2.6rem] [@media(hover:hover)]:group-hover:text-cobalt transition-colors duration-150"
                title={displayName}
              >
                {displayName}
              </h3>
              {campaign.description && (
                <p className="font-helvetica text-[12.5px] text-slate line-clamp-2 leading-relaxed">
                  {campaign.description}
                </p>
              )}
            </div>

            {/* Row 3: Recessed Commission & Timeline Well */}
            <div className="rounded-xl bg-well border border-black/[0.06] p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-steel">
                  Commission
                </p>
                <p
                  className="font-mono font-bold tabular-nums text-[14.5px] text-emerald-600 truncate mt-0.5"
                  title={renderCommissionLabel()}
                >
                  {renderCommissionLabel()}
                </p>
              </div>

              <div className="text-right shrink-0">
                <p className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-steel">
                  Window
                </p>
                <p className="font-mono font-semibold tabular-nums text-[12px] text-ink flex items-center justify-end gap-1 mt-0.5">
                  <HugeiconsIcon icon={Clock01Icon} size={12} strokeWidth={1.8} className="text-steel" aria-hidden="true" />
                  {daysLeft === null ? "Ongoing" : daysLeft > 0 ? `${daysLeft}d left` : "Ended"}
                </p>
              </div>
            </div>
          </div>

          {/* Row 4: Fitts Action Button */}
          <div className="pt-1">
            {isJoined && campaign.affiliate_code ? (
              <Button
                type="button"
                onClick={handleCopyLink}
                className={`w-full font-display font-bold text-[12.5px] min-h-[44px] rounded-xl transition-colors duration-150 ${
                  copied
                    ? "bg-emerald-600 hover:bg-emerald-600 text-white"
                    : "bg-cobalt hover:bg-cobalt-hover text-white"
                }`}
              >
                {copied ? (
                  <>
                    <HugeiconsIcon icon={CheckmarkCircle02Icon} size={16} strokeWidth={2} className="mr-1.5" aria-hidden="true" />
                    Copied Referral Link
                  </>
                ) : (
                  <>
                    <HugeiconsIcon icon={Copy01Icon} size={16} strokeWidth={2} className="mr-1.5" aria-hidden="true" />
                    Copy Referral Link
                  </>
                )}
              </Button>
            ) : campaign.application_status === "applied" ? (
              <Button
                type="button"
                disabled
                variant="outline"
                className="w-full bg-well text-steel font-helvetica font-medium text-xs min-h-[44px] rounded-xl cursor-not-allowed border-black/10"
              >
                <HugeiconsIcon icon={Clock01Icon} size={15} strokeWidth={1.8} className="mr-1.5" aria-hidden="true" />
                Application Under Review
              </Button>
            ) : campaign.application_status === "rejected" ? (
              <Button
                type="button"
                disabled
                className="w-full bg-rose-50 text-rose-700 font-helvetica font-medium text-xs min-h-[44px] rounded-xl cursor-not-allowed border border-rose-200"
              >
                Application Closed
              </Button>
            ) : (
              <Button
                type="button"
                variant="creator"
                disabled={joiningId === campaign.id}
                onClick={handleJoinClick}
                className="w-full font-display font-bold text-[12.5px] min-h-[44px] rounded-xl flex items-center justify-between px-4"
              >
                <span>{joiningId === campaign.id ? "Joining..." : "View & Apply to Earn"}</span>
                <span className="size-6 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                  <HugeiconsIcon
                    icon={ArrowRight02Icon}
                    size={13}
                    strokeWidth={2.2}
                    className="icon-action-nudge"
                    aria-hidden="true"
                  />
                </span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};

export default AffiliateCampaignCard;
