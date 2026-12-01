import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { getTransactions, getWalletBalance, Transaction as ApiTransaction } from '@/lib/api';
import { Loader2, Wallet, ArrowDown, ArrowUp, Clock } from 'lucide-react';
import CreatorLayout from '@/layouts/CreatorLayout';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PortalPageHeader, MetricCell, StatusPill } from '@/components/ui/PortalPrimitives';

type Transaction = ApiTransaction;

interface CreatorStats {
  total_earned: number;
  total_withdrawn: number;
  pending_withdrawals: number;
  wallet_balance: number;
}

export default function CreatorWithdrawals() {
  const { toast } = useToast();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [stats, setStats] = useState<CreatorStats>({
    total_earned: 0,
    total_withdrawn: 0,
    pending_withdrawals: 0,
    wallet_balance: 0,
  });
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<'all' | 'earning' | 'withdrawal' | 'pending_withdrawal'>('all');

  const loadCreatorData = async (isInitialLoad = false) => {
    try {
      if (isInitialLoad) setLoading(true);
      const creatorId = Number(localStorage.getItem("user_id"));
      if (!creatorId) {
        if (isInitialLoad) toast({ title: "Authentication Error", description: "Could not find user ID.", variant: "destructive" });
        return;
      }

      const [transactionRes, balanceRes] = await Promise.all([
        getTransactions('creator', creatorId, undefined, undefined, undefined, 100),
        getWalletBalance()
      ]);
      
      const newTransactions = transactionRes?.transactions || [];
      
      if (JSON.stringify(newTransactions) !== JSON.stringify(transactions)) {
        setTransactions(newTransactions);

        const totalEarned = newTransactions.filter(t => t.type === 'earning' && t.status === 'success').reduce((sum, t) => sum + t.amount, 0);
        const totalWithdrawn = newTransactions.filter(t => t.type === 'withdrawal' && t.status === 'success').reduce((sum, t) => sum + t.amount, 0);
        const pendingWithdrawals = newTransactions.filter(t => t.type === 'withdrawal' && t.status === 'pending').reduce((sum, t) => sum + t.amount, 0);

        setStats({
          total_earned: totalEarned,
          total_withdrawn: totalWithdrawn,
          pending_withdrawals: pendingWithdrawals,
          wallet_balance: balanceRes.balance,
        });
      }
    } catch (error: any) {
      if (isInitialLoad) {
        toast({
          title: 'Error',
          description: error.message || 'Failed to load transaction history',
          variant: 'destructive',
        });
      }
    } finally {
      if (isInitialLoad) setLoading(false);
    }
  };

  useEffect(() => {
    loadCreatorData(true);
  }, []);

  useEffect(() => {
    const hasPending = transactions.some(t => t.type === 'withdrawal' && t.status === 'pending');
    if (hasPending) {
      const intervalId = setInterval(() => {
        loadCreatorData(false);
      }, 15000);
      return () => clearInterval(intervalId);
    }
  }, [transactions]);

  useEffect(() => {
    if (typeFilter === 'all') {
      setFilteredTransactions(transactions);
    } else if (typeFilter === 'pending_withdrawal') {
      setFilteredTransactions(
        transactions.filter(t => t.type === 'withdrawal' && t.status === 'pending')
      );
    } else {
      setFilteredTransactions(transactions.filter(t => t.type === typeFilter));
    }
  }, [typeFilter, transactions]);

  const getTransactionIcon = (type: string) => {
    switch (type) {
      case 'earning':
        return (
          <div className="size-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <ArrowDown className="h-4 w-4" />
          </div>
        );
      case 'withdrawal':
        return (
          <div className="size-9 rounded-xl bg-cobalt/[0.08] text-cobalt border border-cobalt/20 flex items-center justify-center shrink-0">
            <ArrowUp className="h-4 w-4" />
          </div>
        );
      default:
        return (
          <div className="size-9 rounded-xl bg-well text-ink border border-black/[0.08] flex items-center justify-center shrink-0">
            <Wallet className="h-4 w-4" />
          </div>
        );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <StatusPill tone="success" showDot>Success</StatusPill>;
      case 'pending':
        return <StatusPill tone="warning" showDot>Pending</StatusPill>;
      case 'failed':
        return <StatusPill tone="danger" showDot>Failed</StatusPill>;
      default:
        return <StatusPill tone="neutral">{status}</StatusPill>;
    }
  };

  if (loading) {
    return (
      <CreatorLayout>
        <div className="flex flex-col items-center justify-center h-64 gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-cobalt" />
          <p className="font-mono text-xs uppercase tracking-wider text-steel">Loading ledger...</p>
        </div>
      </CreatorLayout>
    );
  }
  
  return (
    <CreatorLayout>
      <div className="space-y-6 w-full flex flex-col">
        <PortalPageHeader
          eyebrow="WALLET LEDGER"
          title="Transaction"
          highlighted="History"
          accent="creator"
          subtitle="Track your past campaign credits, UPI withdrawals, and settlement statuses."
        />

        {/* 4-Card Standardized Metrics Ribbon */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <MetricCell
            label="Available Balance"
            value={`₹${stats.wallet_balance.toFixed(2)}`}
            sublabel="Ready for payout"
            valueClassName="text-ink"
          />
          <MetricCell
            label="Total Earned"
            value={`₹${stats.total_earned.toFixed(2)}`}
            sublabel="Lifetime credits"
            valueClassName="text-emerald-600"
          />
          <MetricCell
            label="Total Withdrawn"
            value={`₹${stats.total_withdrawn.toFixed(2)}`}
            sublabel="Disbursed to UPI/Bank"
            valueClassName="text-cobalt"
          />
          <MetricCell
            label="Pending Clearances"
            value={`₹${stats.pending_withdrawals.toFixed(2)}`}
            sublabel="In review"
            valueClassName="text-amber-700"
          />
        </div>

        {/* Ledger Container */}
        <Card className="flex flex-col bg-white border border-black/[0.08] rounded-2xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.08] px-4 sm:px-6 py-4 bg-well">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-ink">All Movements</h2>
              <p className="font-helvetica text-xs text-slate">Verified credits and payout transfers.</p>
            </div>
            <Select value={typeFilter} onValueChange={(value) => setTypeFilter(value as any)}>
              <SelectTrigger className="w-full sm:w-[190px] bg-white border-black/15 rounded-xl font-helvetica text-xs font-semibold text-ink min-h-[44px]">
                <SelectValue placeholder="Filter transactions" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-black/10 shadow-lg">
                <SelectItem value="all">All Transactions</SelectItem>
                <SelectItem value="earning">Earnings Only</SelectItem>
                <SelectItem value="withdrawal">Withdrawals Only</SelectItem>
                <SelectItem value="pending_withdrawal">Pending Only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="p-3 sm:p-4 space-y-2.5">
            {filteredTransactions.length === 0 ? (
              <div className="text-center py-16 text-steel">
                <Wallet className="h-9 w-9 text-black/20 mx-auto mb-2" />
                <p className="font-display font-bold text-sm text-ink">No transactions found</p>
                <p className="font-helvetica text-xs text-slate mt-0.5">Transactions matching this filter will appear here.</p>
              </div>
            ) : (
              filteredTransactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-3 p-3.5 border border-black/[0.06] bg-well hover:bg-black/[0.04] rounded-xl transition-colors duration-150">
                  <div className="flex items-center gap-3 min-w-0">
                    {getTransactionIcon(tx.type)}
                    <div className="min-w-0">
                      <p className="font-helvetica font-semibold text-xs sm:text-sm text-ink truncate">
                        {tx.description || tx.type.charAt(0).toUpperCase() + tx.type.slice(1)}
                      </p>
                      <p className="font-mono text-[10.5px] text-steel mt-0.5 truncate">
                        {new Date(tx.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1 shrink-0">
                    <p className={`font-mono font-bold tabular-nums text-xs sm:text-sm ${tx.type === 'earning' ? 'text-emerald-600' : 'text-ink'}`}>
                      {tx.type === 'earning' ? '+' : '-'} ₹{tx.amount.toFixed(2)}
                    </p>
                    {getStatusBadge(tx.status)}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </CreatorLayout>
  );
}
