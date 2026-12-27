import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { StatusPill } from "@/components/ui/PortalPrimitives";
import { Loader2 } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  CheckmarkCircle02Icon,
  CreditCardIcon,
  FlashIcon,
  LinkSquare02Icon,
  QrCodeIcon,
  Shield01Icon,
} from "@hugeicons/core-free-icons";
import { CopyIcon } from "@/components/ui/morphing-icons";
import { useReceipt } from "@/components/ui/copy-check";
import { createDepositOrder, getVirtualAccount, verifyDeposit, VirtualAccountResponse } from "@/lib/api";
import { openOnrampWidget } from "@/utils/payments/onramp";
import { useToast } from "@/hooks/use-toast";

export interface AddFundsProps {
  onSuccess?: (newBalance?: number) => void;
}

const AddFunds: React.FC<AddFundsProps> = ({ onSuccess }) => {
  const [amount, setAmount] = useState<string>("10000");
  const [loading, setLoading] = useState(false);
  const [vaDetails, setVaDetails] = useState<VirtualAccountResponse | null>(null);
  const [walletAddress, setWalletAddress] = useState<string>("");
  const [cryptoOpen, setCryptoOpen] = useState(false);
  const settledOrderRef = useRef<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchVirtualAccount();
    const storedWallet = localStorage.getItem("wallet_address") || "";
    setWalletAddress(storedWallet);
  }, []);

  const fetchVirtualAccount = async () => {
    try {
      const data = await getVirtualAccount();
      setVaDetails(data);
      if (data?.account_number && data.account_number.startsWith("0x")) {
        setWalletAddress(data.account_number);
      }
    } catch (err) {
      console.error("Failed to load account details", err);
    }
  };

  const handleDeposit = async () => {
    const value = parseFloat(amount);
    if (!value || value < 100) {
      toast({
        title: "Minimum Deposit",
        description: "Minimum deposit is ₹100 for instant UPI settlement.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const orderData = await createDepositOrder(value);

      // Launch Onramp.money widget with Option B Zero-Fee model
      openOnrampWidget({
        appId: orderData?.params?.appId || import.meta.env.VITE_ONRAMP_APP_ID || "2695737",
        walletAddress: orderData?.destination_wallet || walletAddress || "0x0000000000000000000000000000000000000000",
        fiatAmount: value,
        fiatType: 1, // INR
        coinCode: orderData?.coin_code || "usdc",
        network: orderData?.network || "base",
        paymentMethod: 1, // UPI
        sandbox: orderData?.is_sandbox ?? (orderData?.params?.sandbox ?? (!import.meta.env.PROD || import.meta.env.VITE_ONRAMP_ENV !== "production")),
        widgetUrl: orderData?.widget_url,
        onSuccess: async (eventData: any) => {
          try {
            const orderId = eventData?.orderId || orderData?.order_id;
            if (settledOrderRef.current === orderId) return;
            settledOrderRef.current = orderId;

            const verifyRes = await verifyDeposit({
              gateway: "onramp",
              order_id: orderId,
              amount: value,
            });
            toast({
              title: "Deposit Completed!",
              description: `₹${value.toLocaleString("en-IN")} credited with ₹0 platform fee. New balance: ₹${verifyRes.new_balance?.toLocaleString("en-IN")}`,
              className: "bg-emerald-50 border-emerald-500/25 text-emerald-900",
            });
            setLoading(false);
            onSuccess?.(verifyRes.new_balance);
          } catch (e: any) {
            toast({ title: "Settlement Notice", description: e.message || "Deposit is being confirmed in background." });
          }
        },
        onClose: () => {
          setLoading(false);
        },
      });

      // In sandbox / simulated dev, auto-verify for smooth testing
      if (orderData?.simulated || !import.meta.env.PROD) {
        setTimeout(async () => {
          if (settledOrderRef.current === orderData.order_id) {
            setLoading(false);
            return;
          }
          try {
            settledOrderRef.current = orderData.order_id;
            const verifyRes = await verifyDeposit({
              gateway: "onramp",
              order_id: orderData.order_id,
              amount: value,
            });
            toast({
              title: "Sandbox Deposit Settled",
              description: `₹${value.toLocaleString("en-IN")} credited to your campaign wallet balance.`,
              className: "bg-emerald-50 border-emerald-500/25 text-emerald-900",
            });
            setLoading(false);
            onSuccess?.(verifyRes.new_balance);
          } catch {
            setLoading(false);
          }
        }, 3000);
      }
    } catch (err: any) {
      toast({ title: "Deposit Error", description: err.message, variant: "destructive" });
      setLoading(false);
    }
  };

  const [copiedAddress, showCopiedAddress] = useReceipt();

  const copyToClipboard = (text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showCopiedAddress();
    toast({ description: "Settlement address copied to clipboard" });
  };

  const displayWallet = walletAddress || vaDetails?.account_number || "";
  const parsedAmount = parseFloat(amount || "0");

  return (
    <div className="space-y-4 min-w-0 w-full">
      {/* PRIMARY RAIL: Zero-Fee Instant UPI Deposit */}
      <Card className="min-w-0 w-full bg-white border border-black/10 rounded-2xl shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden">
        <CardHeader className="p-4 sm:p-5 pb-3 border-b border-black/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel mb-1">
                01 // INSTANT INR RAIL
              </p>
              <CardTitle className="font-display text-base sm:text-lg font-bold tracking-tight flex items-center gap-2 text-ink">
                <HugeiconsIcon icon={CreditCardIcon} size={18} strokeWidth={1.8} className="text-brand-blue shrink-0" aria-hidden="true" />
                <span>Instant UPI Deposit</span>
              </CardTitle>
            </div>
            <StatusPill tone="success">0% Platform Fee</StatusPill>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-5 space-y-4 min-w-0">
          <div className="space-y-1.5">
            <label
              htmlFor="add-funds-amount"
              className="block font-mono text-[10px] font-bold uppercase tracking-wider text-slate"
            >
              Deposit Amount (INR)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-bold text-steel text-base">
                ₹
              </span>
              <Input
                id="add-funds-amount"
                type="number"
                placeholder="10000"
                className="min-h-[44px] pl-8 font-mono font-bold text-base tabular-nums text-ink border-black/15 focus-visible:border-brand-blue"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[5000, 10000, 25000, 50000].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setAmount(val.toString())}
                className={`min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 rounded-xl border font-mono text-xs font-bold tabular-nums transition-colors duration-150 cursor-pointer ${
                  amount === val.toString()
                    ? "bg-brand-blue/10 border-brand-blue/40 text-brand-blue"
                    : "bg-black/[0.03] border-black/[0.08] text-charcoal hover:border-brand-blue/35 hover:text-brand-blue"
                }`}
              >
                +₹{val.toLocaleString("en-IN")}
              </button>
            ))}
          </div>

          {/* Zero-Fee Treasury Guarantee */}
          <div className="p-3.5 rounded-xl bg-brand-blue/[0.05] border border-brand-blue/20 space-y-1">
            <div className="flex items-center gap-1.5 font-display text-xs font-bold text-ink">
              <HugeiconsIcon icon={FlashIcon} size={15} strokeWidth={1.8} className="text-brand-blue shrink-0" aria-hidden="true" />
              <span>Zero-Fee Treasury Guarantee</span>
            </div>
            <p className="font-helvetica text-xs text-slate leading-relaxed">
              WeScroll absorbs all onramp conversion fees. Your full deposit of{" "}
              <strong className="font-mono tabular-nums text-ink">
                ₹{Number.isFinite(parsedAmount) ? parsedAmount.toLocaleString("en-IN") : "0"}
              </strong>{" "}
              credits directly to your campaign vault.
            </p>
          </div>

          <Button
            variant="brand"
            className="w-full min-h-[44px] font-semibold"
            onClick={handleDeposit}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Launching UPI Checkout...</span>
              </>
            ) : (
              <span className="font-mono tabular-nums">
                Deposit ₹{Number.isFinite(parsedAmount) ? parsedAmount.toLocaleString("en-IN") : "0"} via UPI
              </span>
            )}
          </Button>

          <div className="flex flex-wrap items-center justify-center gap-1.5 font-mono text-[10px] text-steel text-center">
            <HugeiconsIcon icon={Shield01Icon} size={14} strokeWidth={1.8} className="text-emerald-700 shrink-0" aria-hidden="true" />
            <span>Supported rails: GPay, PhonePe, Paytm, BHIM UPI</span>
          </div>
        </CardContent>
      </Card>

      {/* SECONDARY RAIL (Progressive Disclosure): Direct Base L2 USDC Deposit */}
      <div className="w-full min-w-0 bg-white border border-black/10 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <button
          type="button"
          aria-expanded={cryptoOpen}
          onClick={() => setCryptoOpen((prev) => !prev)}
          className="w-full min-w-0 min-h-[48px] p-4 sm:px-5 flex items-center justify-between gap-3 text-left hover:bg-black/[0.02] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span className="p-2 rounded-lg bg-black/[0.04] border border-black/[0.06] text-ink shrink-0">
              <HugeiconsIcon icon={QrCodeIcon} size={16} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold text-ink leading-snug">
                Direct Base L2 USDC Transfer
              </p>
              <p className="font-helvetica text-xs text-slate leading-snug">
                Fund directly with on-chain USDC on Base
              </p>
            </div>
          </div>
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            size={16}
            strokeWidth={2}
            className={`text-slate shrink-0 transition-transform duration-300 [transition-timing-function:var(--ease-in-out)] ${
              cryptoOpen ? "rotate-180 text-ink" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        <div className="inline-drawer-grid" data-open={cryptoOpen ? "true" : "false"} aria-hidden={!cryptoOpen}>
          <div className="inline-drawer-inner">
            <div className="p-4 sm:px-5 pt-0 space-y-4 border-t border-black/[0.06]">
              <div className="rounded-xl bg-black/[0.03] border border-black/[0.08] p-3.5 space-y-2 mt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-steel">
                    Non-Custodial Base Address
                  </span>
                  <StatusPill tone="brand">Base Network</StatusPill>
                </div>
                <div className="flex justify-between items-center gap-2 pt-0.5">
                  <span className="font-mono text-xs font-bold text-ink break-all select-all min-w-0">
                    {displayWallet || "Loading settlement address..."}
                  </span>
                  <button
                    type="button"
                    disabled={!displayWallet}
                    onClick={() => copyToClipboard(displayWallet)}
                    className="min-h-[44px] min-w-[44px] sm:min-h-[34px] sm:min-w-[34px] flex items-center justify-center rounded-lg border border-black/10 bg-white hover:bg-black/[0.04] text-charcoal hover:text-ink transition-colors duration-150 shrink-0 disabled:opacity-40 cursor-pointer"
                    title="Copy address"
                    aria-label="Copy Base address"
                  >
                    <CopyIcon copied={copiedAddress} size={15} strokeWidth={1.8} className={copiedAddress ? "text-emerald-600" : undefined} />
                  </button>
                </div>
                {displayWallet && displayWallet.startsWith("0x") && (
                  <div className="pt-1">
                    <a
                      href={`https://sepolia.basescan.org/address/${displayWallet}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-brand-blue hover:underline min-h-[36px]"
                    >
                      View on BaseScan Explorer
                      <HugeiconsIcon icon={LinkSquare02Icon} size={12} strokeWidth={1.8} aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-black/[0.03] border border-black/[0.06] space-y-1.5">
                <p className="font-display text-xs font-bold text-ink">
                  Transfer Requirements
                </p>
                <ul className="font-helvetica text-xs text-slate space-y-1 list-disc pl-4 leading-relaxed">
                  <li>
                    Send only <strong className="text-ink">USDC</strong> on the{" "}
                    <strong className="text-ink">Base Network</strong>.
                  </li>
                  <li>Settlement credits to your INR balance at spot conversion rate.</li>
                </ul>
              </div>

              <div className="flex items-center gap-2 font-mono text-[11px] text-slate pb-1">
                <HugeiconsIcon icon={CheckmarkCircle02Icon} size={14} strokeWidth={1.8} className="text-emerald-700 shrink-0" aria-hidden="true" />
                <span>Secured by ERC-4337 Smart Account on Base.</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddFunds;