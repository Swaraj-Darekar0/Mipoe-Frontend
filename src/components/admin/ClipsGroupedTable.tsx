import React, { useMemo, useState } from "react";
import {
  CheckCircle,
  Clock,
  ExternalLink,
  Eye,
  Search,
  Trash2,
  XCircle,
} from "lucide-react";
import { Campaign, SubmittedClipData, AcceptedClipData } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  GroupedTable,
  GroupedTableColumn,
  GroupedTableGroup,
} from "@/components/ui/grouped-table";
import { cn } from "@/lib/utils";

type ClipStatusFilter = "all" | "pending" | "accepted";

interface ClipTableRow {
  rowKey: string;
  clipId: number;
  kind: "pending" | "accepted";
  campaignType: string;
  clipUrl: string;
  viewCount?: number | null;
  spreadRatio?: number;
  spreadQualified?: boolean;
  isDeletedByAdmin?: boolean;
  feedback?: string | null;
  submittedAt?: string;
  mediaId?: string | null;
}

interface ClipsGroupedTableProps {
  campaigns: Campaign[];
  onApprove: (clipId: number) => void;
  onReject: (clipId: number, type: "soft" | "hard") => void;
  onDelete: (clipId: number) => void;
  formatUrl: (url: string) => string;
  formatDate: (dateString: string) => string;
}

export const ClipsGroupedTable: React.FC<ClipsGroupedTableProps> = ({
  campaigns,
  onApprove,
  onReject,
  onDelete,
  formatUrl,
  formatDate,
}) => {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ClipStatusFilter>("all");

  const groups: GroupedTableGroup<ClipTableRow>[] = useMemo(() => {
    const query = search.trim().toLowerCase();

    return campaigns
      .filter((camp) => {
        if (!query) return true;
        const nameMatch = camp.name.toLowerCase().includes(query);
        const pendingMatch = camp.submitted_clips?.some((c) =>
          c.clip_url.toLowerCase().includes(query)
        );
        const acceptedMatch = camp.accepted_clips?.some((c) =>
          c.clip_url.toLowerCase().includes(query)
        );
        return nameMatch || pendingMatch || acceptedMatch;
      })
      .map((camp) => {
        const pendingRows: ClipTableRow[] =
          statusFilter === "accepted"
            ? []
            : (camp.submitted_clips || []).map((c: SubmittedClipData) => ({
                rowKey: `pending-${c.id}`,
                clipId: c.id,
                kind: "pending",
                campaignType: camp.campaign_type,
                clipUrl: c.clip_url,
                viewCount: c.view_count,
                spreadRatio: c.spread_ratio,
                spreadQualified: c.spread_qualified,
                isDeletedByAdmin: c.is_deleted_by_admin,
                feedback: c.feedback,
              }));

        const acceptedRows: ClipTableRow[] =
          statusFilter === "pending"
            ? []
            : (camp.accepted_clips || []).map((c: AcceptedClipData) => ({
                rowKey: `accepted-${c.id}`,
                clipId: c.id,
                kind: "accepted",
                campaignType: camp.campaign_type,
                clipUrl: c.clip_url,
                viewCount: c.view_count,
                submittedAt: c.submitted_at,
                mediaId: c.media_id,
              }));

        const rows = [...pendingRows, ...acceptedRows].filter((r) =>
          query && !camp.name.toLowerCase().includes(query)
            ? r.clipUrl.toLowerCase().includes(query)
            : true
        );

        const pendingCount = camp.submitted_clips?.length ?? 0;
        const acceptedCount = camp.accepted_clips?.length ?? 0;
        const qualifyingCount = camp.waiting_below_threshold_count ?? 0;

        return {
          id: camp.id,
          title: (
            <div className="flex items-center gap-2">
              <span className="truncate">{camp.name}</span>
              <Badge variant="outline" className="text-[10px] font-mono uppercase tracking-wider shrink-0">
                {camp.campaign_type === "clipping" ? "Clipping" : "UGC"}
              </Badge>
            </div>
          ),
          badges: (
            <>
              {pendingCount > 0 && (
                <Badge variant="secondary" className="bg-amber-100 text-amber-800 text-[11px] font-semibold">
                  {pendingCount} Pending
                </Badge>
              )}
              {qualifyingCount > 0 && (
                <Badge variant="secondary" className="bg-slate-100 text-slate-600 text-[11px] font-semibold">
                  {qualifyingCount} Qualifying
                </Badge>
              )}
              {acceptedCount > 0 && (
                <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 text-[11px] font-semibold">
                  {acceptedCount} Accepted
                </Badge>
              )}
            </>
          ),
          rows,
          defaultOpen: pendingCount > 0,
          emptyText: "No clips match the current filter in this campaign.",
        };
      });
  }, [campaigns, search, statusFilter]);

  const columns: GroupedTableColumn<ClipTableRow>[] = useMemo(
    () => [
      {
        id: "clip",
        header: "Clip URL",
        minWidth: 220,
        cell: (row) => (
          <div className="space-y-1 max-w-xs sm:max-w-sm">
            <a
              href={row.clipUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-800 font-semibold text-xs sm:text-sm break-all"
            >
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              <span>{formatUrl(row.clipUrl)}</span>
            </a>
            {row.mediaId && (
              <div className="text-[11px] text-slate-400 font-mono">
                ID: {row.mediaId}
              </div>
            )}
            {row.feedback && (
              <div className="text-[11px] text-red-700 bg-red-50 border border-red-100 rounded px-2 py-0.5">
                <strong>Feedback:</strong> {row.feedback}
              </div>
            )}
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        width: 130,
        cell: (row) => {
          if (row.kind === "accepted") {
            return (
              <Badge variant="secondary" className="bg-emerald-100 text-emerald-800 text-[11px]">
                Accepted
              </Badge>
            );
          }
          if (row.isDeletedByAdmin) {
            return <Badge variant="destructive" className="text-[11px]">Rejected</Badge>;
          }
          return (
            <Badge variant="secondary" className="bg-amber-100 text-amber-800 text-[11px]">
              Pending Review
            </Badge>
          );
        },
      },
      {
        id: "metrics",
        header: "Views & Spread",
        width: 180,
        cell: (row) => (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {row.viewCount !== undefined && row.viewCount !== null && (
              <span className="inline-flex items-center gap-1 font-medium text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                <Eye className="w-3 h-3 text-slate-500" />
                {row.viewCount.toLocaleString()}
              </span>
            )}
            {row.campaignType !== "clipping" && row.spreadRatio !== undefined && (
              <span
                className={cn(
                  "inline-flex items-center px-2 py-0.5 rounded border font-medium",
                  row.spreadQualified
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-amber-50 text-amber-800 border-amber-200"
                )}
              >
                R_spread: {(row.spreadRatio * 100).toFixed(2)}%
              </span>
            )}
            {row.submittedAt && (
              <span className="text-[11px] text-slate-400">
                {formatDate(row.submittedAt)}
              </span>
            )}
          </div>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        align: "right",
        width: 280,
        cell: (row) => (
          <div className="flex items-center justify-end gap-1.5 flex-wrap">
            {row.kind === "pending" && !row.isDeletedByAdmin && (
              <>
                <Button
                  size="sm"
                  className="h-7 px-2.5 text-xs bg-green-600 hover:bg-green-700 text-white"
                  onClick={() => onApprove(row.clipId)}
                >
                  <CheckCircle className="w-3.5 h-3.5 mr-1" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs border-amber-300 text-amber-800 hover:bg-amber-50"
                  onClick={() => onReject(row.clipId, "soft")}
                >
                  <Clock className="w-3 h-3 mr-1" />
                  Soft
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs border-red-200 text-red-600 hover:bg-red-50"
                  onClick={() => onReject(row.clipId, "hard")}
                >
                  <XCircle className="w-3 h-3 mr-1" />
                  Hard
                </Button>
              </>
            )}
            <button
              type="button"
              title="Delete Clip"
              onClick={() => onDelete(row.clipId)}
              className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ),
      },
    ],
    [formatUrl, formatDate, onApprove, onReject, onDelete]
  );

  return (
    <GroupedTable
      groups={groups}
      columns={columns}
      getRowKey={(r) => r.rowKey}
      rowClassName={(r) => (r.isDeletedByAdmin ? "opacity-50 grayscale" : "")}
      animated
      resizable
      toolbar={
        <>
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search campaign or clip URL..."
              className="pl-9 h-8 text-xs"
            />
          </div>

          <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
            {(["all", "pending", "accepted"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={cn(
                  "px-3 py-1 rounded-md text-xs font-semibold capitalize transition-colors",
                  statusFilter === tab
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {tab === "all" ? "All" : tab === "pending" ? "Pending Review" : "Accepted"}
              </button>
            ))}
          </div>
        </>
      }
      emptyState={
        <div className="text-center py-12 bg-white border border-slate-200 rounded-xl">
          <Clock className="w-10 h-10 mx-auto mb-2 text-slate-300" />
          <h3 className="text-base font-semibold text-slate-900 mb-1">No matching campaigns</h3>
          <p className="text-slate-500 text-xs">Try clearing your search or status filter.</p>
        </div>
      }
    />
  );
};
