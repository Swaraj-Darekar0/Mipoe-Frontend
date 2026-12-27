import React, { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Video,
  Building,
  ShieldCheck,
  Sparkles,
  Tag,
  PanelLeftClose,
  PanelLeftOpen,
  Home,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export type AdminSection =
  | "clips"
  | "affiliate_demos"
  | "brands"
  | "campaigns"
  | "affiliate_campaigns";

export interface AdminNavCounts {
  clips: number;
  affiliate_demos: number;
  brands: number;
  campaigns: number;
  affiliate_campaigns: number;
}

interface NavItemConfig {
  id: AdminSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount: number;
  pulse?: boolean;
}

interface AdminSidebarProps {
  activeSection: AdminSection;
  onSelectSection: (section: AdminSection) => void;
  counts: AdminNavCounts;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
  onBackHome: () => void;
  width?: number;
  minWidth?: number;
  maxWidth?: number;
  onWidthChange?: (width: number) => void;
  resizable?: boolean;
}

const COLLAPSED_WIDTH = 68;

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeSection,
  onSelectSection,
  counts,
  open,
  onOpenChange,
  mobileOpen,
  onMobileOpenChange,
  onBackHome,
  width = 256,
  minWidth = 210,
  maxWidth = 320,
  onWidthChange,
  resizable = true,
}) => {
  const [isResizing, setIsResizing] = useState(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(width);

  const moderationItems: NavItemConfig[] = [
    {
      id: "clips",
      label: "Clips Moderation",
      icon: Video,
      badgeCount: counts.clips,
    },
    {
      id: "affiliate_demos",
      label: "Affiliate Demos",
      icon: Sparkles,
      badgeCount: counts.affiliate_demos,
      pulse: counts.affiliate_demos > 0,
    },
  ];

  const complianceItems: NavItemConfig[] = [
    {
      id: "brands",
      label: "Brand Onboarding",
      icon: Building,
      badgeCount: counts.brands,
    },
    {
      id: "campaigns",
      label: "Campaigns Approval",
      icon: ShieldCheck,
      badgeCount: counts.campaigns,
    },
    {
      id: "affiliate_campaigns",
      label: "Affiliate Campaigns",
      icon: Tag,
      badgeCount: counts.affiliate_campaigns,
      pulse: counts.affiliate_campaigns > 0,
    },
  ];

  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      if (!resizable || !open || !onWidthChange) return;
      e.preventDefault();
      setIsResizing(true);
      startXRef.current = e.clientX;
      startWidthRef.current = width;

      const onMouseMove = (moveEvent: MouseEvent) => {
        const delta = moveEvent.clientX - startXRef.current;
        const next = Math.min(maxWidth, Math.max(minWidth, startWidthRef.current + delta));
        onWidthChange(next);
      };

      const onMouseUp = () => {
        setIsResizing(false);
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("mouseup", onMouseUp);
      };

      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    },
    [resizable, open, onWidthChange, width, minWidth, maxWidth]
  );

  const renderNavGroup = (title: string, items: NavItemConfig[], isMobileDrawer = false) => {
    const isExpanded = isMobileDrawer || open;

    return (
      <div className="space-y-1">
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.15 }}
              className="px-3 pt-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500 overflow-hidden"
            >
              {title}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;

            const buttonContent = (
              <button
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  if (isMobileDrawer) onMobileOpenChange(false);
                }}
                className={cn(
                  "group relative w-full flex items-center gap-3 rounded-lg text-sm font-semibold transition-colors",
                  isExpanded ? "px-3 py-2.5" : "px-0 py-2.5 justify-center",
                  isActive
                    ? "bg-indigo-600/20 text-white"
                    : "text-slate-400 hover:bg-slate-800/80 hover:text-slate-100"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId={isMobileDrawer ? "admin-mobile-active-line" : "admin-desktop-active-line"}
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-indigo-400"
                  />
                )}

                <span className="relative flex items-center justify-center shrink-0">
                  <Icon
                    className={cn(
                      "w-4 h-4 transition-colors",
                      isActive ? "text-indigo-300" : "text-slate-400 group-hover:text-slate-200"
                    )}
                  />
                  {!isExpanded && item.badgeCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-slate-900" />
                  )}
                </span>

                {isExpanded && (
                  <span className="truncate flex-1 text-left">{item.label}</span>
                )}

                {isExpanded && item.badgeCount > 0 && (
                  <span
                    className={cn(
                      "ml-auto bg-amber-500 text-white text-[11px] px-1.5 py-0.5 rounded-full font-bold leading-none",
                      item.pulse && "animate-pulse"
                    )}
                  >
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );

            if (!isExpanded) {
              return (
                <Tooltip key={item.id} delayDuration={120}>
                  <TooltipTrigger asChild>{buttonContent}</TooltipTrigger>
                  <TooltipContent side="right" className="bg-slate-900 text-white border-slate-700 text-xs">
                    <div className="flex items-center gap-2">
                      <span>{item.label}</span>
                      {item.badgeCount > 0 && (
                        <span className="bg-amber-500 text-white px-1.5 py-0.5 rounded-full text-[10px] font-bold">
                          {item.badgeCount}
                        </span>
                      )}
                    </div>
                  </TooltipContent>
                </Tooltip>
              );
            }

            return <React.Fragment key={item.id}>{buttonContent}</React.Fragment>;
          })}
        </div>
      </div>
    );
  };

  const renderSidebarBody = (isMobileDrawer = false) => {
    const isExpanded = isMobileDrawer || open;

    return (
      <div className="flex flex-col h-full bg-slate-900 text-slate-100 select-none">
        {/* Header */}
        <div
          className={cn(
            "h-14 border-b border-slate-800 flex items-center shrink-0",
            isExpanded ? "px-4 justify-between" : "px-2 justify-center"
          )}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <img src="/play-symbol.svg" alt="WeScroll" className="h-5 w-5 invert shrink-0" />
            {isExpanded && (
              <div className="flex items-center gap-2 truncate">
                <span className="text-base font-extrabold tracking-tight text-white truncate">
                  WeScroll
                </span>
                <Badge className="bg-indigo-600 hover:bg-indigo-600 text-white text-[10px] px-1.5 py-0">
                  Admin
                </Badge>
              </div>
            )}
          </div>

          {!isMobileDrawer && isExpanded && (
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              title="Collapse sidebar"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto p-2.5 space-y-4">
          {renderNavGroup("Moderation", moderationItems, isMobileDrawer)}
          <div className="border-t border-slate-800/80 my-2" />
          {renderNavGroup("Compliance & Approvals", complianceItems, isMobileDrawer)}
        </nav>

        {/* Footer */}
        <div className="p-2.5 border-t border-slate-800 space-y-1.5 shrink-0">
          {!isMobileDrawer && !isExpanded && (
            <Tooltip delayDuration={120}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => onOpenChange(true)}
                  className="w-full flex items-center justify-center py-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="bg-slate-900 text-white border-slate-700 text-xs">
                Expand Sidebar
              </TooltipContent>
            </Tooltip>
          )}

          <button
            type="button"
            onClick={() => {
              onBackHome();
              if (isMobileDrawer) onMobileOpenChange(false);
            }}
            className={cn(
              "w-full flex items-center gap-2.5 rounded-lg py-2 text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors",
              isExpanded ? "px-3" : "justify-center px-0"
            )}
          >
            <Home className="w-4 h-4 shrink-0" />
            {isExpanded && <span>Back to Home</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <TooltipProvider>
      {/* Desktop & Tablet Collapsible Motion Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: open ? width : COLLAPSED_WIDTH }}
        transition={
          isResizing
            ? { duration: 0 }
            : { type: "spring", stiffness: 360, damping: 34 }
        }
        className="hidden md:flex relative shrink-0 border-r border-slate-800 bg-slate-900 flex-col h-screen sticky top-0 z-20"
      >
        {renderSidebarBody(false)}

        {resizable && open && (
          <div
            onMouseDown={handleResizeStart}
            title="Drag to resize sidebar"
            className={cn(
              "absolute top-0 right-0 w-1.5 h-full cursor-col-resize transition-colors hover:bg-indigo-500/60",
              isResizing && "bg-indigo-500"
            )}
          />
        )}
      </motion.aside>

      {/* Mobile Off-Canvas Sheet Drawer */}
      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          className="p-0 w-72 bg-slate-900 border-r border-slate-800 text-slate-100 md:hidden"
        >
          <SheetTitle className="sr-only">Admin Navigation</SheetTitle>
          {renderSidebarBody(true)}
        </SheetContent>
      </Sheet>
    </TooltipProvider>
  );
};
