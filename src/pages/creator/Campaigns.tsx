import React, { useEffect, useMemo, useState } from "react";
import CreatorLayout from "@/layouts/CreatorLayout";
import CampaignCard from "@/components/creator/CampaignCard";
import { fetchAllCampaigns, Campaign, getUserId, checkAuthStatus } from "@/lib/api";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { PortalPageHeader } from "@/components/ui/PortalPrimitives";
import { LayoutIcon } from "@/components/ui/morphing-icons";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import MarketplaceExplorer from "./MarketplaceExplorer";

type SortOption = "highest_rate" | "most_remaining" | "ending_soon" | "newest";

const CampaignsPage = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => Boolean(getUserId()));
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "rows">("grid");
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  const campaignType = searchParams.get("type");
  const queryText = searchParams.get("q") || "";
  const sortBy = (searchParams.get("sort") as SortOption) || "highest_rate";

  const updateParam = (key: string, value: string, defaultVal: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === defaultVal) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  useEffect(() => {
    let isMounted = true;
    const verifyAuth = async () => {
      const currentId = getUserId();
      if (currentId) {
        if (isMounted) setIsAuthenticated(true);
        return;
      }
      try {
        const res = await checkAuthStatus();
        if (isMounted) {
          setIsAuthenticated(Boolean(res.authenticated && res.user_id));
        }
      } catch {
        if (isMounted) setIsAuthenticated(false);
      }
    };
    verifyAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    const getCampaigns = async () => {
      try {
        setLoading(true);
        const allCampaigns = await fetchAllCampaigns();
        setCampaigns(allCampaigns);
      } catch (err: any) {
        setError(err.message || "Failed to load campaigns.");
        toast({
          title: "Error",
          description: err.message || "Failed to load campaigns.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };
    getCampaigns();
  }, [isAuthenticated, toast]);

  const handleCardClick = (id: number) => {
    navigate(`/creator/dashboard/${id}`);
  };

  const todayStart = new Date(new Date().setHours(0, 0, 0, 0));

  const filteredCampaigns = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const list = campaigns.filter((campaign) => {
      const isOpen = !campaign.deadline || new Date(campaign.deadline) >= todayStart;
      const matchesType = !campaignType || campaign.campaign_type === campaignType;
      const matchesQuery =
        !q ||
        campaign.name.toLowerCase().includes(q) ||
        campaign.platform.toLowerCase().includes(q);
      return isOpen && matchesType && matchesQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "highest_rate") {
        const rateA = a.cpv >= 10 ? a.cpv : a.cpv * 1000;
        const rateB = b.cpv >= 10 ? b.cpv : b.cpv * 1000;
        return rateB - rateA;
      }
      if (sortBy === "most_remaining") {
        return b.budget - (b.funds_distributed || 0) - (a.budget - (a.funds_distributed || 0));
      }
      if (sortBy === "ending_soon") {
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      }
      return b.id - a.id;
    });
  }, [campaigns, campaignType, queryText, sortBy]);

  if (!isAuthenticated) {
    return <MarketplaceExplorer isAuthenticated={false} />;
  }

  const hasActiveFilters = Boolean(queryText);

  return (
    <CreatorLayout>
      <div className="space-y-6">
        <PortalPageHeader
          eyebrow={
            campaignType === "influencer"
              ? "DISCOVER // UGC REELS"
              : campaignType === "clipping"
              ? "DISCOVER // CLIPPING POOLS"
              : "DISCOVER // CAMPAIGN FEED"
          }
          title={
            campaignType === "influencer"
              ? "UGC"
              : campaignType === "clipping"
              ? "Clipping"
              : "Active"
          }
          highlighted="Campaigns"
          accent="creator"
          subtitle={
            campaignType === "influencer"
              ? "Shoot vertical reels for verified brands with escrow budget locked upfront."
              : campaignType === "clipping"
              ? "Clip brand drops and founder podcasts, paid per 1,000 verified views."
              : "Browse open campaigns, inspect payout rates, and submit verified reels."
          }
        />

        {/* Unified Search & Sort Controls */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <HugeiconsIcon
                icon={Search01Icon}
                size={16}
                strokeWidth={1.8}
                className="text-steel absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={queryText}
                onChange={(e) => updateParam("q", e.target.value, "")}
                placeholder="Search campaigns by brand or platform..."
                className="pl-10 min-h-[44px] bg-white border-black/15 rounded-xl font-helvetica text-sm focus-visible:ring-cobalt/30"
              />
            </div>

            <div className="flex items-center gap-2">
              <Select
                value={sortBy}
                onValueChange={(value) => updateParam("sort", value, "highest_rate")}
              >
                <SelectTrigger
                  aria-label="Sort campaigns"
                  className="w-full sm:w-[175px] min-h-[44px] rounded-xl border-black/15 bg-white font-helvetica text-xs font-semibold text-ink focus:ring-2 focus:ring-cobalt/25 focus:ring-offset-0 cursor-pointer"
                >
                  <SelectValue placeholder="Sort campaigns" />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-black/10 bg-white text-ink shadow-lg p-1">
                  <SelectItem value="highest_rate" className="rounded-lg text-xs font-medium cursor-pointer focus:bg-creator-pink/20 focus:text-ink">
                    Highest Rate
                  </SelectItem>
                  <SelectItem value="most_remaining" className="rounded-lg text-xs font-medium cursor-pointer focus:bg-creator-pink/20 focus:text-ink">
                    Most Pool Left
                  </SelectItem>
                  <SelectItem value="ending_soon" className="rounded-lg text-xs font-medium cursor-pointer focus:bg-creator-pink/20 focus:text-ink">
                    Ending Soon
                  </SelectItem>
                  <SelectItem value="newest" className="rounded-lg text-xs font-medium cursor-pointer focus:bg-creator-pink/20 focus:text-ink">
                    Newest
                  </SelectItem>
                </SelectContent>
              </Select>
              <button
                type="button"
                onClick={() => setViewMode((v) => (v === "grid" ? "rows" : "grid"))}
                aria-label={viewMode === "grid" ? "Switch to list view" : "Switch to grid view"}
                title={viewMode === "grid" ? "List view" : "Grid view"}
                className="min-h-[44px] min-w-[44px] rounded-xl border border-black/15 bg-white text-ink hover:bg-well flex items-center justify-center transition-colors duration-150 shrink-0 cursor-pointer"
              >
                <LayoutIcon rows={viewMode === "rows"} size={18} strokeWidth={1.8} />
              </button>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex items-center gap-2 text-xs font-helvetica">
              <span className="text-slate">Showing {filteredCampaigns.length} matching results</span>
              <button
                type="button"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.delete("q");
                  setSearchParams(next, { replace: true });
                }}
                className="font-mono text-[11px] font-bold uppercase tracking-wider text-cobalt hover:underline cursor-pointer"
              >
                Clear search
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 rounded-2xl border border-black/10 bg-white gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-cobalt" />
            <p className="font-mono text-xs uppercase tracking-wider text-slate">
              Loading Open Briefs...
            </p>
          </div>
        ) : error ? (
          <div className="text-center text-rose-700 font-medium py-6 px-4 bg-rose-50 rounded-2xl border border-rose-500/25 text-sm">
            {error}
          </div>
        ) : filteredCampaigns.length === 0 ? (
          <div className="text-center py-16 px-6 bg-white rounded-2xl border border-dashed border-black/15 max-w-lg mx-auto space-y-3">
            <p className="font-display font-bold text-ink text-lg">No matching campaigns</p>
            <p className="font-helvetica text-sm text-slate">
              {hasActiveFilters
                ? "Try clearing your search query to see open opportunities."
                : "No open campaigns in this pool right now. Check back soon."}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="creator"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.delete("q");
                  setSearchParams(next, { replace: true });
                }}
                className="min-h-[44px] px-5"
              >
                Reset Search
              </Button>
            )}
          </div>
        ) : (
          <div
            className={
              viewMode === "rows"
                ? "grid grid-cols-1 gap-3 items-stretch"
                : "grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2.5 sm:gap-4 lg:gap-5 items-stretch"
            }
          >
            {filteredCampaigns.map((campaign) => (
              <CampaignCard key={campaign.id} {...campaign} onClick={() => handleCardClick(campaign.id)} />
            ))}
          </div>
        )}
      </div>
    </CreatorLayout>
  );
};
export default CampaignsPage;
