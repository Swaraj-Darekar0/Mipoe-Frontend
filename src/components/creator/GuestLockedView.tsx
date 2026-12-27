import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon, Shield01Icon, Wallet01Icon } from "@hugeicons/core-free-icons";
import { LockIcon } from "@/components/ui/morphing-icons";
import { useNavigate } from "react-router-dom";

interface GuestLockedViewProps {
  title?: string;
  subtitle?: string;
  description?: string;
  bulletPoints?: string[];
  returnUrl?: string;
  icon?: React.ReactNode;
}

export const GuestLockedView: React.FC<GuestLockedViewProps> = ({
  title = "Unlock Your Creator Studio",
  description = "Sign in once with Google to submit clips, track verified views, and withdraw earnings directly to UPI.",
  returnUrl = "/creator/wallet",
  icon = <HugeiconsIcon icon={Wallet01Icon} size={26} strokeWidth={1.8} className="text-ink" aria-hidden="true" />,
}) => {
  const navigate = useNavigate();
  const [isCtaHovered, setIsCtaHovered] = useState(false);

  const handleSignIn = () => {
    navigate(`/login?role=creator&redirect=${encodeURIComponent(returnUrl)}`);
  };

  return (
    <div className="relative w-full max-w-lg mx-auto my-6 sm:my-12 px-2 sm:px-4">
      <div className="rounded-[22px] bg-surface-soft p-1.5 border border-black/[0.08]">
        <div className="rounded-2xl bg-white text-ink border border-black/[0.06] p-6 sm:p-8 text-center">
          <div className="relative mx-auto size-14 rounded-2xl bg-creator-pink/25 border border-creator-pink/40 flex items-center justify-center mb-5">
            <div className="absolute -top-1.5 -right-1.5 size-5 rounded-full bg-obsidian text-white border-2 border-white flex items-center justify-center">
              <LockIcon unlocked={isCtaHovered} size={11} strokeWidth={2.2} />
            </div>
            {icon}
          </div>

          <div className="space-y-2 mb-6 min-w-0">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink leading-[1.18]">
              {title}
            </h2>
            <p className="font-helvetica text-sm text-slate max-w-md mx-auto leading-relaxed">
              {description}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <Button
              onClick={handleSignIn}
              onMouseEnter={() => setIsCtaHovered(true)}
              onMouseLeave={() => setIsCtaHovered(false)}
              variant="creator"
              className="group w-full sm:w-auto font-display text-[13px] font-bold px-6 min-h-[44px] rounded-xl flex items-center justify-center gap-2"
            >
              <span>Continue with Google</span>
              <HugeiconsIcon
                icon={ArrowRight02Icon}
                size={16}
                strokeWidth={2.2}
                className="icon-action-nudge"
                aria-hidden="true"
              />
            </Button>

            <Button
              variant="outline"
              onClick={() => navigate("/creator/campaigns")}
              className="w-full sm:w-auto font-helvetica text-[13px] font-medium px-5 min-h-[44px] rounded-xl"
            >
              Browse Open Campaigns
            </Button>
          </div>

          <div className="mt-6 pt-4 border-t border-black/[0.06] flex items-center justify-center gap-2 font-mono text-[11px] text-steel">
            <HugeiconsIcon icon={Shield01Icon} size={14} strokeWidth={2} className="text-emerald-600 shrink-0" aria-hidden="true" />
            <span>Free instant creator setup · Direct INR UPI payouts</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GuestLockedView;
