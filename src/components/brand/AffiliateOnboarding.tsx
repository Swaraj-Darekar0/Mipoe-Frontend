import React, { useState, useEffect } from "react";
import { connectShopify, connectCustom, initializeSaasIntegration, getAffiliateStatus, getUserId, API_BASE } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { 
  Globe, 
  ShoppingBag, 
  CheckCircle, 
  ClipboardCopy, 
  Layers,
  ArrowRight,
  Database,
  Code,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Server,
  Cpu,
  Sparkles
} from "lucide-react";
import Stepper, { Step } from "@/components/ui/Stepper";
import { BackendServerGuide } from "./onboarding/BackendServerGuide";
import { ServerlessGuide } from "./onboarding/ServerlessGuide";
import { DatabaseWebhookGuide } from "./onboarding/DatabaseWebhookGuide";
import { ClientSideGuide } from "./onboarding/ClientSideGuide";

interface AffiliateOnboardingProps {
  businessCategory: string; // 'Product Based' | 'SaaS Based'
  onOnboardingCompleted: () => void;
}

export const AffiliateOnboarding: React.FC<AffiliateOnboardingProps> = ({ 
  businessCategory, 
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

  const [activeMethod, setActiveMethod] = useState<"shopify" | "custom" | "saas" | null>(
    businessCategory === "Product Based" ? "custom" : "saas"
  );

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

  // SaaS Wizard States
  const [saasStep, setSaasStep] = useState(1);
  const [selectedGateway, setSelectedGateway] = useState<"stripe" | "razorpay" | "cashfree" | "payu" | null>(null);
  const [initializingSaas, setInitializingSaas] = useState(false);
  const [saasCredentials, setSaasCredentials] = useState<{
    api_key: string;
    webhook_url: string;
    webhook_secret: string;
  } | null>(null);
  const [verifyingSaas, setVerifyingSaas] = useState(false);
  const [isSaasVerified, setIsSaasVerified] = useState(false);

  const [integrationPath, setIntegrationPath] = useState<"backend" | "serverless" | "db_webhook" | "client_side" | null>(null);
  const [savingClientCredentials, setSavingClientCredentials] = useState(false);

  // Webhook Listener Console States
  const [terminalLogs, setTerminalLogs] = useState<string[]>([]);
  const [terminalState, setTerminalState] = useState<"idle" | "listening" | "success">("idle");
  const [sendingTestPing, setSendingTestPing] = useState(false);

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

  const handleSaasInitialize = async () => {
    if (!selectedGateway) return;
    setInitializingSaas(true);
    try {
      const res = await initializeSaasIntegration(selectedGateway);
      setSaasCredentials({
        api_key: res.api_key,
        webhook_url: getRealWebhookUrl(res.webhook_url),
        webhook_secret: res.webhook_secret
      });
      setSaasStep(2);
      toast({ title: "Keys Generated", description: `API Key initialized for ${selectedGateway.toUpperCase()}.` });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setInitializingSaas(false);
    }
  };

  const checkVerificationStatus = async () => {
    setVerifyingSaas(true);
    try {
      const status = await getAffiliateStatus();
      if (status.is_affiliate_verified) {
        setIsSaasVerified(true);
        setSaasStep(4);
        toast({ title: "Success", description: "Integration verified successfully! ✅" });
      } else {
        toast({ 
          title: "Verification Pending", 
          description: "No verification event received yet. Please run the cURL command in your terminal first.",
          variant: "destructive"
        });
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setVerifyingSaas(false);
    }
  };

  // Polling hook for webhook verification
  useEffect(() => {
    let intervalId: any = null;
    
    if (saasStep === 3 && saasCredentials) {
      setTerminalState("listening");
      setTerminalLogs([
        `[${new Date().toLocaleTimeString()}] Initializing inbound verification listener...`,
        `[${new Date().toLocaleTimeString()}] Listening at endpoint: ${saasCredentials.webhook_url}`,
        `[${new Date().toLocaleTimeString()}] Status: [Waiting for webhook event...]`,
        ` ↳ Please run the cURL command in your terminal, or click "Send Test Ping".`
      ]);
      
      const poll = async () => {
        try {
          const status = await getAffiliateStatus();
          if (status.is_affiliate_verified) {
            clearInterval(intervalId);
            setTerminalState("success");
            setTerminalLogs((prev) => [
              ...prev,
              `[${new Date().toLocaleTimeString()}] Status: [INCOMING EVENT DETECTED]`,
              "----------------------------------------",
              `[VERIFIED] Webhook verification event received successfully!`,
              `[VERIFIED] Authorization: Bearer mp_key_...`,
              `[VERIFIED] Database state updated: is_affiliate_verified = true`,
              `[VERIFIED] Onboarding completed successfully.`,
              "----------------------------------------",
              "Closing connection. Redirecting..."
            ]);
            setIsSaasVerified(true);
            setTimeout(() => {
              setSaasStep(4);
            }, 3000);
          }
        } catch (err) {
          console.error("Verification polling error:", err);
        }
      };

      intervalId = setInterval(poll, 2500);
      poll(); // Run initial check
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [saasStep, saasCredentials]);

  const triggerMockPing = async () => {
    if (!saasCredentials) return;
    setSendingTestPing(true);
    setTerminalLogs((prev) => [
      ...prev,
      `[${new Date().toLocaleTimeString()}] [Browser Test] Dispatching mock event payload...`,
      ` ↳ POST ${saasCredentials.webhook_url}`,
      ` ↳ Authorization: Bearer ${saasCredentials.api_key.substring(0, 12)}...`,
      ` ↳ Payload: {"event": "verification"}`
    ]);
    
    try {
      const res = await fetch(saasCredentials.webhook_url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${saasCredentials.api_key}`
        },
        body: JSON.stringify({ event: "verification" })
      });
      
      const data = await res.json();
      if (res.ok) {
        setTerminalLogs((prev) => [
          ...prev,
          `[${new Date().toLocaleTimeString()}] [Browser Test] Connection established: 200 OK`,
          ` ↳ response: "${data.msg || data.status}"`
        ]);
        toast({ title: "Verification Fired", description: "Verification payload sent successfully!" });
      } else {
        throw new Error(data.detail || "Server rejected request");
      }
    } catch (err: any) {
      setTerminalLogs((prev) => [
        ...prev,
        `[${new Date().toLocaleTimeString()}] [Browser Test] Connection failed:`,
        ` ↳ Error: ${err.message}`
      ]);
      toast({ title: "Ping Failed", description: err.message || "Failed to trigger verification ping.", variant: "destructive" });
    } finally {
      setSendingTestPing(false);
    }
  };

  const handleSaveClientCredentials = async (readKey: string, clientId?: string) => {
    if (!selectedGateway) return;
    setSavingClientCredentials(true);
    try {
      const res = await initializeSaasIntegration(selectedGateway, readKey, clientId);
      setSaasCredentials({
        api_key: res.api_key,
        webhook_url: getRealWebhookUrl(res.webhook_url),
        webhook_secret: res.webhook_secret
      });
      toast({ title: "Credentials Linked", description: "Restricted API keys saved and encrypted successfully!" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSavingClientCredentials(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied!", description: `${label} copied to clipboard.` });
  };

  if (businessCategory?.toLowerCase().includes("saas")) {
    return (
      <Stepper
        layout="split"
        activeStep={saasStep}
        onStepChange={(step) => setSaasStep(step)}
        stepLabels={["Select Gateway", "Add Code", "Verify Setup", "Completed"]}
        onboardingTitle="Affiliate Setup"
        hideFooter={true}
        disableStepIndicators={false}
        sidebarHeader={
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-blue/10 flex items-center justify-center">
              <Cpu className="w-5 h-5 text-brand-blue" />
            </div>
            <div>
              <p className="text-xs text-slate">Integration Type</p>
              <p className="font-bold text-sm text-ink">SaaS SDK Webhook</p>
            </div>
          </div>
        }
        sidebarFooter={
          <div className="space-y-2 text-xs text-slate">
            <p className="flex items-center gap-1.5">
              <Server className="w-3.5 h-3.5 text-brand-blue shrink-0" />
              Secure webhook verification
            </p>
          </div>
        }
      >
        <Step>
          <div className="space-y-6 text-left py-2">
            <div className="bg-brand-blue/[0.06] border border-brand-blue/25 rounded-xl p-4 flex gap-3 text-ink text-sm">
              <Database className="w-5 h-5 text-brand-blue shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-ink">SaaS Billing Provider</p>
                <p className="text-slate text-xs mt-1 leading-relaxed">
                  Select your billing processor. We will generate custom tracking hooks to log referral subscriptions and manage recurring commission payouts.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { id: "stripe", name: "Stripe", desc: "Global SaaS standard checkout" },
                { id: "razorpay", name: "Razorpay", desc: "Popular Indian payment suite" },
                { id: "cashfree", name: "Cashfree", desc: "Flexible subscription payouts" },
                { id: "payu", name: "PayU", desc: "Enterprise gateway solutions" }
              ].map((gw) => (
                <button
                  key={gw.id}
                  type="button"
                  onClick={() => setSelectedGateway(gw.id as any)}
                  className={`p-4 rounded-xl text-left border transition-all ${
                    selectedGateway === gw.id
                      ? "bg-brand-blue/[0.06] border-brand-blue ring-2 ring-brand-blue/20 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                      : "bg-white border-black/10 hover:border-black/10 hover:bg-[#fafafb]"
                  }`}
                >
                  <h4 className="font-bold text-ink text-sm">{gw.name}</h4>
                  <p className="text-steel text-[10px] mt-1">{gw.desc}</p>
                </button>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <Button
                onClick={handleSaasInitialize}
                disabled={!selectedGateway || initializingSaas}
                className="bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold flex items-center gap-2 text-sm"
              >
                {initializingSaas ? "Initializing..." : "Generate Webhook Keys"}
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Step>

        <Step>
          <div className="space-y-6 text-left py-2">
            {integrationPath === null ? (
              <div className="space-y-6">
                <div className="bg-brand-blue/[0.06] border border-brand-blue/25 rounded-xl p-4 flex gap-3 text-ink text-sm">
                  <Code className="w-5 h-5 text-brand-blue shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-ink">Select Integration Architecture</p>
                    <p className="text-slate text-xs mt-1 leading-relaxed">
                      Choose how you want to integrate tracking into your application stack.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button
                    type="button"
                    onClick={() => setIntegrationPath("backend")}
                    className="p-5 rounded-xl text-left border bg-white border-black/10 hover:border-black/10 hover:bg-[#fafafb] transition-all flex items-start gap-4"
                  >
                    <Server className="w-6 h-6 text-brand-blue shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-ink text-sm">Backend API Integration</h4>
                      <p className="text-steel text-[10px] mt-1.5 leading-relaxed">
                        For Node.js, Python, PHP, or Go server webhooks. Standard, secure server-to-server.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIntegrationPath("serverless")}
                    className="p-5 rounded-xl text-left border bg-white border-black/10 hover:border-black/10 hover:bg-[#fafafb] transition-all flex items-start gap-4"
                  >
                    <Cpu className="w-6 h-6 text-brand-blue shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-ink text-sm">Serverless Edge Functions</h4>
                      <p className="text-steel text-[10px] mt-1.5 leading-relaxed">
                        Deploy lightweight edge handlers (Supabase Edge functions, AWS Lambda).
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIntegrationPath("db_webhook")}
                    className="p-5 rounded-xl text-left border bg-white border-black/10 hover:border-black/10 hover:bg-[#fafafb] transition-all flex items-start gap-4"
                  >
                    <Database className="w-6 h-6 text-brand-blue shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-bold text-ink text-sm">Database Webhooks</h4>
                      <p className="text-steel text-[10px] mt-1.5 leading-relaxed">
                        Zero-code triggers directly from database rows (Supabase DB, Hasura).
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (selectedGateway === "stripe" || selectedGateway === "razorpay") {
                        setIntegrationPath("client_side");
                      }
                    }}
                    disabled={selectedGateway !== "stripe" && selectedGateway !== "razorpay"}
                    className={`p-5 rounded-xl text-left border transition-all flex items-start gap-4 ${
                      selectedGateway === "stripe" || selectedGateway === "razorpay"
                        ? "bg-white border-black/10 hover:border-black/10 hover:bg-[#fafafb] cursor-pointer"
                        : "bg-[#fafafb] border-black/10 opacity-50 cursor-not-allowed"
                    }`}
                  >
                    <Layers className="w-6 h-6 text-brand-blue shrink-0 mt-0.5" />
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-ink text-sm">Frontend-Only Apps</h4>
                        {selectedGateway !== "stripe" && selectedGateway !== "razorpay" && (
                          <span className="text-[8px] bg-black/[0.05] text-slate px-1 py-0.5 rounded">
                            Stripe/Razorpay Only
                          </span>
                        )}
                      </div>
                      <p className="text-steel text-[10px] mt-1.5 leading-relaxed">
                        For frontend checkouts without a dedicated backend. Secure verifications via Restricted Keys.
                      </p>
                    </div>
                  </button>
                </div>

                <div className="flex justify-end items-center pt-2 border-t border-black/10">
                  <Button onClick={() => setSaasStep(3)} className="bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold flex items-center gap-1 text-sm">
                    Continue to Verification
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <button
                  type="button"
                  onClick={() => setIntegrationPath(null)}
                  className="text-brand-blue hover:text-brand-blue/80 text-xs font-semibold flex items-center gap-1.5"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Choose a different integration method
                </button>

                {saasCredentials && integrationPath === "backend" && (
                  <BackendServerGuide
                    gateway={selectedGateway || ""}
                    apiKey={saasCredentials.api_key}
                    webhookUrl={saasCredentials.webhook_url}
                    copyToClipboard={copyToClipboard}
                  />
                )}

                {saasCredentials && integrationPath === "serverless" && (
                  <ServerlessGuide
                    gateway={selectedGateway || ""}
                    apiKey={saasCredentials.api_key}
                    webhookUrl={saasCredentials.webhook_url}
                    copyToClipboard={copyToClipboard}
                  />
                )}

                {saasCredentials && integrationPath === "db_webhook" && (
                  <DatabaseWebhookGuide
                    gateway={selectedGateway || ""}
                    apiKey={saasCredentials.api_key}
                    webhookUrl={saasCredentials.webhook_url}
                    copyToClipboard={copyToClipboard}
                  />
                )}

                {saasCredentials && integrationPath === "client_side" && (
                  <ClientSideGuide
                    gateway={selectedGateway || ""}
                    apiKey={saasCredentials.api_key}
                    webhookUrl={saasCredentials.webhook_url}
                    brandId={getUserId() || ""}
                    onSaveCredentials={handleSaveClientCredentials}
                    savingCredentials={savingClientCredentials}
                    copyToClipboard={copyToClipboard}
                  />
                )}

                <div className="flex justify-end items-center pt-2 border-t border-black/10">
                  <Button onClick={() => setSaasStep(3)} className="bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold flex items-center gap-1 text-sm">
                    Continue to Verification
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Step>

        <Step>
          <div className="space-y-6 text-left py-2">
            <div className="flex flex-col gap-1.5">
              <h3 className="text-xl font-bold text-ink tracking-tight">
                Verify your <span className="font-serif italic text-brand-blue font-normal">integration</span> telemetry
              </h3>
              <p className="text-xs text-slate leading-relaxed max-w-xl">
                We need to verify that your endpoint receives payment events and successfully forwards referral pings. Use the cURL command below to trigger a test event, or use our browser simulator.
              </p>
            </div>

            {saasCredentials && (
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-charcoal">Terminal command (cURL)</span>
                <div className="border border-black/10 rounded-xl p-4 bg-ink text-white/95 font-mono text-[10px] leading-relaxed relative">
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="absolute top-2 right-2 text-steel hover:text-white/95 hover:bg-charcoal h-7 w-7 p-0" 
                    onClick={() => copyToClipboard(`curl -X POST ${saasCredentials.webhook_url} \\\n  -H "Authorization: Bearer ${saasCredentials.api_key}" \\\n  -H "Content-Type: application/json" \\\n  -d "{\\"event\\": \\"verification\\"}"`, "Verification Command")}
                  >
                    <ClipboardCopy className="w-3.5 h-3.5" />
                  </Button>
                  <pre className="overflow-x-auto whitespace-pre">{`curl -X POST ${saasCredentials.webhook_url} \\
  -H "Authorization: Bearer ${saasCredentials.api_key}" \\
  -H "Content-Type: application/json" \\
  -d '{"event": "verification"}'`}</pre>
                </div>
              </div>
            )}

            <div className="bg-ink/95 border border-white/15 rounded-2xl shadow-xl overflow-hidden font-mono mt-4">
              <div className="bg-ink px-4 py-2.5 border-b border-white/15 flex items-center justify-between">
                <div className="flex gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80 inline-block" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80 inline-block" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80 inline-block" />
                </div>
                <span className="text-[10px] font-semibold text-steel font-sans tracking-wide">
                  verification_listener.sh
                </span>
                <div className="flex items-center gap-1.5">
                  {terminalState === "listening" && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-semibold font-sans">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      Listening
                    </span>
                  )}
                  {terminalState === "success" && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-brand-blue/20 text-white border border-brand-blue/40 text-[9px] font-semibold font-sans">
                      Verified
                    </span>
                  )}
                </div>
              </div>
              <div className="p-4 text-[10px] text-white/75 h-44 overflow-y-auto overscroll-contain space-y-1 bg-ink/95">
                {terminalLogs.map((log, idx) => {
                  let color = "text-steel";
                  if (log.includes("[VERIFIED]") || log.includes("SUCCESS") || log.includes("established")) color = "text-emerald-400 font-semibold";
                  if (log.includes("[Browser Test]") || log.includes("[Browser Ping]")) color = "text-brand-blue";
                  if (log.includes("Status:")) color = "text-amber-300 font-medium";
                  if (log.includes("Error:") || log.includes("failed:")) color = "text-rose-400 font-medium";
                  return (
                    <div key={idx} className="flex gap-2">
                      <span className="text-charcoal select-none">~</span>
                      <span className={`${color} break-all`}>{log}</span>
                    </div>
                  );
                })}
                {terminalState === "listening" && (
                  <div className="flex gap-2 items-center text-steel">
                    <span className="text-charcoal select-none">~</span>
                    <span>Listening for incoming connections...</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end items-center pt-2">
              <div className="flex flex-wrap gap-2.5">
                <Button
                  variant="outline"
                  onClick={triggerMockPing}
                  disabled={sendingTestPing || terminalState === "success"}
                  className="min-h-[44px] font-semibold text-xs flex items-center gap-2"
                >
                  {sendingTestPing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    "Send Test Ping"
                  )}
                </Button>
                <Button
                  variant="brand"
                  onClick={async () => {
                    const status = await getAffiliateStatus();
                    if (status.is_affiliate_verified) {
                      setSaasStep(4);
                    } else {
                      toast({
                        title: "Verification Pending",
                        description: "No verification payload detected yet. Run the cURL command or click Send Test Ping.",
                        variant: "destructive"
                      });
                    }
                  }}
                  className="min-h-[44px] font-semibold flex items-center gap-1 text-sm"
                >
                  Check Status
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </Step>

        <Step>
          <div className="space-y-6 text-center py-6">
            <CheckCircle className="w-16 h-16 mx-auto text-emerald-600 mb-4" />
            <h3 className="font-display font-bold text-ink text-xl">Integration Verified!</h3>
            <p className="text-slate text-xs max-w-md mx-auto leading-relaxed">
              Your SaaS subscription tracking is now fully active. We successfully received the test conversion webhook. You can now launch campaigns and map products to your partners.
            </p>

            <div className="flex justify-end items-center pt-4">
              <Button variant="brand" onClick={onOnboardingCompleted} className="min-h-[44px] font-semibold text-sm">
                Go to Campaigns Workspace
              </Button>
            </div>
          </div>
        </Step>
      </Stepper>
    );
  }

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
                        <ClipboardCopy className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-charcoal">Webhook Endpoint URL</span>
                    <div className="border border-black/10 rounded-xl p-3 bg-[#fafafb] text-ink font-mono text-xs flex justify-between items-center">
                      <span className="truncate mr-4">{customCredentials.webhook_url}</span>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => copyToClipboard(customCredentials.webhook_url, "Webhook URL")}>
                        <ClipboardCopy className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-charcoal">Webhook Signature Secret</span>
                    <div className="border border-black/10 rounded-xl p-3 bg-[#fafafb] text-ink font-mono text-xs flex justify-between items-center">
                      <span className="truncate mr-4">{customCredentials.webhook_secret}</span>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => copyToClipboard(customCredentials.webhook_secret, "Webhook Secret")}>
                        <ClipboardCopy className="w-3.5 h-3.5" />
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
