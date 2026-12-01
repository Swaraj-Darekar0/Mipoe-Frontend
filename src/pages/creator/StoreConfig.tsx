import React, { useEffect, useState } from "react";
import CreatorLayout from "@/layouts/CreatorLayout";
import GuestLockedView from "@/components/creator/GuestLockedView";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ImageCropInput } from "@/components/ui/ImageCropInput";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { PortalPageHeader } from "@/components/ui/PortalPrimitives";
import { 
  getCreatorStore, 
  updateCreatorStore, 
  getEligibleProducts, 
  promoteProduct, 
  unpromoteProduct, 
  getEligibleSaaS, 
  promoteSaaS, 
  unpromoteSaaS,
  uploadStoreImage,
  fetchCreatorProfile,
  getUserId
} from "@/lib/api";
import { 
  Store, 
  Copy, 
  Check, 
  Package, 
  Globe, 
  Edit2,
  Sparkles,
  Loader2
} from "lucide-react";
import { compressImage } from "@/utils/imageCompression";

const stripHtml = (html: string) => {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .trim();
};

export default function StoreConfig() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [submittingStore, setSubmittingStore] = useState(false);
  const [creatorUsername, setCreatorUsername] = useState("");
  
  // Store Config
  const [bio, setBio] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);

  // Products
  const [products, setProducts] = useState<any[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);

  // SaaS
  const [saasCampaigns, setSaasCampaigns] = useState<any[]>([]);
  const [saasLoading, setSaasLoading] = useState(false);

  // Editing state for SaaS descriptions/banners
  const [customSaaSData, setCustomSaaSData] = useState<Record<number, { custom_description: string; bannerUrl: string; bannerFile: File | null; bannerPreview: string | null }>>({});

  // Copy status
  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  useEffect(() => {
    loadStoreData();
  }, []);

  const loadStoreData = async () => {
    if (!getUserId()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const profile = await fetchCreatorProfile();
      setCreatorUsername(profile.username);

      const storeData = await getCreatorStore();
      setBio(storeData.store.bio || "");
      setBannerUrl(storeData.store.banner_url || "");
      setBannerPreview(storeData.store.banner_url || null);

      await Promise.all([loadEligibleProducts(), loadEligibleSaaS()]);
    } catch (err: any) {
      toast({ title: "Error loading store settings", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const loadEligibleProducts = async () => {
    setProductsLoading(true);
    try {
      const prods = await getEligibleProducts();
      setProducts(prods);
    } catch (err: any) {
      console.error(err);
    } finally {
      setProductsLoading(false);
    }
  };

  const loadEligibleSaaS = async () => {
    setSaasLoading(true);
    try {
      const saasList = await getEligibleSaaS();
      setSaasCampaigns(saasList);
      
      // Populate custom review/blog editing inputs
      const initialSaaSData: typeof customSaaSData = {};
      saasList.forEach(item => {
        initialSaaSData[item.affiliate_mapping_id] = {
          custom_description: item.custom_description || "",
          bannerUrl: item.custom_banner_url || "",
          bannerFile: null,
          bannerPreview: item.custom_banner_url || null
        };
      });
      setCustomSaaSData(initialSaaSData);
    } catch (err: any) {
      console.error(err);
    } finally {
      setSaasLoading(false);
    }
  };

  const handleStoreSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingStore(true);
    try {
      let finalBannerUrl = bannerUrl;

      // Upload banner image if custom file is selected
      if (bannerFile) {
        const compressed = await compressImage(bannerFile);
        const publicUrl = await uploadStoreImage(compressed);
        finalBannerUrl = publicUrl;
        setBannerUrl(finalBannerUrl);
        setBannerFile(null);
      }

      await updateCreatorStore({ banner_url: finalBannerUrl, bio });
      toast({ title: "Store Updated", description: "Your storefront profile settings have been saved successfully!" });
    } catch (err: any) {
      toast({ title: "Update Failed", description: err.message, variant: "destructive" });
    } finally {
      setSubmittingStore(false);
    }
  };

  const handleProductToggle = async (prod: any) => {
    try {
      if (prod.is_promoted) {
        await unpromoteProduct(prod.product_id);
        toast({ title: "Removed from Store", description: `Product "${prod.name}" removed.` });
      } else {
        await promoteProduct(prod.product_id, prod.affiliate_mapping_id);
        toast({ title: "Added to Store", description: `Product "${prod.name}" is now live on your store!` });
      }
      await loadEligibleProducts();
    } catch (err: any) {
      toast({ title: "Action Failed", description: err.message, variant: "destructive" });
    }
  };

  const handleSaaSToggle = async (item: any) => {
    try {
      if (item.is_promoted) {
        await unpromoteSaaS(item.affiliate_mapping_id);
        toast({ title: "Removed from Store", description: `SaaS program removed.` });
      } else {
        const customData = customSaaSData[item.affiliate_mapping_id];
        await promoteSaaS({
          affiliate_mapping_id: item.affiliate_mapping_id,
          custom_banner_url: customData?.bannerUrl || null,
          custom_description: customData?.custom_description || null
        });
        toast({ title: "Added to Store", description: `SaaS program added to storefront.` });
      }
      await loadEligibleSaaS();
    } catch (err: any) {
      toast({ title: "Action Failed", description: err.message, variant: "destructive" });
    }
  };

  const handleSaveSaaSDetails = async (mappingId: number) => {
    const data = customSaaSData[mappingId];
    try {
      let finalBanner = data.bannerUrl;

      // Handle custom crop upload for SaaS campaign blog banner
      if (data.bannerFile) {
        const compressed = await compressImage(data.bannerFile);
        const publicUrl = await uploadStoreImage(compressed);
        finalBanner = publicUrl;
        setCustomSaaSData(prev => ({
          ...prev,
          [mappingId]: {
            ...prev[mappingId],
            bannerUrl: finalBanner,
            bannerFile: null,
            bannerPreview: finalBanner
          }
        }));
      }

      await promoteSaaS({
        affiliate_mapping_id: mappingId,
        custom_banner_url: finalBanner || null,
        custom_description: data.custom_description || null
      });
      toast({ title: "Changes Saved", description: "SaaS promotion details updated successfully." });
      await loadEligibleSaaS();
    } catch (err: any) {
      toast({ title: "Save Failed", description: err.message, variant: "destructive" });
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedLink(text);
    toast({ title: "Link Copied", description: `${label} link copied to clipboard!` });
    setTimeout(() => setCopiedLink(null), 2000);
  };

  const getPublicStoreUrl = () => {
    return `${window.location.origin}/store/${creatorUsername}`;
  };

  const getAffiliateRedirectUrl = (code: string) => {
    return `${window.location.origin}/affiliate/${code}`;
  };

  if (!getUserId()) {
    return (
      <CreatorLayout>
        <GuestLockedView
          title="Creator Storefront & Merch Hub"
          description="Sign in once with Google to customize your public storefront and showcase affiliate products."
          returnUrl="/creator/store"
          icon={<Store className="w-7 h-7 text-ink" />}
        />
      </CreatorLayout>
    );
  }

  if (loading) {
    return (
      <CreatorLayout>
        <div className="flex flex-col items-center justify-center h-64 rounded-2xl border border-black/10 bg-white gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-cobalt" />
          <p className="font-mono text-xs uppercase tracking-wider text-slate">Loading storefront settings...</p>
        </div>
      </CreatorLayout>
    );
  }

  return (
    <CreatorLayout>
      <div className="space-y-6">
        <PortalPageHeader
          eyebrow="CREATOR STOREFRONT"
          title="My"
          highlighted="Storefront"
          accent="creator"
          subtitle="Customize your personal storefront and manage promoted affiliate drops."
          action={
            <div className="bg-white border border-black/10 rounded-xl p-3 flex items-center justify-between gap-3 w-full sm:w-auto sm:min-w-[260px]">
              <div className="space-y-0.5 min-w-0 flex-1">
                <span className="font-mono text-[10px] text-steel font-bold uppercase tracking-wider block">Your Public Store Link</span>
                <span className="text-xs font-mono font-bold text-cobalt truncate block">{getPublicStoreUrl()}</span>
              </div>
              <Button
                size="icon"
                variant="outline"
                onClick={() => copyToClipboard(getPublicStoreUrl(), "Storefront")}
                className="min-h-[44px] min-w-[44px] shrink-0"
                title="Copy public storefront URL"
              >
                {copiedLink === getPublicStoreUrl() ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          }
        />

        <Tabs defaultValue="general" className="w-full">
          <TabsList className="w-full max-w-lg grid grid-cols-3 h-auto p-1 mb-6">
            <TabsTrigger value="general" className="rounded-lg px-2 sm:px-4 py-2 text-xs font-semibold text-center truncate">
              <span className="hidden sm:inline">General Settings</span>
              <span className="sm:hidden">General</span>
            </TabsTrigger>
            <TabsTrigger value="products" className="rounded-lg px-2 sm:px-4 py-2 text-xs font-semibold text-center truncate">
              <span className="hidden sm:inline">Showcase Products</span>
              <span className="sm:hidden">Products</span>
            </TabsTrigger>
            <TabsTrigger value="saas" className="rounded-lg px-2 sm:px-4 py-2 text-xs font-semibold text-center truncate">
              <span className="hidden sm:inline">Showcase SaaS</span>
              <span className="sm:hidden">SaaS</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: GENERAL SETTINGS */}
          <TabsContent value="general" className="outline-none">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Column: Bio + Banner + Save */}
              <div className="bg-white border border-black/[0.08] p-5 rounded-2xl space-y-4">
                <h2 className="font-display text-base font-bold text-ink flex items-center gap-2">
                  <Edit2 className="w-4 h-4 text-cobalt" />
                  Customize Profile
                </h2>
                
                <form onSubmit={handleStoreSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] font-bold text-steel block uppercase tracking-wider">Store Bio</label>
                    <Textarea
                      placeholder="Write a catchy description or intro bio for your storefront visitors..."
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      rows={2}
                      className="bg-black/[0.02] border-black/10 text-ink placeholder:text-steel/60 rounded-xl text-xs sm:text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-mono text-[11px] font-bold text-steel block uppercase tracking-wider">Storefront Cover Banner (3:1 ratio)</label>
                    <div className="h-28 sm:h-32 w-full [&>div>div]:h-28 [&>div>div]:sm:h-32 [&>div>div]:aspect-auto [&_img]:h-full [&_img]:object-cover [&_.max-w-lg]:max-w-full [&_.p-4]:py-2 [&_.w-12]:w-8 [&_.h-12]:h-8 [&_.mb-3]:mb-1">
                      <ImageCropInput
                        accent="creator"
                        aspectRatio="3:1"
                        value={bannerPreview || ""}
                        onChange={(file, preview) => {
                          setBannerFile(file);
                          setBannerPreview(preview);
                        }}
                      />
                    </div>
                  </div>

                  <Button 
                    type="submit" 
                    variant="creator"
                    disabled={submittingStore}
                    className="text-xs h-9 px-5 w-full sm:w-auto"
                  >
                    {submittingStore ? "Saving Changes..." : "Save Settings"}
                  </Button>
                </form>
              </div>

              {/* Right Column: Live Storefront Share & Launch Card */}
              <div className="bg-white border border-black/[0.08] p-5 rounded-2xl space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <h3 className="font-display text-base font-bold text-ink flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cobalt" />
                    Public Storefront Hub
                  </h3>
                  <p className="font-helvetica text-sm text-slate leading-relaxed">
                    Your storefront aggregates every product and SaaS tool you promote into one clean link-in-bio page with automatic affiliate attribution.
                  </p>
                  <div className="rounded-xl bg-well border border-black/[0.06] p-3.5 space-y-1">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-steel block">
                      Live Public URL
                    </span>
                    <span className="font-mono text-xs font-bold text-ink break-all">
                      {getPublicStoreUrl()}
                    </span>
                  </div>
                </div>

                <div className="border-t border-black/[0.08] pt-4 flex flex-col sm:flex-row gap-2.5">
                  <Button 
                    type="button"
                    variant="outline"
                    onClick={() => copyToClipboard(getPublicStoreUrl(), "Storefront")}
                    className="flex-1 text-xs min-h-[44px]"
                  >
                    {copiedLink === getPublicStoreUrl() ? <Check className="w-4 h-4 mr-1.5 text-emerald-600" /> : <Copy className="w-4 h-4 mr-1.5 text-steel" />}
                    {copiedLink === getPublicStoreUrl() ? "Copied URL" : "Copy Link"}
                  </Button>
                  <Button 
                    type="button"
                    variant="creator"
                    onClick={() => window.open(getPublicStoreUrl(), "_blank")}
                    className="flex-1 text-xs min-h-[44px]"
                  >
                    <Globe className="w-4 h-4 mr-1.5" />
                    Open Public Store
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* TAB 2: SHOWCASE PRODUCTS */}
          <TabsContent value="products" className="outline-none">
            <div className="bg-white border border-black/[0.08] p-5 sm:p-6 rounded-2xl space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
                  <Package className="w-5 h-5 text-cobalt" />
                  Showcase Campaign Products
                </h2>
                <p className="font-helvetica text-xs text-slate mt-1">
                  Choose physical products from your joined campaigns to feature on your storefront.
                </p>
              </div>

              {productsLoading ? (
                <div className="text-center py-12 text-slate">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-cobalt mb-2" />
                  <p className="font-mono text-xs uppercase tracking-wider">Fetching eligible products...</p>
                </div>
              ) : products.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-black/15 rounded-2xl bg-well">
                  <Package className="w-10 h-10 text-steel mx-auto mb-3" />
                  <p className="font-display font-bold text-ink">No eligible products found</p>
                  <p className="font-helvetica text-xs text-slate max-w-sm mx-auto mt-1">
                    Apply to join product-based affiliate campaigns first. Once approved, their products will appear here.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {products.map(prod => (
                    <div 
                      key={`${prod.affiliate_mapping_id}-${prod.product_id}`} 
                      className={`bg-white border rounded-2xl p-4 flex flex-col justify-between gap-4 transition-colors duration-150 ${
                        prod.is_promoted ? "border-cobalt/40" : "border-black/10"
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="aspect-[16/10] rounded-xl overflow-hidden bg-black/[0.03] border border-black/[0.06] relative">
                          {prod.image_url ? (
                            <img src={prod.image_url} alt={prod.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-steel">
                              <Package className="w-8 h-8" />
                            </div>
                          )}
                          <span className="absolute top-2 left-2 bg-white/95 border border-black/10 px-2 py-0.5 rounded-full font-mono text-[9px] text-ink font-bold uppercase tracking-wider max-w-[85%] truncate">
                            {prod.campaign_name}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-helvetica text-sm font-bold text-ink line-clamp-1">{prod.name}</h3>
                          <p className="font-mono text-xs font-bold tabular-nums text-emerald-600 mt-0.5">₹{prod.price.toLocaleString()}</p>
                          <p className="font-helvetica text-[11px] text-slate line-clamp-2 mt-1 leading-normal">{stripHtml(prod.description) || "No product description."}</p>
                        </div>
                      </div>

                      <div className="space-y-3 border-t border-black/10 pt-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-helvetica font-semibold text-ink">Promote in Store</span>
                          <Switch
                            checked={prod.is_promoted}
                            onCheckedChange={() => handleProductToggle(prod)}
                            className="data-[state=checked]:bg-cobalt"
                          />
                        </div>

                        {prod.is_promoted && prod.affiliate_code && (
                          <div className="bg-black/[0.03] border border-black/10 p-2 rounded-xl flex items-center justify-between gap-2 text-xs">
                            <span className="truncate text-slate font-mono text-[11px] min-w-0 flex-1">
                              {getAffiliateRedirectUrl(prod.affiliate_code)}
                            </span>
                            <Button
                              size="sm"
                              variant="ghost"
                              title="Copy Affiliate Link"
                              onClick={() => copyToClipboard(getAffiliateRedirectUrl(prod.affiliate_code), "Product Affiliate")}
                              className="h-7 w-7 p-0 text-steel hover:text-ink shrink-0"
                            >
                              {copiedLink === getAffiliateRedirectUrl(prod.affiliate_code) ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* TAB 3: SHOWCASE SAAS CAMPAIGNS */}
          <TabsContent value="saas" className="outline-none">
            <div className="bg-white border border-black/[0.08] p-5 sm:p-6 rounded-2xl space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
                  <Globe className="w-5 h-5 text-cobalt" />
                  Showcase SaaS Software (Blog Reviews)
                </h2>
                <p className="font-helvetica text-xs text-slate mt-1">
                  Promote SaaS programs you have joined with custom reviews and hero banners on your storefront.
                </p>
              </div>

              {saasLoading ? (
                <div className="text-center py-12 text-slate">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-cobalt mb-2" />
                  <p className="font-mono text-xs uppercase tracking-wider">Fetching eligible SaaS programs...</p>
                </div>
              ) : saasCampaigns.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-black/15 rounded-2xl bg-well">
                  <Globe className="w-10 h-10 text-steel mx-auto mb-3" />
                  <p className="font-display font-bold text-ink">No eligible SaaS programs found</p>
                  <p className="font-helvetica text-xs text-slate max-w-sm mx-auto mt-1">
                    Apply to join SaaS-based affiliate campaigns first. Once approved, they will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {saasCampaigns.map(item => {
                    const customData = customSaaSData[item.affiliate_mapping_id] || {
                      custom_description: "",
                      bannerUrl: "",
                      bannerFile: null,
                      bannerPreview: null
                    };

                    return (
                      <div 
                        key={item.affiliate_mapping_id} 
                        className={`bg-white border rounded-2xl p-5 transition-colors duration-150 ${
                          item.is_promoted ? "border-cobalt/40" : "border-black/10"
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row justify-between gap-6">
                          <div className="flex-1 min-w-0 space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <h3 className="font-display text-lg font-bold text-ink truncate">{item.campaign_name}</h3>
                                <p className="font-helvetica text-xs text-slate truncate max-w-full sm:max-w-lg mt-0.5">{item.campaign_description || "No campaign description."}</p>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                <span className="text-xs font-helvetica font-semibold text-ink">Showcase in Store</span>
                                <Switch
                                  checked={item.is_promoted}
                                  onCheckedChange={() => handleSaaSToggle(item)}
                                  className="data-[state=checked]:bg-cobalt"
                                />
                              </div>
                            </div>

                            {item.is_promoted && (
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-black/10 pt-4">
                                <div className="space-y-2">
                                  <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-steel">Custom Review description</label>
                                  <Textarea
                                    placeholder="Write a custom review, recommendation blog, or list benefits of this SaaS..."
                                    value={customData.custom_description}
                                    onChange={(e) => setCustomSaaSData(prev => ({
                                      ...prev,
                                      [item.affiliate_mapping_id]: {
                                        ...prev[item.affiliate_mapping_id],
                                        custom_description: e.target.value
                                      }
                                    }))}
                                    rows={5}
                                    className="bg-black/[0.02] border-black/10 text-ink text-xs rounded-xl"
                                  />
                                </div>
                                <div className="space-y-2">
                                  <label className="font-mono text-[11px] font-bold uppercase tracking-wider text-steel">Custom Blog Banner (16:9)</label>
                                  <ImageCropInput
                                    accent="creator"
                                    aspectRatio="16:9"
                                    value={customData.bannerPreview || ""}
                                    onChange={(file, preview) => {
                                      setCustomSaaSData(prev => ({
                                        ...prev,
                                        [item.affiliate_mapping_id]: {
                                          ...prev[item.affiliate_mapping_id],
                                          bannerFile: file,
                                          bannerPreview: preview
                                        }
                                      }));
                                    }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="lg:w-[260px] flex flex-col justify-between gap-4 border-t lg:border-t-0 lg:border-l border-black/10 pt-4 lg:pt-0 lg:pl-6 shrink-0">
                            <div className="space-y-1">
                              <span className="font-mono text-[10px] text-steel font-bold block uppercase tracking-wider">Referral Redirect URL</span>
                              <div className="bg-black/[0.03] border border-black/10 p-2 rounded-xl flex items-center justify-between gap-2 text-xs">
                                <span className="truncate text-slate font-mono text-[11px] min-w-0 flex-1">
                                  {getAffiliateRedirectUrl(item.affiliate_code)}
                                </span>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => copyToClipboard(getAffiliateRedirectUrl(item.affiliate_code), "SaaS Affiliate")}
                                  className="h-7 w-7 p-0 text-steel hover:text-ink shrink-0"
                                  title="Copy Affiliate Link"
                                >
                                  {copiedLink === getAffiliateRedirectUrl(item.affiliate_code) ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                </Button>
                              </div>
                            </div>

                            {item.is_promoted && (
                              <Button
                                size="sm"
                                variant="creator"
                                onClick={() => handleSaveSaaSDetails(item.affiliate_mapping_id)}
                                className="w-full text-xs h-9"
                              >
                                Save Custom Details
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </CreatorLayout>
  );
}
