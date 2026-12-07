import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  getWalletBalance,
  getPayoutDetails,
  verifyPayoutDetails,
  savePayoutDetails,
  getWithdrawalHistory,
  creatorWithdraw,
  verifyPan,
  revertFailedWithdrawal,
  getCreatorVirtualAccount,
  getUserId,
  VirtualAccountResponse
} from '@/lib/api';
import { Loader2, Wallet, Send, Edit2, CheckCircle2, AlertCircle, RotateCcw, Copy, ShieldCheck, FileText, Percent, Lock, ExternalLink, ArrowRight } from 'lucide-react';
import { PortalPageHeader, ConfirmDialog } from '@/components/ui/PortalPrimitives';

import {
  CreditCard,
  CreditCardFlipper,
  CreditCardFront,
  CreditCardBack,
  CreditCardChip,
  CreditCardName,
} from '@/components/creator/creditCard';

import CreatorLayout from '@/layouts/CreatorLayout';
import GuestLockedView from '@/components/creator/GuestLockedView';

interface PayoutDetailsState {
  payout_method: 'upi' | 'bank' | null;
  upi_id?: string;
  bank_account?: string;
  ifsc?: string;
  account_holder_name?: string;
}

interface WithdrawalRecord {
  id: number;
  amount: number;
  status: 'pending' | 'success' | 'failed' | 'reverted';
  payout_method: 'upi' | 'bank';
  reference_id?: string;
  utr?: string;
  created_at: string;
  type: string;
}

export default function CreatorWallet() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'payout-details' ? 'payout-details' : 'withdraw';
  const [activeTab, setActiveTab] = useState<'withdraw' | 'payout-details'>(initialTab);
  
  // State management
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [payoutDetails, setPayoutDetails] = useState<PayoutDetailsState>({ payout_method: null });
  const [virtualAccount, setVirtualAccount] = useState<VirtualAccountResponse | null>(null);
  const [editingPayoutDetails, setEditingPayoutDetails] = useState(false);
  const [verifiedPayoutDetails, setVerifiedPayoutDetails] = useState(false);
  const [creatorDisplayName, setCreatorDisplayName] = useState('Creator');
  
  // Payout details form state
  const [payoutMethod, setPayoutMethod] = useState<'upi' | 'bank'>('upi');
  const [upiId, setUpiId] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  
  // JIT Withdrawal & Tax States
  const [withdrawalAmount, setWithdrawalAmount] = useState('');
  const [panInput, setPanInput] = useState('');
  const [panVerified, setPanVerified] = useState(false);
  const [verifyingPan, setVerifyingPan] = useState(false);
  const [withdrawalLoading, setWithdrawalLoading] = useState(false);
  const [showWithdrawalConfirm, setShowWithdrawalConfirm] = useState(false);
  const [showPanModal, setShowPanModal] = useState(false);
  const [withdrawalHistory, setWithdrawalHistory] = useState<WithdrawalRecord[]>([]);
  const [revertingId, setRevertingId] = useState<number | null>(null);
  const [confirmRevertId, setConfirmRevertId] = useState<number | null>(null);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'payout-details' || tabParam === 'withdraw') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabChange = (nextTab: string) => {
    const normalized = nextTab === 'payout-details' ? 'payout-details' : 'withdraw';
    setActiveTab(normalized);
    const next = new URLSearchParams(searchParams);
    if (normalized === 'withdraw') {
      next.delete('tab');
    } else {
      next.set('tab', normalized);
    }
    setSearchParams(next, { replace: true });
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied!',
      description: `${label} copied to clipboard`,
    });
  };
  
  const loadWalletData = async (isInitialLoad = false) => {
    if (!getUserId()) {
      setLoading(false);
      return;
    }
    try {
      if (isInitialLoad) setLoading(true);
      
      const [balanceRes, payoutRes, historyRes, vaRes] = await Promise.all([
        getWalletBalance(),
        getPayoutDetails(),
        getWithdrawalHistory(undefined, 10),
        getCreatorVirtualAccount().catch(() => null)
      ]);
      
      setWalletBalance(balanceRes.balance);
      if (vaRes) {
        setVirtualAccount(vaRes);
      }

      // Only update state if data has actually changed to prevent unnecessary re-renders
      if (JSON.stringify(payoutRes) !== JSON.stringify(payoutDetails)) {
        setPayoutDetails(payoutRes);
      }
      if (JSON.stringify(historyRes.withdrawals) !== JSON.stringify(withdrawalHistory)) {
        setWithdrawalHistory(historyRes.withdrawals);
      }

      // Handle verification and edit mode based on the new payout details
      if (payoutRes.payout_method) {
        try {
          const verifyRes = await verifyPayoutDetails();
          setVerifiedPayoutDetails(verifyRes.verified);
        } catch (err) {
          setVerifiedPayoutDetails(false);
        }
      } else {
        if (isInitialLoad) {
          setEditingPayoutDetails(true);
        }
      }
      
    } catch (error: any) {
      if (isInitialLoad) {
        toast({
          title: 'Error',
          description: error.message || 'Failed to load wallet data',
          variant: 'destructive'
        });
      } else {
        console.error("Polling Error in Wallet:", error);
      }
    } finally {
      if (isInitialLoad) setLoading(false);
    }
  };

  // Initial load effect
  useEffect(() => {
    loadWalletData(true);
  }, []);

  // Polling effect for pending withdrawals
  useEffect(() => {
    const hasPending = withdrawalHistory.some(w => w.status === 'pending');
    if (hasPending) {
      const intervalId = setInterval(() => {
        console.log("Polling for withdrawal status updates in Wallet...");
        loadWalletData(false); // Pass false for background refresh
      }, 15000); // Poll every 15 seconds
      return () => clearInterval(intervalId); // Cleanup on unmount or when data changes
    }
  }, [withdrawalHistory]); // Dependency on withdrawalHistory to re-evaluate polling

  useEffect(() => {
    if (payoutDetails.account_holder_name) {
      setCreatorDisplayName(payoutDetails.account_holder_name);
      return;
    }
    if (typeof window !== 'undefined') {
      const storedName = localStorage.getItem('creator_name');
      if (storedName) {
        setCreatorDisplayName(storedName);
      }
    }
  }, [payoutDetails.account_holder_name]);

  const maskAccountNumber = (account?: string | null) => {
    if (!account) return 'Account not added';
    const visible = account.slice(-4);
    return `${'•'.repeat(Math.max(account.length - 4, 4))}${visible}`;
  };

  const payoutMethodLabel = payoutDetails.payout_method === 'upi'
    ? 'UPI'
    : payoutDetails.payout_method === 'bank'
      ? 'Net B.'
      : 'Add Method';

  const hasSavedPayoutMethod = Boolean(
    (payoutDetails.payout_method === 'upi' && payoutDetails.upi_id?.trim()) ||
    (payoutDetails.payout_method === 'bank' && payoutDetails.bank_account?.trim())
  );
  
  const handleSavePayoutDetails = async () => {
    try {
      // Validation
      if (payoutMethod === 'upi') {
        if (!upiId || !upiId.includes('@')) {
          toast({
            title: 'Invalid UPI',
            description: 'Please enter a valid UPI ID (e.g., user@okhdfcbank)',
            variant: 'destructive'
          });
          return;
        }
      } else {
        if (!bankAccount || bankAccount.length < 9) {
          toast({
            title: 'Invalid Account',
            description: 'Bank account number must be at least 9 digits',
            variant: 'destructive'
          });
          return;
        }
        if (!ifsc || ifsc.length !== 11) {
          toast({
            title: 'Invalid IFSC',
            description: 'IFSC code must be 11 characters',
            variant: 'destructive'
          });
          return;
        }
        if (!accountHolderName) {
          toast({
            title: 'Missing Name',
            description: 'Please enter account holder name',
            variant: 'destructive'
          });
          return;
        }
      }
      
      setWithdrawalLoading(true);
      
      const response = await savePayoutDetails(payoutMethod, {
        upi_id: payoutMethod === 'upi' ? upiId : undefined,
        bank_account: payoutMethod === 'bank' ? bankAccount : undefined,
        ifsc: payoutMethod === 'bank' ? ifsc : undefined,
        account_holder_name: payoutMethod === 'bank' ? accountHolderName : undefined
      });
      
      setPayoutDetails(response);
      setEditingPayoutDetails(false);
      setVerifiedPayoutDetails(true);
      
      toast({
        title: 'Success',
        description: `${payoutMethod.toUpperCase()} details saved successfully`,
      });
      
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save payout details',
        variant: 'destructive'
      });
    } finally {
      setWithdrawalLoading(false);
    }
  };

  const handleRevertWithdrawal = (transactionId: number) => {
    setConfirmRevertId(transactionId);
  };

  const executeRevertWithdrawal = async () => {
    if (confirmRevertId === null) return;
    const transactionId = confirmRevertId;
    setConfirmRevertId(null);
    try {
      setRevertingId(transactionId);
      const response = await revertFailedWithdrawal(transactionId);
      await loadWalletData(true); // Refresh wallet data
      toast({
        title: 'Success',
        description: `Failed withdrawal reverted successfully. Your new balance is ₹${response.new_balance.toFixed(2)}.`,
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to revert transaction.',
        variant: 'destructive',
      });
    } finally {
      setRevertingId(null);
    }
  };

  const handleVerifyPan = async () => {
    const clean = panInput.trim().toUpperCase();
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(clean)) {
      toast({
        title: "Invalid PAN Format",
        description: "Please enter a valid 10-character alphanumeric PAN (e.g. ABCDE1234F).",
        variant: "destructive",
      });
      return;
    }

    setVerifyingPan(true);
    try {
      await verifyPan(clean);
      setPanVerified(true);
      toast({
        title: "PAN Successfully Verified!",
        description: "Standard 1% TDS applied. You will now keep 19% extra on all your earnings!",
        className: "bg-emerald-50 border-emerald-200 text-emerald-900",
      });
    } catch (e: any) {
      toast({
        title: "PAN Verification Failed",
        description: e.message || "Failed to verify PAN.",
        variant: "destructive",
      });
    } finally {
      setVerifyingPan(false);
    }
  };

  const handleWithdrawAmount = async () => {
    try {
      const amount = parseFloat(withdrawalAmount);
      if (!amount || amount <= 0) {
        toast({
          title: 'Invalid Amount',
          description: 'Please enter a valid amount',
          variant: 'destructive'
        });
        return;
      }
      
      if (amount > walletBalance) {
        toast({
          title: 'Insufficient Balance',
          description: `You only have ₹${walletBalance.toFixed(2)} available`,
          variant: 'destructive'
        });
        return;
      }
      
      if (!hasSavedPayoutMethod) {
        setShowWithdrawalConfirm(false);
        handleTabChange('payout-details');
        toast({
          title: 'Payout Details Required',
          description: 'Please add your UPI ID or bank account in Payout Details before withdrawing.',
          variant: 'destructive',
        });
        return;
      }

      const activeMethod = payoutDetails.payout_method === 'bank' ? 'bank' : 'upi';
      const targetUpi = (payoutDetails.upi_id || '').trim();
      if (activeMethod === 'upi' && (!targetUpi || !targetUpi.includes('@'))) {
        setShowWithdrawalConfirm(false);
        handleTabChange('payout-details');
        toast({
          title: 'Missing UPI ID',
          description: 'Please save a valid UPI ID in Payout Details to receive payouts.',
          variant: 'destructive',
        });
        return;
      }

      setWithdrawalLoading(true);

      const response = activeMethod === 'upi'
        ? await creatorWithdraw(
            amount,
            'upi',
            targetUpi,
            panVerified ? panInput : undefined,
          )
        : await creatorWithdraw(
            amount,
            'bank',
            undefined,
            panVerified ? panInput : undefined,
            payoutDetails.bank_account || undefined,
            payoutDetails.ifsc || undefined,
          );

      setWithdrawalAmount('');
      setShowWithdrawalConfirm(false);

      // Reload wallet data
      await loadWalletData(true);

      const destinationSummary = activeMethod === 'upi'
        ? `UPI (${targetUpi})`
        : `Bank (${maskAccountNumber(payoutDetails.bank_account)})`;

      toast({
        title: 'Instant Payout Disbursed!',
        description: `Net ₹${response.net_amount || amount} transferred via ${destinationSummary}. TDS: ₹${response.tds_amount || 0} (${response.tds_section || '194S'}).`,
        className: "bg-emerald-50 border-emerald-200 text-emerald-900",
      });
      
    } catch (error: any) {
      toast({
        title: 'Withdrawal Notice',
        description: error.message || 'Withdrawal failed',
        variant: 'destructive'
      });
    } finally {
      setWithdrawalLoading(false);
    }
  };

  if (!getUserId()) {
    return (
      <CreatorLayout>
        <GuestLockedView
          title="Creator Financial Vault"
          description="Connect your account to check your balance, claim campaign payouts, and withdraw directly to your UPI ID."
          returnUrl="/creator/wallet"
          icon={<Wallet className="w-7 h-7 text-ink" />}
        />
      </CreatorLayout>
    );
  }

  if (loading) {
    return (
      <CreatorLayout>
        <div className="flex items-center justify-center h-64 rounded-2xl border border-black/10 bg-white">
          <div className="text-slate font-mono text-xs uppercase tracking-wider flex items-center gap-2.5">
            <Loader2 className="h-5 w-5 animate-spin text-cobalt" />
            Loading Wallet Vault...
          </div>
        </div>
      </CreatorLayout>
    );
  }

  const parsedAmount = parseFloat(withdrawalAmount) || 0;
  const tdsRate = panVerified ? 0.01 : 0.20;
  const tdsAmount = parsedAmount * tdsRate;
  const netPayoutAmount = Math.max(0, parsedAmount - tdsAmount);
  const failedWithdrawals = withdrawalHistory.filter((w) => w.status === 'failed');

  return (
    <CreatorLayout>
      <div className="max-w-3xl mx-auto w-full space-y-5">
        <PortalPageHeader
          eyebrow="01 // CREATOR VAULT"
          title="Creator"
          highlighted="Wallet"
          accent="creator"
          subtitle="Manage earnings, payout rails, and instant UPI withdrawals."
        />

        {/* Top Section: Interactive Creator Card */}
        <div className="w-full flex flex-col items-center pt-1">
          <CreditCard className="w-full max-w-[380px] sm:max-w-[400px] mx-auto aspect-[8560/5398]">
            <CreditCardFlipper
              className="relative rounded-2xl h-full w-full"
              style={{ transformStyle: 'preserve-3d' }}
            >
              <CreditCardFront
                safeArea={18}
                className="h-full w-full rounded-2xl overflow-hidden bg-gradient-to-br from-white via-[#f7f7fa] to-[#ebebf0] text-ink border border-black/15 shadow-[0_12px_32px_-8px_rgba(14,14,17,0.08)]"
              >
                <div className="flex h-full flex-col justify-between relative z-10">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-1.5 font-display font-bold tracking-[0.25em] text-sm text-ink lowercase">
                      <span>sellr</span>
                      <span className="size-1.5 rounded-full bg-cobalt inline-block" />
                    </div>
                    <span className="bg-creator-pink/25 px-2.5 py-0.5 rounded-md font-mono text-[9px] font-bold tracking-widest text-ink-deep border border-creator-pink/50">
                      CREATOR CARD
                    </span>
                  </div>

                  <div className="flex items-center gap-3 my-auto">
                    <CreditCardChip className="relative top-auto left-auto translate-y-0 w-10 h-7" />
                    <svg className="w-5 h-5 text-steel rotate-90 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M12 2a10 10 0 0 1 10 10" />
                      <path d="M12 6a6 6 0 0 1 6 6" />
                      <path d="M12 10a2 2 0 0 1 2 2" />
                    </svg>
                  </div>

                  <div className="flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[9px] font-mono uppercase tracking-widest text-steel mb-0.5">Cardholder</p>
                      <CreditCardName className="text-base sm:text-lg font-bold tracking-wide text-ink truncate">
                        {creatorDisplayName}
                      </CreditCardName>
                    </div>
                    <span className="bg-ink text-white font-mono text-xs font-bold px-2.5 py-1 rounded-lg shrink-0">
                      ₹{walletBalance.toFixed(2)}
                    </span>
                  </div>
                </div>
              </CreditCardFront>

              <CreditCardBack
                safeArea={0}
                className="h-full w-full rounded-2xl overflow-hidden bg-gradient-to-br from-white via-[#f7f7fa] to-[#ebebf0] text-ink border border-black/15 shadow-[0_12px_32px_-8px_rgba(14,14,17,0.08)]"
              >
                <div className="flex h-full flex-col justify-between relative z-10">
                  <div className="h-9 w-full bg-black/[0.08] border-y border-black/10 mt-3 sm:mt-4" />

                  <div className="px-5 text-center my-auto">
                    <p className="text-[10px] uppercase font-mono tracking-[0.2em] text-cobalt font-bold">Available Balance</p>
                    <p className="text-2xl sm:text-3xl font-mono font-bold tabular-nums tracking-tight text-ink mt-0.5">
                      ₹{walletBalance.toFixed(2)}
                    </p>
                  </div>

                  <div className="px-4 pb-3.5 sm:pb-4">
                    <div className="bg-white/80 border border-black/10 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs">
                      {payoutDetails.payout_method === 'upi' && payoutDetails.upi_id ? (
                        <>
                          <span className="text-[10px] font-mono uppercase tracking-widest text-steel shrink-0">UPI Dest</span>
                          <span className="font-mono font-semibold text-ink text-[11px] truncate max-w-[180px]">{payoutDetails.upi_id}</span>
                        </>
                      ) : payoutDetails.payout_method === 'bank' && payoutDetails.bank_account ? (
                        <>
                          <span className="text-[10px] font-mono uppercase tracking-widest text-steel shrink-0">Bank Dest</span>
                          <span className="font-mono font-semibold text-ink text-[11px] truncate max-w-[180px]">{maskAccountNumber(payoutDetails.bank_account)} ({payoutDetails.ifsc || 'NEFT'})</span>
                        </>
                      ) : (
                        <span className="text-[11px] text-slate text-center w-full">Tap Payout Details below to link method</span>
                      )}
                    </div>
                  </div>
                </div>
              </CreditCardBack>
            </CreditCardFlipper>
          </CreditCard>
          <p className="text-center text-[11px] font-mono text-steel mt-2">
            Tap card to flip &bull; Active Rail: <span className="text-ink font-semibold">{payoutMethodLabel}</span>
          </p>
        </div>

        {/* Sticky Switch Section: Withdraw Funds | Payout Details */}
        <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
          <div className="sticky top-[3.5rem] md:top-0 z-30 bg-canvas/95 backdrop-blur-md py-2.5 -mx-4 px-4 sm:mx-0 sm:px-0">
            <TabsList className="grid w-full grid-cols-2 h-11 bg-white border border-black/10 p-1 rounded-xl shadow-xs">
              <TabsTrigger
                value="withdraw"
                className="text-xs sm:text-sm font-semibold rounded-lg transition-colors duration-150 data-[state=active]:bg-obsidian data-[state=active]:text-white"
              >
                Withdraw Funds
              </TabsTrigger>
              <TabsTrigger
                value="payout-details"
                className="text-xs sm:text-sm font-semibold rounded-lg transition-colors duration-150 data-[state=active]:bg-obsidian data-[state=active]:text-white"
              >
                Payout Details
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Section 1: Withdraw Funds (Focused solely on withdrawals) */}
          <TabsContent value="withdraw" className="mt-2 space-y-4">
            <Card className="overflow-hidden border-black/10">
              <CardHeader className="border-b border-black/10 py-3.5 px-5 flex flex-row items-center justify-between gap-2 space-y-0">
                <div>
                  <CardTitle className="font-display text-lg font-bold text-ink">Withdraw Funds</CardTitle>
                  <CardDescription className="text-xs text-slate">
                    Instant UPI payout to your linked destination.
                  </CardDescription>
                </div>
                <Link
                  to="/creator/withdrawals"
                  className="group inline-flex items-center gap-1 font-helvetica text-xs font-semibold text-cobalt hover:underline shrink-0"
                >
                  <span>Ledger</span>
                  <ArrowRight className="w-3.5 h-3.5 icon-action-nudge shrink-0" aria-hidden="true" />
                </Link>
              </CardHeader>

              <CardContent className="p-4 sm:p-5 space-y-4">
                {/* 1. Amount Input & Quick Presets */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <Label htmlFor="amount" className="font-semibold text-ink">Withdrawal Amount</Label>
                    <span className="text-slate">
                      Available: <strong className="font-mono text-ink tabular-nums">₹{walletBalance.toFixed(2)}</strong>
                    </span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-steel text-base">₹</span>
                    <Input
                      id="amount"
                      type="number"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={withdrawalAmount}
                      onChange={(e) => setWithdrawalAmount(e.target.value)}
                      step="100"
                      min="0"
                      max={walletBalance}
                      className="pl-8 bg-black/[0.02] border-black/10 focus:bg-white text-ink font-mono font-bold text-base rounded-xl h-11"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-1 flex-wrap">
                    {[500, 1000, 2500].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        disabled={preset > walletBalance}
                        onClick={() => setWithdrawalAmount(String(preset))}
                        className={`min-h-[38px] px-3 py-1.5 text-xs font-mono font-semibold rounded-lg border transition-colors duration-150 ${
                          preset > walletBalance
                            ? 'border-black/[0.06] bg-black/[0.02] text-steel/50 cursor-not-allowed'
                            : 'border-black/10 bg-white hover:bg-black/[0.03] text-ink cursor-pointer'
                        }`}
                      >
                        ₹{preset}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={walletBalance <= 0}
                      onClick={() => setWithdrawalAmount(String(Math.floor(walletBalance)))}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-mono font-bold rounded-lg border border-cobalt/25 bg-cobalt/[0.08] text-cobalt hover:bg-cobalt/15 transition-colors duration-150 disabled:opacity-40 cursor-pointer"
                    >
                      Max (₹{walletBalance.toFixed(0)})
                    </button>
                  </div>
                </div>

                {/* 2. Destination Summary (configured via Payout Details tab) */}
                {hasSavedPayoutMethod ? (
                  <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-black/10 bg-black/[0.02] text-xs">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-steel block">Destination</span>
                      <span className="font-mono font-semibold text-ink truncate block">
                        {payoutDetails.payout_method === 'upi'
                          ? payoutDetails.upi_id
                          : `${maskAccountNumber(payoutDetails.bank_account)} (${payoutDetails.ifsc || 'BANK'})`}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTabChange('payout-details')}
                      className="text-xs font-semibold text-cobalt hover:underline shrink-0 cursor-pointer"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 p-3 rounded-xl border border-amber-500/25 bg-amber-50/70 text-xs">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-amber-800 block">Destination</span>
                      <span className="font-semibold text-amber-950 block">
                        No payout method saved yet
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTabChange('payout-details')}
                      className="group inline-flex items-center gap-1 text-xs font-semibold text-cobalt hover:underline shrink-0 cursor-pointer"
                    >
                      <span>Add Payout Details</span>
                      <ArrowRight className="w-3.5 h-3.5 icon-action-nudge shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {/* 3. Clean TDS & Net Credit Summary */}
                <div className="p-3 rounded-xl border border-black/10 bg-well space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate">
                      TDS ({panVerified ? '1% Sec 194S' : '20% Sec 206AA'})
                    </span>
                    <div className="flex items-center gap-2">
                      {!panVerified && (
                        <button
                          type="button"
                          onClick={() => setShowPanModal(true)}
                          className="text-[11px] font-semibold text-cobalt hover:underline cursor-pointer"
                        >
                          Verify PAN (1%)
                        </button>
                      )}
                      <span className="font-mono text-rose-700 tabular-nums">-₹{tdsAmount.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between font-bold text-ink pt-1.5 border-t border-black/10">
                    <span>Net Credited</span>
                    <span className="font-mono text-emerald-700 text-sm tabular-nums">₹{netPayoutAmount.toFixed(2)}</span>
                  </div>
                </div>

                <Button
                  variant="creator"
                  onClick={() => {
                    if (!hasSavedPayoutMethod) {
                      toast({
                        title: 'Payout Details Required',
                        description: 'Add your UPI ID or bank account in Payout Details to withdraw funds.',
                        variant: 'destructive',
                      });
                      handleTabChange('payout-details');
                      return;
                    }
                    if (!panVerified) {
                      setShowPanModal(true);
                    } else {
                      setShowWithdrawalConfirm(true);
                    }
                  }}
                  disabled={!withdrawalAmount || parsedAmount <= 0 || parsedAmount > walletBalance}
                  className="w-full h-11 text-xs sm:text-sm"
                >
                  <Send className="h-4 w-4 mr-2" />
                  {!hasSavedPayoutMethod
                    ? 'Add Payout Details to Withdraw'
                    : panVerified
                      ? `Withdraw ₹${parsedAmount.toFixed(0)}`
                      : 'Verify PAN & Withdraw'}
                </Button>
              </CardContent>
            </Card>

            {/* Compact Recovery Action only when a failed withdrawal exists */}
            {failedWithdrawals.length > 0 && (
              <div className="p-3.5 rounded-2xl border border-rose-500/25 bg-rose-50/70 space-y-2">
                <p className="text-xs font-semibold text-rose-900">Failed Withdrawals Available to Revert</p>
                {failedWithdrawals.map((w) => (
                  <div key={w.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-rose-800">₹{w.amount.toFixed(2)}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={revertingId === w.id}
                      onClick={() => handleRevertWithdrawal(w.id)}
                      className="h-8 text-xs border-rose-300 bg-white text-rose-700 hover:bg-rose-50"
                    >
                      {revertingId === w.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                      ) : (
                        <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                      )}
                      Revert to Wallet
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Section 2: Payout Details (Focused solely on payout method & on-chain rail) */}
          <TabsContent value="payout-details" className="mt-2 space-y-4">
            <Card className="overflow-hidden border-black/10">
              <CardHeader className="border-b border-black/10 py-3.5 px-5">
                <CardTitle className="font-display text-lg font-bold text-ink">Payout Details</CardTitle>
                <CardDescription className="text-xs text-slate">
                  {payoutDetails.payout_method
                    ? `Current disbursement method: ${payoutDetails.payout_method.toUpperCase()}`
                    : 'Configure your UPI ID or bank account for disbursements.'}
                </CardDescription>
              </CardHeader>

              <CardContent className="p-4 sm:p-5 space-y-4">
                {!editingPayoutDetails ? (
                  <div className="space-y-4">
                    {payoutDetails.payout_method ? (
                      <>
                        <div className="flex items-center gap-2.5 p-3 bg-emerald-50 rounded-xl border border-emerald-500/25">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          <span className="text-emerald-800 font-semibold text-xs sm:text-sm">
                            {verifiedPayoutDetails ? 'Payout Method Verified & Active' : 'Payout Method Saved'}
                          </span>
                        </div>

                        {payoutDetails.payout_method === 'upi' ? (
                          <div className="p-3.5 bg-black/[0.03] border border-black/[0.06] rounded-xl">
                            <p className="text-[10px] font-mono uppercase tracking-wider text-steel font-bold mb-0.5">UPI ID</p>
                            <p className="text-sm sm:text-base font-bold text-ink font-mono break-all">{payoutDetails.upi_id}</p>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <div className="p-3.5 bg-black/[0.03] border border-black/[0.06] rounded-xl">
                              <p className="text-[10px] font-mono uppercase tracking-wider text-steel font-bold mb-0.5">Account Number</p>
                              <p className="text-sm sm:text-base font-bold text-ink font-mono">{payoutDetails.bank_account}</p>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <div className="p-3 bg-black/[0.03] border border-black/[0.06] rounded-xl">
                                <p className="text-[10px] font-mono uppercase tracking-wider text-steel font-bold mb-0.5">IFSC Code</p>
                                <p className="text-xs sm:text-sm font-bold text-ink font-mono">{payoutDetails.ifsc}</p>
                              </div>
                              <div className="p-3 bg-black/[0.03] border border-black/[0.06] rounded-xl">
                                <p className="text-[10px] font-mono uppercase tracking-wider text-steel font-bold mb-0.5">Account Holder</p>
                                <p className="text-xs sm:text-sm font-bold text-ink truncate">{payoutDetails.account_holder_name}</p>
                              </div>
                            </div>
                          </div>
                        )}

                        <Button
                          variant="outline"
                          className="w-full h-10 text-xs"
                          onClick={() => {
                            if (payoutDetails.payout_method === 'upi') {
                              setPayoutMethod('upi');
                              setUpiId(payoutDetails.upi_id || '');
                            } else if (payoutDetails.payout_method === 'bank') {
                              setPayoutMethod('bank');
                              setBankAccount(payoutDetails.bank_account || '');
                              setIfsc(payoutDetails.ifsc || '');
                              setAccountHolderName(payoutDetails.account_holder_name || '');
                            }
                            setEditingPayoutDetails(true);
                          }}
                        >
                          <Edit2 className="h-3.5 w-3.5 mr-2 text-steel" />
                          Update Payout Details
                        </Button>
                      </>
                    ) : (
                      <div className="p-5 bg-amber-50 rounded-xl border border-amber-500/25 text-center space-y-2.5">
                        <p className="text-amber-900 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2">
                          <AlertCircle className="h-4 w-4 text-amber-600" />
                          No payout method configured yet
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditingPayoutDetails(true)}
                          className="border-amber-500/30 bg-white hover:bg-amber-50 text-amber-900 text-xs h-10"
                        >
                          Add Payout Details
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex gap-2 p-1 bg-black/[0.04] rounded-xl border border-black/10 w-fit">
                      <button
                        type="button"
                        onClick={() => {
                          setPayoutMethod('upi');
                          setBankAccount('');
                          setIfsc('');
                          setAccountHolderName('');
                        }}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                          payoutMethod === 'upi'
                            ? 'bg-white text-ink border border-black/10 font-bold'
                            : 'text-slate hover:text-ink'
                        }`}
                      >
                        UPI ID
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPayoutMethod('bank');
                          setUpiId('');
                        }}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                          payoutMethod === 'bank'
                            ? 'bg-white text-ink border border-black/10 font-bold'
                            : 'text-slate hover:text-ink'
                        }`}
                      >
                        Bank Account
                      </button>
                    </div>

                    {payoutMethod === 'upi' ? (
                      <div className="space-y-1.5">
                        <Label htmlFor="upi-id" className="text-xs font-semibold text-ink">UPI ID</Label>
                        <Input
                          id="upi-id"
                          placeholder="yourname@okhdfcbank"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          className="bg-black/[0.02] border-black/10 focus:bg-white text-ink rounded-xl text-sm h-11 font-mono"
                        />
                        <p className="text-[11px] text-steel">Format: username@bankname (e.g. 9876543210@paytm)</p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="space-y-1.5">
                          <Label htmlFor="account" className="text-xs font-semibold text-ink">Bank Account Number</Label>
                          <Input
                            id="account"
                            inputMode="numeric"
                            placeholder="Enter 9-18 digit account number"
                            value={bankAccount}
                            onChange={(e) => setBankAccount(e.target.value)}
                            className="bg-black/[0.02] border-black/10 focus:bg-white text-ink rounded-xl text-sm h-11 font-mono"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="ifsc" className="text-xs font-semibold text-ink">IFSC Code</Label>
                          <Input
                            id="ifsc"
                            placeholder="HDFC0001234"
                            value={ifsc}
                            onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                            maxLength={11}
                            className="bg-black/[0.02] border-black/10 focus:bg-white text-ink rounded-xl text-sm h-11 uppercase font-mono"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="holder" className="text-xs font-semibold text-ink">Account Holder Name</Label>
                          <Input
                            id="holder"
                            placeholder="As registered with your bank"
                            value={accountHolderName}
                            onChange={(e) => setAccountHolderName(e.target.value)}
                            className="bg-black/[0.02] border-black/10 focus:bg-white text-ink rounded-xl text-sm h-11"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex gap-2.5 pt-2">
                      <Button
                        variant="ink"
                        onClick={handleSavePayoutDetails}
                        disabled={withdrawalLoading}
                        className="flex-1 h-10 text-xs"
                      >
                        {withdrawalLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          'Save Payout Details'
                        )}
                      </Button>
                      {payoutDetails.payout_method && (
                        <Button
                          variant="outline"
                          onClick={() => setEditingPayoutDetails(false)}
                          disabled={withdrawalLoading}
                          className="h-10 text-xs"
                        >
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {/* Compact Base L2 Smart Account reference row */}
                {virtualAccount?.account_number && (
                  <div className="pt-3 border-t border-black/10 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-steel block">
                        Base L2 Smart Account
                      </span>
                      <span className="font-mono text-xs text-ink truncate block">
                        {virtualAccount.account_number}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 text-steel hover:text-ink"
                        onClick={() => copyToClipboard(virtualAccount.account_number, 'Smart Account Address')}
                        title="Copy address"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      {virtualAccount.account_number.startsWith('0x') && (
                        <a
                          href={`https://sepolia.basescan.org/address/${virtualAccount.account_number}`}
                          target="_blank"
                          rel="noreferrer"
                          className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-cobalt hover:bg-cobalt/[0.08]"
                          title="View on BaseScan"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Withdrawal Confirmation Dialog */}
        <AlertDialog open={showWithdrawalConfirm} onOpenChange={setShowWithdrawalConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {payoutDetails.payout_method === 'bank'
                  ? 'Confirm Instant Bank Withdrawal'
                  : 'Confirm Instant UPI Withdrawal'}
              </AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-3 text-xs text-slate">
                  <p>
                    Please review your withdrawal breakdown before funds are disbursed to your linked payout method:
                  </p>
                  <div className="p-3 bg-black/[0.03] border border-black/10 rounded-xl space-y-1.5 font-mono">
                    <div className="flex justify-between">
                      <span className="text-steel">Requested Amount:</span>
                      <span className="font-bold text-ink tabular-nums">₹{parseFloat(withdrawalAmount || '0').toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-rose-700">
                      <span>TDS Deduction ({panVerified ? '1% Sec 194S' : '20% Sec 206AA'}):</span>
                      <span className="tabular-nums">-₹{(parseFloat(withdrawalAmount || '0') * (panVerified ? 0.01 : 0.20)).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-emerald-700 pt-1 border-t border-black/10 text-sm">
                      <span>
                        {payoutDetails.payout_method === 'bank' ? 'Net Transferred to Bank:' : 'Net Transferred to UPI:'}
                      </span>
                      <span className="tabular-nums">₹{(parseFloat(withdrawalAmount || '0') * (panVerified ? 0.99 : 0.80)).toFixed(2)}</span>
                    </div>
                    <div className="pt-1 text-[11px] text-slate font-sans break-all">
                      Destination:{' '}
                      <strong className="font-mono text-ink">
                        {payoutDetails.payout_method === 'bank'
                          ? `${maskAccountNumber(payoutDetails.bank_account)} (${payoutDetails.ifsc || 'BANK'})`
                          : payoutDetails.upi_id || 'Not configured'}
                      </strong>
                    </div>
                  </div>
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex gap-2 justify-end">
              <AlertDialogCancel disabled={withdrawalLoading}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction 
                onClick={handleWithdrawAmount}
                disabled={withdrawalLoading}
              >
                {withdrawalLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Confirm Withdrawal'
                )}
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>

        {/* Mandatory Educational First-Withdrawal PAN Dialog */}
        <Dialog open={showPanModal} onOpenChange={setShowPanModal}>
          <DialogContent className="bg-white border border-black/10 text-ink sm:max-w-lg">
            <DialogHeader>
              <div className="flex items-center gap-2 text-cobalt mb-1">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <DialogTitle className="text-lg font-bold font-display text-ink">
                  Statutory PAN Verification Required
                </DialogTitle>
              </div>
              <DialogDescription className="font-helvetica text-xs text-slate leading-relaxed">
                Prior to your first earnings withdrawal, Indian statutory tax law requires your Permanent Account Number (PAN).
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-1 text-xs text-slate">
              {/* Three Educational Pillars */}
              <div className="space-y-2.5 p-3 bg-well border border-black/[0.08] rounded-xl">
                <div className="flex items-start gap-2.5">
                  <FileText className="w-4 h-4 text-cobalt shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-ink text-xs">Quarterly Form 26Q Statutory Fulfillment:</strong>
                    <p className="text-[11px] text-slate mt-0.5 leading-relaxed">
                      Under Section 194S of the Indian Income Tax Act, sellr files quarterly Form 26Q returns with the Income Tax Department. Providing your PAN ensures all deducted TDS reflects directly in your official Annual Information Statement (AIS) / Form 26AS for tax refund/credit.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 pt-2 border-t border-black/10">
                  <Percent className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-ink text-xs">Save 19% Tax Immediately:</strong>
                    <p className="text-[11px] text-slate mt-0.5 leading-relaxed">
                      Providing your PAN locks in the standard <strong>1% TDS</strong> rate. Without a PAN, statutory Section 206AA penalizes withdrawals with a <strong>20% penalty deduction</strong>.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 pt-2 border-t border-black/10">
                  <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-ink text-xs">DPDP Act 2023 & AES-256 Storage:</strong>
                    <p className="text-[11px] text-slate mt-0.5 leading-relaxed">
                      Your PAN is never sold or shared with advertisers. It is hashed and encrypted at rest using AES-256 cryptographic standards, adhering strictly to Indian Digital Personal Data Protection Act sovereignty rules.
                    </p>
                  </div>
                </div>
              </div>

              {/* PAN Input Box */}
              <div className="space-y-2 pt-1">
                <Label htmlFor="mandatoryPanField" className="text-xs font-semibold text-ink">Enter Your 10-Character PAN</Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    id="mandatoryPanField"
                    placeholder="ABCDE1234F"
                    maxLength={10}
                    value={panInput}
                    onChange={(e) => setPanInput(e.target.value.toUpperCase())}
                    className="h-10 font-mono tracking-widest text-sm uppercase bg-white border-black/15"
                  />
                  <Button
                    type="button"
                    variant="creator"
                    disabled={verifyingPan || panInput.trim().length !== 10}
                    onClick={async () => {
                      await handleVerifyPan();
                      if (/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panInput.trim().toUpperCase())) {
                        setShowPanModal(false);
                        setShowWithdrawalConfirm(true);
                      }
                    }}
                    className="h-10 text-xs px-4 shrink-0"
                  >
                    {verifyingPan ? <Loader2 className="w-4 h-4 animate-spin" /> : "Verify & Unlock 1%"}
                  </Button>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setShowPanModal(false)} className="text-xs">
                Cancel
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <ConfirmDialog
          open={confirmRevertId !== null}
          onOpenChange={(open) => !open && setConfirmRevertId(null)}
          title="Revert Failed Withdrawal?"
          description="The requested withdrawal amount will be credited straight back to your sellr wallet balance."
          confirmLabel="Revert to Wallet"
          variant="destructive"
          onConfirm={executeRevertWithdrawal}
        />
      </div>
    </CreatorLayout>
  );
}
