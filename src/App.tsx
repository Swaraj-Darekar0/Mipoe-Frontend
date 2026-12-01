import React, { Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Loader2 } from "lucide-react";
import Index from "./pages/Index";
import ErrorBoundary from "@/components/ErrorBoundary";
import { preloadPublicRoutes, preloadPostLoginRoutes } from "@/utils/route-preloader";

// Lazy load secondary page components for code-splitting (preloaded on idle after initial mount)
const NotFound = React.lazy(() => import("./pages/NotFound"));
const Login = React.lazy(() => import("./pages/Login"));
const ResetPassword = React.lazy(() => import("./pages/creator/ResetPassword"));
const Register = React.lazy(() => import("./pages/Register"));
const CreatorDashboard = React.lazy(() => import("./pages/creator/Dashboard"));
const SubmitClip = React.lazy(() => import("./pages/creator/SubmitClip"));
const BrandDashboard = React.lazy(() => import("./pages/brand/Dashboard"));
const CreateCampaign = React.lazy(() => import("./pages/brand/CreateCampaign"));
const CampaignAnalytics = React.lazy(() => import("./pages/brand/CampaignAnalytics"));
const CampaignView = React.lazy(() => import("./pages/creator/CampaignView"));
const CreatorProfile = React.lazy(() => import("./pages/creator/Profile"));
const CompleteProfile = React.lazy(() => import("./pages/creator/CompleteProfile"));
const AdminPage = React.lazy(() => import("./pages/admin/Admin"));
const AdminLogin = React.lazy(() => import("./pages/AdminLogin"));

const Wallet = React.lazy(() => import("./pages/creator/Wallet"));
const Withdrawals = React.lazy(() => import("./pages/creator/Withdrawals"));
const BrandTransactions = React.lazy(() => import("./pages/brand/Transactions"));
const CampaignsPage = React.lazy(() => import("./pages/creator/Campaigns"));
const MarketplaceExplorer = React.lazy(() => import("./pages/creator/MarketplaceExplorer"));
const SubmissionsPage = React.lazy(() => import("./pages/creator/Submissions"));
const AuthCallback = React.lazy(() => import("./pages/creator/AuthCallback"));
const CreatorAffiliateCampaignsPage = React.lazy(() => import("./pages/creator/AffiliateCampaigns"));
const AffiliateCampaignView = React.lazy(() => import("./pages/creator/AffiliateCampaignView"));
const BrandAffiliateCampaignAnalytics = React.lazy(() => import("./pages/brand/BrandAffiliateCampaignAnalytics").then(m => ({ default: m.BrandAffiliateCampaignAnalytics })));
const CreatorAffiliateAnalyticsPage = React.lazy(() => import("./pages/creator/AffiliateAnalytics"));
const AffiliateRedirect = React.lazy(() => import("./pages/AffiliateRedirect"));
const StoreConfig = React.lazy(() => import("./pages/creator/StoreConfig"));
const PublicStore = React.lazy(() => import("./pages/PublicStore"));
const TermsConditions = React.lazy(() => import("./components/policies/TermsConditions"));
const PrivacyPolicy = React.lazy(() => import("./components/policies/PrivacyPolicy"));
const CookiePolicy = React.lazy(() => import("./components/policies/CookiePolicy"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 3, // 3 minutes staleTime
      gcTime: 1000 * 60 * 15, // 15 minutes garbage collection
      refetchOnWindowFocus: false, // Prevent redundant HTTP bursts on tab switches
      refetchOnMount: false, // Serve cached data on component mount
      retry: 1, // Limit waterfall retry delay
    },
  },
});

const LoadingFallback = () => (
  <div className="flex items-center justify-center h-screen w-screen bg-background">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
  </div>
);

const App = () => {
  useEffect(() => {
    // Preload public + dashboard route chunks once the browser is idle after initial mount
    const runPreload = () => {
      preloadPublicRoutes();
      const postTimer = window.setTimeout(() => preloadPostLoginRoutes(), 1500);
      return () => window.clearTimeout(postTimer);
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === "function") {
      let cleanupPost: (() => void) | undefined;
      const idleId = win.requestIdleCallback(
        () => {
          cleanupPost = runPreload();
        },
        { timeout: 1200 }
      );
      return () => {
        win.cancelIdleCallback?.(idleId);
        cleanupPost?.();
      };
    }

    let cleanupPost: (() => void) | undefined;
    const timerId = window.setTimeout(() => {
      cleanupPost = runPreload();
    }, 600);
    return () => {
      window.clearTimeout(timerId);
      cleanupPost?.();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ErrorBoundary>
            <Suspense fallback={<LoadingFallback />}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/creator" element={<Index initialPersona="creator" />} />
                <Route path="/creators" element={<Index initialPersona="creator" />} />
                <Route path="/brand" element={<Index initialPersona="brand" />} />
                <Route path="/brands" element={<Index initialPersona="brand" />} />
                <Route path="/login" element={<Login />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/register" element={<Register />} />
                <Route path="/creator/dashboard" element={<CreatorDashboard />} />
                <Route path="/creator/campaigns" element={<CampaignsPage />} />
                <Route path="/explore" element={<MarketplaceExplorer />} />
                <Route path="/creator/submissions" element={<SubmissionsPage />} />
                <Route path="/creator/submit/:campaignId" element={<SubmitClip />} />
                <Route path="/brand/dashboard" element={<BrandDashboard />} />
                <Route path="/brand/dashboard/:campaignId" element={<CampaignAnalytics />} />
                <Route path="/brand/affiliate-dashboard/:campaignId" element={<BrandAffiliateCampaignAnalytics />} />
                <Route path="/brand/create" element={<CreateCampaign />} />
                <Route path="/creator/dashboard/:campaign_id" element={<CampaignView />} />
                <Route path="/creator/affiliate-campaigns" element={<CreatorAffiliateCampaignsPage />} />
                <Route path="/creator/affiliate-campaigns/:campaign_id" element={<AffiliateCampaignView />} />
                <Route path="/creator/affiliate-analytics" element={<CreatorAffiliateAnalyticsPage />} />
                <Route path="/creator/store" element={<StoreConfig />} />
                <Route path="/store/:username" element={<PublicStore />} />
                <Route path="/affiliate/:code" element={<AffiliateRedirect />} />
                <Route path="/creator/profile" element={<CreatorProfile />} />
                <Route path="/creator/complete-profile" element={<CompleteProfile />} />
                <Route path="/creator/wallet" element={<Wallet />} />
                <Route path="/creator/withdrawals" element={<Withdrawals />} />
                <Route path="/brand/transactions" element={<BrandTransactions />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="/auth/callback" element={<AuthCallback />} />
                <Route path="/AdminLogin" element={<AdminLogin />} />
                <Route path="/terms" element={<TermsConditions />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/cookie-policy" element={<CookiePolicy />} />
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
