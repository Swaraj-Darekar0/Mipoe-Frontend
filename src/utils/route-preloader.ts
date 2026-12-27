// Preload route chunks and critical persona assets in the background so
// route transitions and persona toggles happen without network waterfalls.

let publicPreloaded = false;
let postLoginPreloaded = false;

export const preloadPublicRoutes = () => {
  if (publicPreloaded) return;
  publicPreloaded = true;

  // Warm public landing, discovery, and auth chunks
  void import("../pages/Login");
  void import("../pages/Register");
  void import("../pages/creator/Campaigns");
  void import("../pages/creator/MarketplaceExplorer");
  void import("../pages/creator/AffiliateCampaigns");
  void import("../components/policies/TermsConditions");
  void import("../components/policies/PrivacyPolicy");
  void import("../components/policies/CookiePolicy");

  // Warm both persona hero mascots without triggering unused <link rel="preload"> warnings
  if (typeof Image !== "undefined") {
    for (const src of [
      "/character_asset.webp",
      "/brand_mascot_traditional.webp",
      "/brand_mascot_wescroll.webp",
    ]) {
      const img = new Image();
      img.src = src;
    }
  }
};

export const preloadPostLoginRoutes = () => {
  if (postLoginPreloaded) return;
  postLoginPreloaded = true;

  // Preload main dashboard components
  void import("../pages/brand/Dashboard");
  void import("../pages/creator/Dashboard");

  // Preload components for brands
  void import("../pages/brand/CreateCampaign");
  void import("../pages/brand/CampaignAnalytics");
  void import("../pages/brand/Transactions");

  // Preload components for creators
  void import("../pages/creator/CampaignView");
  void import("../pages/creator/SubmitClip");
  void import("../pages/creator/Profile");
  void import("../pages/creator/CompleteProfile");
  void import("../pages/creator/Wallet");
  void import("../pages/creator/Withdrawals");
  void import("../pages/creator/Submissions");
  void import("../pages/creator/AffiliateCampaignView");
  void import("../pages/creator/AffiliateAnalytics");
  void import("../pages/creator/StoreConfig");

  // Preload admin components
  void import("../pages/admin/Admin");
};
