import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  FilterHorizontalIcon,
  Login03Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import {
  fetchAllCampaigns,
  getCreatorAffiliateCampaigns,
  Campaign,
  CreatorAffiliateCampaign,
  getUserId,
} from "@/lib/api";
import CampaignCard from "@/components/creator/CampaignCard";
import { AffiliateCampaignCard } from "@/components/creator/AffiliateCampaignCard";
import { CategoryFilter } from "@/components/ui/CategoryFilter";
import { HighlightedText } from "@/components/Home/persona/HighlightedText";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { LayoutIcon } from "@/components/ui/morphing-icons";

// Fallback curated showcase deals when public guest endpoints return empty or time out
const SHOWCASE_CAMPAIGNS: Campaign[] = [
  {
    id: 101,
    name: "Dolce Studio • Y2K Baby Tees & Flared Denim Fit Check Reels",
    platform: "Instagram",
    budget: 340000,
    cpv: 85,
    total_view_count: 580000,
    deadline: "2027-06-30T00:00:00Z",
    campaign_category: "fashion",
    campaign_type: "influencer",
    funds_distributed: 232000,
    image_url: "/thumbnails/pin_fashion_1.webp",
  },
  {
    id: 102,
    name: "Stussy India • Oversized Tees & Cargo Layering Reels",
    platform: "Instagram",
    budget: 285000,
    cpv: 95,
    total_view_count: 420000,
    deadline: "2027-06-30T00:00:00Z",
    campaign_category: "fashion",
    campaign_type: "influencer",
    funds_distributed: 147000,
    image_url: "/thumbnails/camp_stussy_centered.webp",
  },
  {
    id: 103,
    name: "Y2K Orbit • Chrome Shades & Chunky Chain GRWM",
    platform: "YouTube",
    budget: 225000,
    cpv: 75,
    total_view_count: 310000,
    deadline: "2027-06-30T00:00:00Z",
    campaign_category: "fashion",
    campaign_type: "influencer",
    funds_distributed: 98000,
    image_url: "/thumbnails/camp_y2k_orbit.webp",
  },
  {
    id: 201,
    name: "CRTZ Archive • Unboxings & Streetwear Drop Shorts",
    platform: "YouTube",
    budget: 240000,
    cpv: 80,
    total_view_count: 275000,
    deadline: "2027-06-30T00:00:00Z",
    campaign_category: "fashion",
    campaign_type: "clipping",
    funds_distributed: 98000,
    image_url: "/thumbnails/camp_crtz_stars.webp",
  },
  {
    id: 202,
    name: "Urban Monkey • Caps, Eyewear & Campus Fit Edits",
    platform: "Instagram",
    budget: 270000,
    cpv: 90,
    total_view_count: 310000,
    deadline: "2027-06-30T00:00:00Z",
    campaign_category: "fashion",
    campaign_type: "clipping",
    funds_distributed: 112000,
    image_url: "/thumbnails/camp_urban_monkey_cap.webp",
  },
  {
    id: 203,
    name: "Bape Sta Club • Sneaker Rotation & Fit Check Clips",
    platform: "Instagram",
    budget: 195000,
    cpv: 65,
    total_view_count: 490000,
    deadline: "2027-06-30T00:00:00Z",
    campaign_category: "fashion",
    campaign_type: "clipping",
    funds_distributed: 107800,
    image_url: "/thumbnails/camp_bape_star.webp",
  },
];

const SHOWCASE_AFFILIATE: CreatorAffiliateCampaign[] = [
  {
    id: 301,
    name: "Corteiz Drop • Heavyweight Hoodies & Cargo Pants",
    product_name: "Corteiz Drop • Heavyweight Hoodies & Cargo Pants",
    commission_rate: 1800,
    campaign_type: "d2c_ecommerce",
    deadline: "2027-06-30T00:00:00Z",
    total_pool: 200000,
    product_url: "https://wescroll.in/drop/crtz-fleece",
    image_url: "/thumbnails/camp_corteiz_oval.webp",
    joined: false,
    active: true,
  },
  {
    id: 302,
    name: "Stussy Goods • Boxy Knitwear & Graphic Tees",
    product_name: "Stussy Goods • Boxy Knitwear & Graphic Tees",
    commission_rate: 1500,
    campaign_type: "d2c_ecommerce",
    deadline: "2027-06-30T00:00:00Z",
    total_pool: 500000,
    product_url: "https://wescroll.in/drop/stussy-dice",
    image_url: "/thumbnails/camp_stussy_dice.webp",
    joined: false,
    active: true,
  },
  {
    id: 303,
    name: "Angels Streetwear • Track Jackets & Baggy Denim",
    product_name: "Angels Streetwear • Track Jackets & Baggy Denim",
    commission_rate: 1200,
    campaign_type: "d2c_ecommerce",
    deadline: "2027-06-30T00:00:00Z",
    total_pool: 350000,
    product_url: "https://wescroll.in/drop/angels-box",
    image_url: "/thumbnails/camp_angels_box.webp",
    joined: false,
    active: true,
  },
];

const CATEGORIES = [
  { value: "all", label: "All Categories" },
  { value: "promotional", label: "Promotional" },
  { value: "fashion", label: "Fashion" },
  { value: "beauty", label: "Beauty" },
  { value: "electronics", label: "Electronics" },
  { value: "home_kitchen", label: "Home & Kitchen" },
  { value: "fitness_wellness", label: "Fitness & Wellness" },
  { value: "gaming", label: "Gaming" },
  { value: "education", label: "Education" },
  { value: "finance_crypto", label: "Finance & Crypto" },
];

type FormatTab = "all" | "influencer" | "clipping" | "affiliate";
type SortOption = "highest_rate" | "most_remaining" | "ending_soon" | "newest";

interface MarketplaceExplorerProps {
  isAuthenticated?: boolean;
}

export const MarketplaceExplorer: React.FC<MarketplaceExplorerProps> = ({ isAuthenticated = false }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [allCampaigns, setAllCampaigns] = useState<Campaign[]>([]);
  const [affiliateCampaigns, setAffiliateCampaigns] = useState<CreatorAffiliateCampaign[]>([]);
  const [usingShowcaseCampaigns, setUsingShowcaseCampaigns] = useState(false);
  const [usingShowcaseAffiliate, setUsingShowcaseAffiliate] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "rows">("grid");

  const queryText = searchParams.get("q") || "";
  const formatTab = (searchParams.get("format") as FormatTab) || "all";
  const selectedCategory = searchParams.get("cat") || "all";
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
    const withTimeout = <T,>(promise: Promise<T>, ms = 4500): Promise<T> =>
      new Promise<T>((resolve, reject) => {
        const timer = window.setTimeout(() => reject(new Error("Marketplace request timed out")), ms);
        promise
          .then((val) => {
            window.clearTimeout(timer);
            resolve(val);
          })
          .catch((err) => {
            window.clearTimeout(timer);
            reject(err);
          });
      });

    const loadMarketplaceData = async () => {
      setLoading(true);
      try {
        const [campsRes, affRes] = await Promise.allSettled([
          withTimeout(fetchAllCampaigns()),
          withTimeout(getCreatorAffiliateCampaigns()),
        ]);

        if (!isMounted) return;

        if (campsRes.status === "fulfilled" && campsRes.value.length > 0) {
          setAllCampaigns(campsRes.value);
          setUsingShowcaseCampaigns(false);
        } else {
          setAllCampaigns(SHOWCASE_CAMPAIGNS);
          setUsingShowcaseCampaigns(true);
        }

        if (affRes.status === "fulfilled" && affRes.value.length > 0) {
          setAffiliateCampaigns(affRes.value);
          setUsingShowcaseAffiliate(false);
        } else {
          setAffiliateCampaigns(SHOWCASE_AFFILIATE);
          setUsingShowcaseAffiliate(true);
        }
      } catch {
        if (isMounted) {
          setAllCampaigns(SHOWCASE_CAMPAIGNS);
          setAffiliateCampaigns(SHOWCASE_AFFILIATE);
          setUsingShowcaseCampaigns(true);
          setUsingShowcaseAffiliate(true);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadMarketplaceData();
    return () => {
      isMounted = false;
    };
  }, []);

  const todayStart = new Date(new Date().setHours(0, 0, 0, 0));

  const filteredVideoCampaigns = useMemo(() => {
    if (formatTab === "affiliate") return [];
    const q = queryText.trim().toLowerCase();

    const list = allCampaigns.filter((c) => {
      const isOpen = !c.deadline || new Date(c.deadline) >= todayStart;
      const matchesFormat =
        formatTab === "all" || c.campaign_type === formatTab;
      const cat = c.category || c.campaign_category || "";
      const matchesCategory = selectedCategory === "all" || cat === selectedCategory;
      const matchesQuery =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.platform.toLowerCase().includes(q);
      return isOpen && matchesFormat && matchesCategory && matchesQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "highest_rate") {
        const rateA = a.cpv >= 10 ? a.cpv : a.cpv * 1000;
        const rateB = b.cpv >= 10 ? b.cpv : b.cpv * 1000;
        return rateB - rateA;
      }
      if (sortBy === "most_remaining") {
        const remA = a.budget - (a.funds_distributed || 0);
        const remB = b.budget - (b.funds_distributed || 0);
        return remB - remA;
      }
      if (sortBy === "ending_soon") {
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      }
      return b.id - a.id;
    });
  }, [allCampaigns, formatTab, queryText, selectedCategory, sortBy]);

  const filteredAffiliateCampaigns = useMemo(() => {
    if (formatTab !== "all" && formatTab !== "affiliate") return [];
    const q = queryText.trim().toLowerCase();

    return affiliateCampaigns.filter((c) => {
      const isOpen = !c.deadline || new Date(c.deadline) >= todayStart;
      const cat = c.creator_requirements?.category || "";
      const matchesCategory = selectedCategory === "all" || cat === selectedCategory;
      const title = (c.name || c.product_name || "").toLowerCase();
      const desc = (c.description || "").toLowerCase();
      const matchesQuery = !q || title.includes(q) || desc.includes(q);
      return isOpen && matchesCategory && matchesQuery;
    });
  }, [affiliateCampaigns, formatTab, queryText, selectedCategory]);

  const handleCardClick = (id: number) => {
    if (usingShowcaseCampaigns && !getUserId()) {
      navigate(`/login?role=creator&redirect=${encodeURIComponent("/creator/campaigns")}`);
      return;
    }
    navigate(`/creator/dashboard/${id}`);
  };

  const handleAffiliateCardClick = (id: number) => {
    if (usingShowcaseAffiliate && !getUserId()) {
      navigate(`/login?role=creator&redirect=${encodeURIComponent("/creator/affiliate-campaigns")}`);
      return;
    }
    navigate(`/creator/affiliate-campaigns/${id}`);
  };

  const totalMatching = filteredVideoCampaigns.length + filteredAffiliateCampaigns.length;
  const hasActiveFilters = Boolean(queryText || formatTab !== "all" || selectedCategory !== "all");

  const clearAllFilters = () => {
    setSearchParams({}, { replace: true });
  };

  return (
    <div className="min-h-dvh bg-canvas text-ink flex flex-col font-sans selection:bg-creator-pink/30 selection:text-ink overflow-x-hidden">
      {/* Top Bar (64px desktop / 56px mobile) */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-black/[0.08]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link
              to="/creator"
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 sm:px-3 rounded-xl border border-black/10 bg-well hover:bg-black/[0.05] text-ink font-helvetica text-xs font-medium transition-colors duration-150 shrink-0"
              aria-label="Back to Creator Home"
            >
              <HugeiconsIcon icon={ArrowLeft01Icon} size={15} strokeWidth={1.8} aria-hidden="true" />
              <span className="hidden sm:inline">Home</span>
            </Link>
            <Link to="/creator" className="flex items-center gap-1.5 shrink-0 min-h-[44px]">
              <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ink">
                WeScroll<span className="text-cobalt">.</span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!isAuthenticated && !getUserId() ? (
              <Link
                to={`/login?role=creator&redirect=${encodeURIComponent("/creator/campaigns")}`}
                className="min-h-[44px] px-4 rounded-xl bg-obsidian hover:bg-cobalt text-white font-display text-xs font-bold inline-flex items-center gap-2 transition-colors duration-150"
              >
                <HugeiconsIcon icon={Login03Icon} size={15} strokeWidth={2} aria-hidden="true" />
                <span>Sign In</span>
              </Link>
            ) : (
              <Link
                to="/creator/dashboard"
                className="min-h-[44px] px-4 rounded-xl bg-obsidian hover:bg-cobalt text-white font-display text-xs font-bold inline-flex items-center transition-colors duration-150"
              >
                Creator Hub
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container (1440px max width per Creator_DESIGN.md) */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-4 sm:space-y-6">
        {/* Clean Editorial Header */}
        <div className="pb-3.5 sm:pb-5 border-b border-black/[0.08] flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 sm:gap-4">
          <div className="space-y-1 sm:space-y-1.5 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel truncate">
                DISCOVER // VERIFIED OPPORTUNITIES
              </p>
              <span className="sm:hidden font-mono text-[10px] font-bold uppercase tracking-wider text-ink bg-white border border-black/[0.08] px-2.5 py-1 rounded-full shrink-0 tabular-nums">
                {totalMatching} {totalMatching === 1 ? "Campaign" : "Campaigns"}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink leading-[1.15]">
              Campaign{" "}
              <HighlightedText
                animated={false}
                colorClass="bg-creator-pink/30"
                textColorClass="font-serif italic font-normal text-ink-deep"
              >
                Marketplace
              </HighlightedText>
            </h1>
            <p className="font-helvetica text-xs sm:text-sm text-slate max-w-2xl leading-snug sm:leading-relaxed">
              Browse active UGC pools, clipping bounties, and affiliate drops open to your channel.
            </p>
          </div>
          <span className="hidden sm:inline-flex font-mono text-[11px] font-bold uppercase tracking-wider text-ink bg-white border border-black/[0.08] px-3 py-1.5 rounded-full shrink-0 tabular-nums">
            {totalMatching} {totalMatching === 1 ? "Campaign" : "Campaigns"}
          </span>
        </div>

        {/* Unified Search, Format Tabs, Category Toggle & Sort Controls */}
        <div className="space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Search Input (High-intent first control per Creator_DESIGN.md §9) */}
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
                placeholder="Search brands, products, or platforms..."
                className="pl-10 min-h-[44px] bg-white border-black/15 rounded-xl font-helvetica text-sm focus-visible:ring-cobalt/30"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              {/* Format Filter Pills */}
              <div className="flex items-center bg-well border border-black/[0.08] p-1 rounded-xl overflow-x-auto max-w-full">
                {(
                  [
                    { key: "all", label: "All" },
                    { key: "clipping", label: "Clipping" },
                    { key: "influencer", label: "UGC Reels" },
                    { key: "affiliate", label: "Affiliate" },
                  ] as const
                ).map((item) => {
                  const active = formatTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => updateParam("format", item.key, "all")}
                      className={`px-3 min-h-[36px] rounded-lg font-helvetica text-xs whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                        active
                          ? "bg-obsidian text-white font-semibold"
                          : "text-slate hover:text-ink font-medium"
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {/* Sort Select */}
              <select
                aria-label="Sort campaigns"
                value={sortBy}
                onChange={(e) => updateParam("sort", e.target.value, "highest_rate")}
                className="min-h-[44px] px-3 rounded-xl border border-black/15 bg-white font-helvetica text-xs font-medium text-ink focus:outline-none focus:ring-2 focus:ring-cobalt/30 cursor-pointer"
              >
                <option value="highest_rate">Highest Rate</option>
                <option value="most_remaining">Most Pool Left</option>
                <option value="ending_soon">Ending Soon</option>
                <option value="newest">Newest</option>
              </select>

              {/* Category Toggle Button */}
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`min-h-[44px] px-3.5 rounded-xl border font-helvetica text-xs font-medium inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer ${
                  showFilters || selectedCategory !== "all"
                    ? "bg-obsidian text-white border-obsidian"
                    : "bg-white border-black/15 text-ink hover:bg-well"
                }`}
              >
                <HugeiconsIcon icon={FilterHorizontalIcon} size={15} strokeWidth={1.8} aria-hidden="true" />
                <span>Categories</span>
                {selectedCategory !== "all" && (
                  <span className="size-2 rounded-full bg-creator-pink" aria-hidden="true" />
                )}
              </button>

              {/* Layout Toggle Button */}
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

          <CategoryFilter
            categories={CATEGORIES}
            selectedCategory={selectedCategory}
            onSelectCategory={(val) => updateParam("cat", val, "all")}
            isOpen={showFilters}
            accent="creator"
          />

          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs font-helvetica">
              <span className="text-slate">Showing {totalMatching} matching results</span>
              {selectedCategory !== "all" && (
                <button
                  type="button"
                  onClick={() => updateParam("cat", "all", "all")}
                  className="px-2.5 py-1 rounded-full bg-white border border-black/10 text-ink hover:border-cobalt/40 cursor-pointer"
                >
                  {CATEGORIES.find((c) => c.value === selectedCategory)?.label || selectedCategory} ×
                </button>
              )}
              <button
                type="button"
                onClick={clearAllFilters}
                className="font-mono text-[11px] font-bold uppercase tracking-wider text-cobalt hover:underline cursor-pointer ml-1"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Marketplace Card Grid: 2-up on mobile, dynamic columns across tablet & desktop */}
        {loading ? (
          <div className="flex flex-col items-center justify-center h-64 rounded-2xl border border-black/10 bg-white gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-cobalt" />
            <p className="font-mono text-xs uppercase tracking-wider text-slate">
              Loading Open Campaigns...
            </p>
          </div>
        ) : totalMatching === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 bg-white p-12 text-center max-w-lg mx-auto space-y-3">
            <p className="font-display text-lg font-bold text-ink">No matching campaigns</p>
            <p className="font-helvetica text-sm text-slate">
              Try clearing your search or switching formats to view all open opportunities.
            </p>
            <Button type="button" variant="creator" onClick={clearAllFilters} className="min-h-[44px] px-5">
              Reset Filters
            </Button>
          </div>
        ) : (
          <div
            className={
              viewMode === "rows"
                ? "grid grid-cols-1 gap-3 items-stretch"
                : "grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-2.5 sm:gap-4 lg:gap-5 items-stretch"
            }
          >
            {filteredVideoCampaigns.map((camp) => (
              <CampaignCard key={`vid-${camp.id}`} {...camp} onClick={() => handleCardClick(camp.id)} />
            ))}
            {filteredAffiliateCampaigns.map((camp) => (
              <AffiliateCampaignCard
                key={`aff-${camp.id}`}
                campaign={camp}
                onJoin={async (id) => handleAffiliateCardClick(id)}
                joiningId={null}
                onCardClick={handleAffiliateCardClick}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default MarketplaceExplorer;
