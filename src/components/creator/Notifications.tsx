import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  Cancel01Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  Notification02Icon,
} from "@hugeicons/core-free-icons";
import { MessageIcon } from "@/components/ui/morphing-icons";
import { Notification as ApiNotification } from "@/lib/api";

export interface DisplayNotification extends ApiNotification {
  displayMessage: string;
  icon: React.ReactNode;
  colorClass: string;
}

interface NotificationsProps {
  processedNotifications: DisplayNotification[];
  loading: boolean;
  error: string | null;
  onDismiss?: (notificationId: string) => void;
}

const Notifications: React.FC<NotificationsProps> = ({
  processedNotifications,
  loading,
  error,
  onDismiss,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const getIcon = (notif: DisplayNotification) => {
    if (notif.clip_thumbnail) {
      return (
        <img
          src={notif.clip_thumbnail}
          alt="Clip thumbnail"
          className="w-full h-full object-cover rounded-full"
        />
      );
    }
    switch (notif.type) {
      case "clip_approved":
        return (
          <HugeiconsIcon
            icon={CheckmarkCircle02Icon}
            size={16}
            strokeWidth={2}
            className="text-emerald-700"
            aria-hidden="true"
          />
        );
      case "clip_rejected":
        return (
          <HugeiconsIcon
            icon={CancelCircleIcon}
            size={16}
            strokeWidth={2}
            className="text-rose-700"
            aria-hidden="true"
          />
        );
      case "earning_payout":
        return (
          <HugeiconsIcon
            icon={CheckmarkCircle02Icon}
            size={16}
            strokeWidth={2}
            className="text-emerald-700"
            aria-hidden="true"
          />
        );
      case "withdrawal_initiated":
        return (
          <MessageIcon
            typing={drawerOpen}
            size={16}
            strokeWidth={2}
            className="text-cobalt"
          />
        );
      default:
        return (
          <HugeiconsIcon
            icon={Notification02Icon}
            size={16}
            strokeWidth={2}
            className="text-slate"
            aria-hidden="true"
          />
        );
    }
  };

  const getIconBgClass = (notif: DisplayNotification) => {
    if (notif.clip_thumbnail) {
      return "bg-white border border-black/10";
    }
    switch (notif.type) {
      case "clip_approved":
      case "earning_payout":
        return "bg-emerald-50 border border-emerald-500/25";
      case "clip_rejected":
        return "bg-rose-50 border border-rose-500/25";
      case "withdrawal_initiated":
        return "bg-cobalt/[0.08] border border-cobalt/20";
      default:
        return "bg-black/[0.04] border border-black/10";
    }
  };

  const renderNotifRow = (notif: DisplayNotification) => (
    <div
      key={notif.id}
      className="flex items-start gap-2.5 relative p-2.5 rounded-xl bg-black/[0.03] border border-black/[0.06] hover:border-black/15 transition-colors duration-150 min-w-0"
    >
      <div
        className={`w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center overflow-hidden ${getIconBgClass(
          notif
        )}`}
      >
        {getIcon(notif)}
      </div>
      <div className="flex-1 min-w-0 pr-9">
        <p
          className="text-charcoal text-xs leading-relaxed font-medium break-words [overflow-wrap:anywhere]"
          dangerouslySetInnerHTML={{ __html: notif.displayMessage }}
        />
        <p className="font-mono text-[10px] tabular-nums text-steel mt-1 truncate">
          {new Date(notif.timestamp).toLocaleString()}
        </p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDismiss(notif.id);
          }}
          className="absolute top-1 right-1 min-h-[36px] min-w-[36px] flex items-center justify-center text-steel hover:text-ink hover:bg-black/[0.06] transition-colors duration-150 rounded-lg bg-transparent border-0 cursor-pointer"
          title="Dismiss notification"
          aria-label="Dismiss notification"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
    </div>
  );

  if (loading) {
    return (
      <Card className="rounded-2xl bg-white text-ink border border-black/10 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] p-4 sm:p-5 flex flex-col h-full">
        <CardHeader className="p-0 mb-4 space-y-0.5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
            ACTIVITY LOG
          </p>
          <CardTitle className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
            Notification Center
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 flex-1 flex items-center justify-center py-6">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-cobalt shrink-0" />
            <span className="font-mono text-xs text-slate">Loading activities...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="rounded-2xl bg-white text-ink border border-black/10 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] p-4 sm:p-5 flex flex-col h-full">
        <CardHeader className="p-0 mb-4 space-y-0.5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
            02 // ACTIVITY LOG
          </p>
          <CardTitle className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
            Notification Center
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="rounded-lg bg-rose-50 border border-rose-500/25 text-xs text-rose-700 text-center py-4 px-3 break-words">
            {error}
          </div>
        </CardContent>
      </Card>
    );
  }

  const previewItems = processedNotifications.slice(0, 3);
  const overflowItems = processedNotifications.slice(3);

  return (
    <Card className="rounded-2xl bg-white text-ink border border-black/10 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] p-4 sm:p-5 flex flex-col h-full min-w-0">
      <CardHeader className="p-0 mb-3.5 flex-row items-start justify-between gap-2 space-y-0 min-w-0">
        <div className="min-w-0 space-y-0.5">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
            ACTIVITY LOG
          </p>
          <CardTitle className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink truncate">
            Notification Center
          </CardTitle>
        </div>
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-steel shrink-0 pt-0.5 tabular-nums">
          <HugeiconsIcon
            icon={Notification02Icon}
            size={13}
            strokeWidth={2}
            className="text-cobalt"
            aria-hidden="true"
          />
          {processedNotifications.length}
        </span>
      </CardHeader>

      <CardContent className="p-0 flex-1 flex flex-col justify-between min-w-0">
        {processedNotifications.length > 0 ? (
          <div className="flex flex-col flex-1 min-w-0">
            <div className="flex flex-col gap-2.5 min-w-0">
              {previewItems.map(renderNotifRow)}
            </div>

            {overflowItems.length > 0 && (
              <>
                <div
                  className="inline-drawer-grid"
                  data-open={drawerOpen ? "true" : "false"}
                  aria-hidden={!drawerOpen}
                >
                  <div className="inline-drawer-inner">
                    <div className="flex flex-col gap-2.5 pt-2.5 max-h-64 overflow-y-auto overscroll-contain pr-0.5">
                      {overflowItems.map(renderNotifRow)}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  aria-expanded={drawerOpen}
                  onClick={() => setDrawerOpen((prev) => !prev)}
                  className="group mt-2.5 min-h-[44px] w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/[0.025] hover:bg-black/[0.05] border border-black/[0.07] font-mono text-[11px] font-bold uppercase tracking-wider text-ink transition-colors duration-150 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <HugeiconsIcon
                      icon={Notification02Icon}
                      size={14}
                      strokeWidth={2}
                      className="text-cobalt shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {drawerOpen
                        ? "Hide Extra Activities"
                        : `View All Activities (+${overflowItems.length})`}
                    </span>
                  </span>
                  <HugeiconsIcon
                    icon={ArrowDown01Icon}
                    size={15}
                    strokeWidth={2.2}
                    className={`text-slate shrink-0 transition-transform duration-300 [transition-timing-function:var(--ease-in-out)] ${
                      drawerOpen ? "rotate-180 text-cobalt" : "rotate-0"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="rounded-lg bg-black/[0.02] border border-dashed border-black/10 font-mono text-xs text-steel text-center py-8 px-3">
            No recent activities.
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default Notifications;
