import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import BrandLayout from "@/layouts/BrandLayout";
import { UgcCampaignBuilder } from "@/components/brand/UgcCampaignBuilder";
import { ClippingCampaignBuilder } from "@/components/brand/ClippingCampaignBuilder";
import { PortalPageHeader } from "@/components/ui/PortalPrimitives";
import { Button } from "@/components/ui/button";
import { getBrandProfile } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ScissorIcon, SparklesIcon } from "@hugeicons/core-free-icons";

const CreateCampaign: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  const [businessCategory, setBusinessCategory] = useState<string>("Personal Agency");
  const [brandId, setBrandId] = useState<string>("1");
  const [checkingCompliance, setCheckingCompliance] = useState<boolean>(true);

  // Compliance check: ensure brand is verified before creating campaigns
  useEffect(() => {
    let isMounted = true;
    const checkCompliance = async () => {
      try {
        const profile = await getBrandProfile();
        if (!isMounted) return;

        if (profile.category) {
          setBusinessCategory(profile.category);
        }
        if (profile.id) {
          setBrandId(String(profile.id));
        }
        if (profile.onboarding_status !== "verified") {
          toast({
            title: "Access Restricted",
            description: "Please complete business verification to create campaigns.",
            variant: "destructive",
          });
          navigate("/brand/dashboard");
        }
      } catch (err) {
        console.error("Compliance check failed", err);
      } finally {
        if (isMounted) {
          setCheckingCompliance(false);
        }
      }
    };

    checkCompliance();
    return () => {
      isMounted = false;
    };
  }, [navigate, toast]);

  // Determine builder type from URL query parameter
  const campaignTypeParam = searchParams.get("type")?.toLowerCase();
  const isClipping = campaignTypeParam === "clipping";

  return (
    <BrandLayout fullWidth>
      <div className="w-full max-w-[1440px] mx-auto py-2 sm:py-3 space-y-5">
        <PortalPageHeader
          eyebrow="CAMPAIGN STUDIO"
          title={isClipping ? "Clipping" : "Influencer UGC"}
          highlighted="Studio"
          subtitle={
            isClipping
              ? "Configure source footage, view benchmarks, and CPV payouts for short-form editors."
              : "Set creator tiers, content briefs, and verified view payouts for UGC reels."
          }
          accent="brand"
          action={
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {/* Studio Mode Toggle (Hick-Hyman instant mode switch) */}
              <div className="inline-flex items-center p-1 rounded-xl bg-[#f4f4f6] border border-black/10">
                <button
                  type="button"
                  onClick={() => navigate("/brand/create?type=influencer")}
                  className={`min-h-[38px] px-3 rounded-lg font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    !isClipping
                      ? "bg-white text-brand-blue shadow-xs border border-black/10"
                      : "text-slate hover:text-ink"
                  }`}
                >
                  <HugeiconsIcon icon={SparklesIcon} size={14} strokeWidth={1.8} aria-hidden="true" />
                  UGC Reels
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/brand/create?type=clipping")}
                  className={`min-h-[38px] px-3 rounded-lg font-mono text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isClipping
                      ? "bg-white text-brand-blue shadow-xs border border-black/10"
                      : "text-slate hover:text-ink"
                  }`}
                >
                  <HugeiconsIcon icon={ScissorIcon} size={14} strokeWidth={1.8} aria-hidden="true" />
                  Clipping Pool
                </button>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/brand/dashboard")}
                className="group hidden sm:inline-flex min-h-[44px] gap-1.5"
              >
                <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={1.8} className="icon-action-back" aria-hidden="true" />
                Back to Dashboard
              </Button>
            </div>
          }
        />

        {checkingCompliance ? (
          <div className="flex flex-col items-center justify-center min-h-[340px] bg-white rounded-2xl border border-black/10 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] p-8 text-center">
            <Loader2 className="w-7 h-7 text-brand-blue animate-spin mb-3" />
            <p className="font-display text-sm font-semibold text-ink">
              Verifying brand authorization...
            </p>
            <p className="font-mono text-xs text-steel mt-1">
              Preparing campaign studio workspace
            </p>
          </div>
        ) : isClipping ? (
          <ClippingCampaignBuilder
            businessCategory={businessCategory}
            brandId={brandId}
          />
        ) : (
          <UgcCampaignBuilder
            businessCategory={businessCategory}
            brandId={brandId}
          />
        )}
      </div>
    </BrandLayout>
  );
};

export default CreateCampaign;