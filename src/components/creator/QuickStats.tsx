import React from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { StatusPill } from "@/components/ui/PortalPrimitives";
import { Loader2, IndianRupee, Layers, ArrowRight } from "lucide-react";

interface QuickStatsProps {
  currentEarnings: number;
  activeSubmissions: number;
  loading: boolean;
}

const QuickStats: React.FC<QuickStatsProps> = ({
  currentEarnings,
  activeSubmissions,
  loading,
}) => {
  if (loading) {
    return (
      <Card className="flex items-center justify-center gap-2.5 p-6 min-h-[210px] rounded-2xl bg-white text-ink border border-black/[0.08]">
        <Loader2 className="h-5 w-5 animate-spin text-cobalt shrink-0" />
        <span className="font-mono text-xs uppercase tracking-wider text-slate">
          Syncing balance...
        </span>
      </Card>
    );
  }

  return (
    <div className="rounded-[22px] bg-surface-soft p-1.5 border border-black/[0.08] h-full">
      <Card className="rounded-2xl bg-white text-ink border border-black/[0.06] p-4 sm:p-5 flex flex-col justify-between gap-4 h-full">
        <div className="flex items-start justify-between gap-3 flex-wrap min-w-0">
          <div className="min-w-0 space-y-0.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
              EARNINGS SUMMARY
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
              Quick Stats
            </h2>
          </div>
          <StatusPill tone="success" showDot>
            UPI Ready
          </StatusPill>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          {/* Withdrawable Balance Well */}
          <div className="rounded-xl bg-well border border-black/[0.06] p-3.5 min-w-0 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <p className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate truncate">
                Withdrawable
              </p>
              <div className="size-7 rounded-lg bg-emerald-50 border border-emerald-500/20 flex items-center justify-center text-emerald-600 shrink-0">
                <IndianRupee size={14} />
              </div>
            </div>
            <p className="font-mono font-bold tabular-nums text-emerald-600 text-xl sm:text-3xl tracking-tight leading-tight truncate">
              ₹{currentEarnings.toLocaleString("en-IN")}
            </p>
            <Link
              to="/creator/wallet"
              className="group inline-flex items-center gap-1 font-helvetica text-xs font-semibold text-cobalt hover:underline truncate"
            >
              <span>Withdraw to UPI</span>
              <ArrowRight className="w-3.5 h-3.5 icon-action-nudge shrink-0" aria-hidden="true" />
            </Link>
          </div>

          {/* Active Submissions Well */}
          <div className="rounded-xl bg-well border border-black/[0.06] p-3.5 min-w-0 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-1.5 min-w-0">
              <p className="font-mono text-[9.5px] font-bold uppercase tracking-wider text-slate truncate">
                Submitted Reels
              </p>
              <div className="size-7 rounded-lg bg-white border border-black/10 flex items-center justify-center text-ink shrink-0">
                <Layers size={14} />
              </div>
            </div>
            <p className="font-mono font-bold tabular-nums text-ink text-xl sm:text-3xl tracking-tight leading-tight truncate">
              {activeSubmissions}
            </p>
            <Link
              to="/creator/submissions"
              className="group inline-flex items-center gap-1 font-helvetica text-xs font-semibold text-cobalt hover:underline truncate"
            >
              <span>Track clips</span>
              <ArrowRight className="w-3.5 h-3.5 icon-action-nudge shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default QuickStats;
