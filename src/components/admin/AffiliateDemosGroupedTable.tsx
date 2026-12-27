import React, { useMemo, useState } from "react";
import {
  CheckCircle,
  Clock,
  ExternalLink,
  Eye,
  Search,
  XCircle,
} from "lucide-react";
import { AdminAffiliateDemoGroup, AffiliateDemoClip } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  GroupedTable,
  GroupedTableColumn,
  GroupedTableGroup,
} from "@/components/ui/grouped-table";
import { cn } from "@/lib/utils";

type DemoFilter = "all" | "ready" | "accepted";

interface DemoTableRow extends AffiliateDemoClip {
  rowKey: string;
  kind: "ready" | "accepted";
  basePayout: number;
}

interface AffiliateDemosGroupedTableProps {
  demoGroups: AdminAffiliateDemoGroup[];
  onReviewDemo: (
    demoId: number,
    status: "accepted" | "rejected",
    rejectionType?: "soft" | "hard"
  ) => void;
  formatUrl: (url: string) => string;
}

export const AffiliateDemosGroupedTable: React.FC<AffiliateDemosGroupedTableProps> = ({
  demoGroups,
  onReviewDemo,
  formatUrl,
}) => {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<DemoFilter>("all");

  const groups: GroupedTableGroup<DemoTableRow>[] = useMemo(() => {
    const query = search.trim().toLowerCase();

    return demoGroups
      .filter((group) => {
        if (!query) return true;
        const nameMatch = group.name.toLowerCase().includes(query);
        const readyMatch = group.submitted_demos.some(
          (d) =>
            d.clip_url.toLowerCase().includes(query) ||
            d.creator_name.toLowerCase().includes(query)
        );
        const acceptedMatch = group.accepted_demos.some(
          (d) =>
            d.clip_url.toLowerCase().includes(query) ||
            d.creator_name.toLowerCase().includes(query)
        );
        return nameMatch || readyMatch || acceptedMatch;
      })
      .map((group) => {
        const readyRows: DemoTableRow[] =
          filter === "accepted"
            ? []
            : group.submitted_demos.map((d) => ({
                ...d,
                rowKey: `ready-${d.id}`,
                kind: "ready",
                basePayout: group.base_payout,
              }));

        const acceptedRows: DemoTableRow[] =
          filter === "ready"
            ? []
            : group.accepted_demos.map((d) => ({
                ...d,
                rowKey: `accepted-${d.id}`,
                kind: "accepted",
                basePayout: group.base_payout,
              }));

        const rows = [...readyRows, ...acceptedRows].filter((r) =>
          query && !group.name.toLowerCase().includes(query)
            ? r.clip_url.toLowerCase().includes(query) ||
              r.creator_name.toLowerCase().includes(query)
            : true
        );

        return {
          id: group.id,
          title: group.name,
          subtitle: `Gate: ${group.min_views_threshold.toLocaleString()} views · Base Pay: ₹${group.base_payout.toLocaleString()} · RTO: ${group.rto_hold_days}d`,
          badges: (
            <>
              {group.waiting_below_threshold_count > 0 && (
                <Badge variant="secondary" className="bg-slate-100 text-slate-600 text-[11px]">
                  {group.waiting_below_threshold_count} Qualifying (&lt;2.5K)
                </Badge>
              )}
              <Badge variant="secondary" className="bg-amber-100 text-amber-800 text-[11px]">
                {group.submitted_demos.length} Ready
              </Badge>
              <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 text-[11px]">
                {group.accepted_demos.length} Accepted
              </Badge>
            </>
          ),
          rows,
          defaultOpen: group.submitted_demos.length > 0,
          emptyText: "No demo submissions match the current filter.",
        };
      });
  }, [demoGroups, search, filter]);

  const columns: GroupedTableColumn<DemoTableRow>[] = useMemo(
    () => [
      {
        id: "demo",
        header: "Demo Reel & Creator",
        minWidth: 220,
        cell: (row) => (
          <div className="space-y-0.5 max-w-xs sm:max-w-sm">
            <a
              href={row.clip_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-indigo-600 hover:underline font-semibold text-xs sm:text-sm break-all"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>{formatUrl(row.clip_url)}</span>
            </a>
            <div className="text-[11px] font-mono text-slate-500">
              Creator: {row.creator_name}
            </div>
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        width: 115,
        cell: (row) =>
          row.kind === "accepted" ? (
            <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 text-[11px]">
              Approved
            </Badge>
          ) : (
            <Badge variant="secondary" className="bg-amber-100 text-amber-800 text-[11px]">
              Ready
            </Badge>
          ),
      },
      {
        id: "metrics",
        header: "Views & Spread",
        width: 185,
        cell: (row) => (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 font-medium text-slate-700">
              <Eye className="w-3 h-3 text-slate-500" />
              {row.view_count.toLocaleString()}
            </span>
            <span
              className={cn(
                "inline-flex items-center px-2 py-0.5 rounded border font-medium",
                row.spread_qualified
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              )}
            >
              R_spread: {(row.spread_ratio * 100).toFixed(2)}%
            </span>
          </div>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        align: "right",
        width: 290,
        cell: (row) =>
          row.kind === "ready" ? (
            <div className="flex items-center justify-end gap-1.5 flex-wrap">
              <Button
                size="sm"
                className="h-7 px-2.5 text-xs bg-green-600 hover:bg-green-700 text-white"
                onClick={() => onReviewDemo(row.id, "accepted")}
              >
                <CheckCircle className="w-3.5 h-3.5 mr-1" />
                Approve (₹{row.basePayout.toLocaleString()})
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 px-2 text-xs border-amber-300 text-amber-800 hover:bg-amber-50"
                onClick={() => onReviewDemo(row.id, "rejected", "soft")}
              >
                <Clock className="w-3 h-3 mr-1" />
                Soft
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="h-7 px-2 text-xs border-red-200 text-red-600 hover:bg-red-50"
                onClick={() => onReviewDemo(row.id, "rejected", "hard")}
              >
                <XCircle className="w-3 h-3 mr-1" />
                Hard
              </Button>
            </div>
          ) : (
            <span className="text-xs text-emerald-700 font-medium">
              ₹{row.basePayout.toLocaleString()} Released
            </span>
          ),
      },
    ],
    [formatUrl, onReviewDemo]
  );

  return (
    <GroupedTable
      groups={groups}
      columns={columns}
      getRowKey={(r) => r.rowKey}
      animated
      resizable
      toolbar={
        <>
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search campaign, creator, or URL..."
              className="pl-9 h-8 text-xs"
            />
          </div>

          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
            {(["all", "ready", "accepted"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={cn(
                  "px-3 py-1 rounded-md text-xs font-semibold capitalize transition-colors",
                  filter === tab
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {tab === "all" ? "All" : tab === "ready" ? "Ready" : "Accepted"}
              </button>
            ))}
          </div>
        </>
      }
      emptyState={
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No affiliate campaigns with demo submissions yet.
        </div>
      }
    />
  );
};
