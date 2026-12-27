import React, { useState } from "react";
import { connectShopify, connectCustom, API_BASE } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { 
  Globe, 
  ShoppingBag, 
  ChevronRight,
  Sparkles
} from "lucide-react";
import { CopyIcon } from "@/components/ui/morphing-icons";
import Stepper, { Step } from "@/components/ui/Stepper";

interface AffiliateOnboardingProps {
  onOnboardingCompleted: () => void;
}

export const AffiliateOnboarding: React.FC<AffiliateOnboardingProps> = ({ 
  onOnboardingCompleted 
}) => {
  const { toast } = useToast();

  const getRealWebhookUrl = (rawUrl: string) => {
    if (!rawUrl) return "";
    const idx = rawUrl.indexOf("/api/webhooks/");
    if (idx !== -1) {
      return `${API_BASE}${rawUrl.substring(idx)}`;
    }
    return rawUrl;
  };

  const [activeMethod, setActiveMethod] = useState<"shopify" | "custom" | null>("custom");

  // Shopify States
  const [shopName, setShopName] = useState("");
  const [connectingShopify, setConnectingShopify] = useState(false);

  // Custom Integration States
  const [customCredentials, setCustomCredentials] = useState<{
    api_key: string;
    webhook_url: string;
    webhook_secret: string;
  } | null>(null);
  const [activatingCustom, setActivatingCustom] = useState(false);

  // Product Based Stepper state
  const [productStep, setProductStep] = useState(1);

  const handleShopifyConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) {
      toast({ title: "Validation Error", description: "Shop URL is required", variant: "destructive" });
      return;
    }

    setConnectingShopify(true);
    try {
      const res = await connectShopify(shopName);
      window.location.href = res.url;
    } catch (err: any) {
      toast({ 
        title: "Connection Failed", 
        description: err.message || "Failed to initiate Shopify connection.", 
        variant: "destructive" 
      });
    } finally {
      setConnectingShopify(false);
    }
  };

  const handleCustomConnect = async () => {
    setActivatingCustom(true);
    try {
      const res = await connectCustom();
      setCustomCredentials({
        api_key: res.api_key,
        webhook_url: getRealWebhookUrl(res.webhook_url),
        webhook_secret: res.webhook_secret
      });
      toast({ title: "API Activated", description: "Your custom API key has been generated." });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setActivatingCustom(false);
    }
  };

  const [copiedField, setCopiedField] = useState<string | null>(null);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(label);
    setTimeout(() => setCopiedField((prev) => (prev === label ? null : prev)), 1500);
    toast({ title: "Copied!", description: `${label} copied to clipboard.` });
  };

  return (
    <Stepper
      layout="split"
      activeStep={productStep}
      onStepChange={(step) => setProductStep(step)}
      stepLabels={["Choose Method", "Connect & Activate"]}
      onboardingTitle="Affiliate Setup"
      hideFooter={true}
      disableStepIndicators={false}
      sidebarHeader={
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-brand-blue/10 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5 text-brand-blue" />
          </div>
          <div>
            <p className="text-xs text-slate">Integration Type</p>
            <p className="font-bold text-sm text-ink">Product Based</p>
          </div>
        </div>
      }
      sidebarFooter={
        <div className="space-y-2 text-xs text-slate">
          <p className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-brand-blue shrink-0" />
            Custom or Shopify webhook tracking
          </p>
        </div>
      }
    >
      {/* Step 1: Choose Integration Method */}
      <Step>
        <div className="space-y-6 text-left py-2">
          <div className="flex items-center gap-3 pb-4 border-b border-black/10">
            <div className="w-10 h-10 rounded-full bg-brand-blue/10 text-brand-blue flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-ink">Affiliate Program Setup</h3>
              <p className="text-xs text-slate">Choose how you want to integrate product tracking.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => { setActiveMethod("shopify"); setProductStep(2); }}
              className="p-5 rounded-xl text-left border bg-white border-black/10 hover:border-brand-blue/40 hover:bg-brand-blue/[0.04] transition-all flex items-start gap-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
            >
              <ShoppingBag className="w-6 h-6 text-brand-blue shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-ink text-sm">Shopify OAuth</h4>
                <p className="text-steel text-[10px] mt-1.5 leading-relaxed">
                  Connect your store via official OAuth. Automatic product sync and conversion tracking.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => { setActiveMethod("custom"); setProductStep(2); }}
              className="p-5 rounded-xl text-left border bg-white border-black/10 hover:border-brand-blue/40 hover:bg-brand-blue/[0.04] transition-all flex items-start gap-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
            >
              <Globe className="w-6 h-6 text-brand-blue shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-ink text-sm">Custom Webhook API</h4>
                <p className="text-steel text-[10px] mt-1.5 leading-relaxed">
                  Generate API credentials and manually post conversion events from your backend.
                </p>
              </div>
            </button>
          </div>
        </div>
      </Step>

      {/* Step 2: Complete the chosen integration */}
      <Step>
        <div className="space-y-6 text-left py-2">
          {activeMethod === "shopify" && (
            <form onSubmit={handleShopifyConnect} className="space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-black/10">
                <div className="w-10 h-10 rounded-full bg-brand-blue/10 text-brand-blue flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-ink">Shopify Integration</h3>
                  <p className="text-xs text-slate">Connect your store using official OAuth permissions.</p>
                </div>
              </div>

              <div className="bg-brand-blue/[0.06] border border-brand-blue/25 rounded-xl p-4 flex gap-3 text-ink text-sm">
                <ShoppingBag className="w-5 h-5 text-brand-blue shrink-0 mt-0.5" />
                <p className="text-slate text-xs leading-relaxed">
                  We automatically synchronize pricing, images, variants, stock, and track discount conversion events.
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-charcoal">Shopify Store Domain</label>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    placeholder="e.g. my-awesome-brand"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    className="text-sm"
                  />
                  <span className="inline-flex items-center px-3 rounded-lg border border-black/10 bg-[#fafafb] text-slate text-xs font-mono font-medium whitespace-nowrap">
                    .myshopify.com
                  </span>
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-black/10">
                <Button type="submit" disabled={connectingShopify} className="bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold flex items-center gap-2 text-sm shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  {connectingShopify ? "Connecting..." : "Initiate Shopify Connection"}
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </form>
          )}

          {activeMethod === "custom" && (
            <div className="space-y-6">
              <div className="flex items-center gap-3 pb-4 border-b border-black/10">
                <div className="w-10 h-10 rounded-full bg-brand-blue/10 text-brand-blue flex items-center justify-center">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-ink">Custom Webhook API</h3>
                  <p className="text-xs text-slate">Generate credentials and post conversions from your backend.</p>
                </div>
              </div>

              {!customCredentials ? (
                <div className="text-center py-6">
                  <Button
                    onClick={handleCustomConnect}
                    disabled={activatingCustom}
                    className="bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold px-6 py-2.5 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.03)] flex items-center gap-2 mx-auto"
                  >
                    {activatingCustom ? "Activating..." : "Generate Custom API Credentials"}
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              ) : (
                <div className="space-y-4 animate-in fade-in duration-300">
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-charcoal">API Key</span>
                    <div className="border border-black/10 rounded-xl p-3 bg-[#fafafb] text-ink font-mono text-xs flex justify-between items-center">
                      <span className="truncate mr-4">{customCredentials.api_key}</span>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => copyToClipboard(customCredentials.api_key, "API Key")}>
                        <CopyIcon copied={copiedField === "API Key"} size={14} strokeWidth={1.8} />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-charcoal">Webhook Endpoint URL</span>
                    <div className="border border-black/10 rounded-xl p-3 bg-[#fafafb] text-ink font-mono text-xs flex justify-between items-center">
                      <span className="truncate mr-4">{customCredentials.webhook_url}</span>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => copyToClipboard(customCredentials.webhook_url, "Webhook URL")}>
                        <CopyIcon copied={copiedField === "Webhook URL"} size={14} strokeWidth={1.8} />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-charcoal">Webhook Signature Secret</span>
                    <div className="border border-black/10 rounded-xl p-3 bg-[#fafafb] text-ink font-mono text-xs flex justify-between items-center">
                      <span className="truncate mr-4">{customCredentials.webhook_secret}</span>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => copyToClipboard(customCredentials.webhook_secret, "Webhook Secret")}>
                        <CopyIcon copied={copiedField === "Webhook Secret"} size={14} strokeWidth={1.8} />
                      </Button>
                    </div>
                  </div>

                  <div className="bg-ink border border-white/15 text-white/75 p-4 rounded-2xl font-mono text-[10px] space-y-2 leading-relaxed">
                    <p className="text-white/95 font-semibold mb-1">JSON Payload Schema (POST conversion):</p>
                    <pre className="overflow-x-auto whitespace-pre">{`POST ${customCredentials.webhook_url}\nHeaders:\n  Authorization: Bearer ${customCredentials.api_key.substring(0, 10)}...\n\nBody:\n{\n  "order_id": "ORD-993882",\n  "order_amount": 1850.00,\n  "currency": "INR",\n  "affiliate_reference": "ref_creator_username",\n  "product_id": "prod_123",\n  "product_name": "Premium Cotton Shirt"\n}`}</pre>
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button onClick={onOnboardingCompleted} className="bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold">
                      Go to Catalog Workspace
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {!activeMethod && (
            <div className="text-center py-8 text-steel text-sm">
              Please go back to Step 1 and select an integration method.
            </div>
          )}
        </div>
      </Step>
    </Stepper>
  );
};
