import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/ui/PortalPrimitives";
import { Loader2 } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon, Refresh01Icon, Wallet01Icon } from "@hugeicons/core-free-icons";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import AddFunds from "../../pages/brand/AddFunds";
import { getBrandProfile, BrandProfile } from "@/lib/api";
import BrandProfileModal from "./BrandProfileModal";
import { useToast } from "@/hooks/use-toast";

interface WalletOverviewProps {
  balance: number;
  onRefresh: () => void;
}

const WalletOverview: React.FC<WalletOverviewProps> = ({ balance, onRefresh }) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false); // Only for profile check
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [brandProfile, setBrandProfile] = useState<BrandProfile | null>(null);
  const [showAddFundsDialog, setShowAddFundsDialog] = useState(false);

  const checkAndHandleProfile = async () => {
    try {
      const profile = await getBrandProfile();
      setBrandProfile(profile);
      if (!profile.username || !profile.phone) {
        setShowProfileModal(true);
        return false;
      }
      return true;
    } catch (error) {
      console.error("Failed to fetch brand profile", error);
      toast({
        title: "Error",
        description: "Failed to verify brand profile.",
        variant: "destructive",
      });
      return false;
    }
  };

  const handleAddFundsClick = async () => {
    if (loading) return;

    setLoading(true);
    try {
      const isProfileComplete = await checkAndHandleProfile();
      if (isProfileComplete) {
        setShowAddFundsDialog(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleProfileUpdated = () => {
    setShowProfileModal(false);
    onRefresh(); // Refresh balance after profile update
    checkAndHandleProfile().then((isComplete) => {
      if (isComplete) {
        setShowAddFundsDialog(true);
      }
    });
  };

  return (
    <div className="bg-[#f4f4f6] border border-black/[0.06] rounded-[20px] p-1.5 mb-5">
      <Card className="bg-white border border-black/[0.08] rounded-2xl text-ink shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          {/* Left: Balance Info */}
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="p-2.5 sm:p-3 rounded-xl bg-black/[0.03] border border-black/[0.06] text-ink shrink-0">
              <HugeiconsIcon icon={Wallet01Icon} size={22} strokeWidth={1.8} className="text-ink" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
                  Available Vault Funds
                </p>
                <StatusPill tone="success" showDot>
                  Escrow Ready
                </StatusPill>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="text-xl sm:text-2xl font-mono font-bold tabular-nums text-ink truncate">
                  ₹{balance.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </h2>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Refresh wallet balance"
                  className="min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] text-slate hover:text-ink hover:bg-black/[0.04] rounded-xl shrink-0"
                  onClick={onRefresh}
                  disabled={loading}
                >
                  <HugeiconsIcon
                    icon={Refresh01Icon}
                    size={16}
                    strokeWidth={1.8}
                    className={loading ? "animate-spin" : ""}
                    aria-hidden="true"
                  />
                </Button>
              </div>
            </div>
          </div>

          {/* Right: Add Funds Action */}
          <Dialog open={showAddFundsDialog} onOpenChange={setShowAddFundsDialog}>
            <Button
              className="group w-full sm:w-auto bg-brand-blue hover:bg-brand-blue/90 text-white font-semibold px-5 min-h-[44px] rounded-xl transition-colors duration-150 shrink-0"
              onClick={handleAddFundsClick}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  <span>Checking...</span>
                </>
              ) : (
                <>
                  <HugeiconsIcon
                    icon={PlusSignIcon}
                    size={16}
                    strokeWidth={2}
                    className="mr-1.5 icon-action-launch"
                    aria-hidden="true"
                  />
                  <span>Add Funds</span>
                </>
              )}
            </Button>
            <DialogContent className="w-[calc(100vw-1.5rem)] max-w-[calc(100vw-1.5rem)] sm:max-w-[640px] p-4 sm:p-6 bg-canvas border border-black/10 rounded-2xl max-h-[90dvh] overflow-y-auto overflow-x-hidden overscroll-contain">
              <DialogHeader className="text-left pr-8">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-steel">
                  01 // TREASURY TOP-UP
                </p>
                <DialogTitle className="font-display text-xl font-bold tracking-tight text-ink">
                  Add Funds to Brand Vault
                </DialogTitle>
                <DialogDescription className="font-helvetica text-sm text-slate">
                  Fund your brand vault instantly via zero-fee UPI, or expand on-chain USDC transfer details.
                </DialogDescription>
              </DialogHeader>
              <AddFunds
                onSuccess={() => {
                  setShowAddFundsDialog(false);
                  onRefresh();
                }}
              />
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      {/* Brand Profile Modal */}
      {showProfileModal && brandProfile && (
        <BrandProfileModal
          isOpen={showProfileModal}
          onClose={() => setShowProfileModal(false)}
          brandProfile={brandProfile}
          onProfileUpdated={handleProfileUpdated}
        />
      )}
    </div>
  );
};

export default WalletOverview;
