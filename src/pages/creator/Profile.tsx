
import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PRESET_AVATARS, PRESET_BANNERS } from "@/data/profilePresets";
import { 
  Pencil, 
  CheckCircle2, 
  XCircle, 
  Trash2, 
  AlertTriangle, 
  ShieldAlert, 
  Palette, 
  Image as ImageIcon, 
  Check, 
  Camera, 
  Sparkles 
} from "lucide-react";
import { fetchCreatorProfile, updateCreatorProfile, verifyInstagram, deleteAccount, getUserId, type AffiliateProfile, type ClippingProfile, type CreatorProfile as ApiCreatorProfile } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import CreatorLayout from '@/layouts/CreatorLayout';
import GuestLockedView from '@/components/creator/GuestLockedView';
import { HugeiconsIcon } from '@hugeicons/react';
import { InstagramIcon } from '@hugeicons/core-free-icons';
import { Loader2 } from 'lucide-react';

const Profile = () => {
  const [profile, setProfile] = useState<ApiCreatorProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [nickname, setNickname] = useState("");
  const [bio, setBio] = useState("");
  const [phone, setPhone] = useState("");
  const [instagramUsername, setInstagramUsername] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);

  // Avatar & Banner Customization States
  const [showAestheticModal, setShowAestheticModal] = useState(false);
  const [aestheticTab, setAestheticTab] = useState<"avatar" | "banner">("avatar");
  const [selectedAvatar, setSelectedAvatar] = useState<string>(PRESET_AVATARS[0].url);
  const [selectedBanner, setSelectedBanner] = useState<string>(PRESET_BANNERS[0].url);
  const [isSavingAesthetic, setIsSavingAesthetic] = useState(false);
  const [tierTrackTab, setTierTrackTab] = useState<"clipping" | "ugc" | "affiliate">("clipping");

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteReason, setDeleteReason] = useState("");

  const { toast } = useToast();

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") {
      toast({
        title: "Confirmation Required",
        description: "Please type DELETE to confirm permanent account deletion.",
        variant: "destructive"
      });
      return;
    }
    setIsDeleting(true);
    try {
      await deleteAccount(deleteReason || "User requested self-service erasure via Profile");
      toast({
        title: "Account Permanently Deleted",
        description: "Your personal data has been scrubbed under the DPDP Act 2023.",
      });
      setShowDeleteModal(false);
      navigate("/login");
    } catch (err: any) {
      toast({
        title: "Deletion Failed",
        description: err.message || "Failed to process account deletion request",
        variant: "destructive"
      });
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    if (!getUserId()) {
      setLoadingProfile(false);
      return;
    }
    const getProfileData = async () => {
      try {
        const data = await fetchCreatorProfile(true);
        setProfile(data);
        setNickname(data.nickname || "");
        setBio(data.bio || "");
        setPhone(data.phone || "");
        setInstagramUsername(data.instagram_username || "");
        if (data.avatar_url) setSelectedAvatar(data.avatar_url);
        if (data.banner_url) setSelectedBanner(data.banner_url);
      } catch (err: unknown) {
        if (err instanceof Error) {
          setProfileError(err.message);
        } else {
          setProfileError("An unknown error occurred");
        }
      } finally {
        setLoadingProfile(false);
      }
    };
    getProfileData();
  }, []);

  useEffect(() => {
    if (loadingProfile || !profile) return;
    const section = searchParams.get("section");
    if (!section) return;
    if (section === "lookbook") {
      setAestheticTab("avatar");
      setShowAestheticModal(true);
      return;
    }
    const targetId =
      section === "socials"
        ? "creator-socials-section"
        : section === "privacy"
        ? "creator-privacy-section"
        : null;
    if (targetId) {
      const timer = window.setTimeout(() => {
        document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
      return () => window.clearTimeout(timer);
    }
  }, [loadingProfile, profile, searchParams]);

  const handleSaveAestheticModal = async () => {
    setIsSavingAesthetic(true);
    try {
      await updateCreatorProfile({
        nickname: nickname || profile?.nickname,
        bio: bio || profile?.bio,
        phone: phone || profile?.phone,
        avatar_url: selectedAvatar,
        banner_url: selectedBanner,
      });
      const updatedProfile = await fetchCreatorProfile(true);
      setProfile(updatedProfile);
      setShowAestheticModal(false);
      toast({
        title: "Aesthetic Updated",
        description: "Your profile avatar and banner lookbook have been updated.",
      });
    } catch (err: any) {
      toast({
        title: "Update Failed",
        description: err.message || "Failed to update profile lookbook.",
        variant: "destructive"
      });
    } finally {
      setIsSavingAesthetic(false);
    }
  };

  const handleSave = async () => {
    try {
      await updateCreatorProfile({ nickname, bio, phone, instagram_username: instagramUsername });
      if (profile) {
        // Refetch profile to get the latest verification status
        const updatedProfile = await fetchCreatorProfile();
        setProfile(updatedProfile);
        setNickname(updatedProfile.nickname || "");
        setBio(updatedProfile.bio || "");
        setPhone(updatedProfile.phone || "");
        setInstagramUsername(updatedProfile.instagram_username || "");
      }
      setIsEditing(false);
      toast({
        title: "Profile Updated",
        description: "Your profile has been successfully updated.",
      });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred";
      toast({
        title: "Profile Update Failed",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const handleVerify = async () => {
    if (!instagramUsername) {
      toast({ title: "Instagram username cannot be empty.", variant: "destructive" });
      return;
    }
    setIsVerifying(true);
    try {
      const result = await verifyInstagram(instagramUsername);
      if (result.exists) {
        toast({ title: "Instagram account verified!", description: "Your Instagram account has been successfully linked." });
        const updatedProfile = await fetchCreatorProfile();
        setProfile(updatedProfile);
      } else {
        toast({ title: "Verification Failed", description: "This Instagram account could not be found.", variant: "destructive" });
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred";
      toast({ title: "Verification Error", description: errorMessage, variant: "destructive" });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCancel = () => {
    if (profile) {
      setNickname(profile.nickname || "");
      setBio(profile.bio || "");
      setPhone(profile.phone || "");
      setInstagramUsername(profile.instagram_username || "");
    }
    setIsEditing(false);
  };
  
  const handleDisconnectInstagram = async () => {
    try {
      await updateCreatorProfile({ instagram_username: "" });
      if (profile) {
        const updatedProfile = { ...profile, instagram_username: "", instagram_verified: false };
        setProfile(updatedProfile);
        setInstagramUsername("");
      }
      toast({
        title: "Instagram Disconnected",
        description: "Your Instagram account has been unlinked.",
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An unknown error occurred";
      toast({
        title: "Failed to Disconnect",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };


  if (!getUserId()) {
    return (
      <CreatorLayout>
        <GuestLockedView
          title="Creator Identity & Socials"
          description="Sign in once with Google to verify your Instagram account, configure your public profile, and manage your workspace settings."
          returnUrl="/creator/profile"
          icon={<Pencil className="w-7 h-7 text-ink" />}
        />
      </CreatorLayout>
    );
  }

  if (loadingProfile) {
    return (
      <CreatorLayout>
        <div className="flex items-center justify-center h-64 rounded-2xl border border-black/10 bg-white">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-slate">
            <Loader2 className="h-4 w-4 animate-spin text-cobalt" />
            Loading profile...
          </div>
        </div>
      </CreatorLayout>
    );
  }

  if (profileError) {
    return (
      <CreatorLayout>
        <div className="rounded-2xl border border-rose-500/25 bg-rose-50 p-6 text-center text-sm font-medium text-rose-700">
          Error: {profileError}
        </div>
      </CreatorLayout>
    );
  }

  if (!profile) {
    return (
      <CreatorLayout>
        <div className="rounded-2xl border border-black/10 bg-white p-6 text-center text-sm text-slate">
          Profile data not found.
        </div>
      </CreatorLayout>
    );
  }

  return (
    <CreatorLayout>
      <div className="flex flex-col space-y-4">

        {/* Dynamic & Responsive Creator Header Banner (LinkedIn-style layered avatar above banner) */}
        <div className="relative mb-12 sm:mb-14">
          <div
            className="relative h-40 sm:h-52 md:h-60 w-full rounded-2xl bg-cover bg-center overflow-hidden border border-black/10 shadow-xs transition-all duration-300 group"
            style={{ backgroundImage: `url(${profile.banner_url || selectedBanner})` }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />

            {/* Banner Customize Trigger */}
            <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-10">
              <button
                type="button"
                onClick={() => {
                  setAestheticTab("banner");
                  setShowAestheticModal(true);
                }}
                className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-obsidian/80 hover:bg-obsidian backdrop-blur-md text-white text-xs font-helvetica font-medium border border-white/20 shadow-md transition-colors duration-150 cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5 text-creator-pink" />
                <span>Customize Banner</span>
              </button>
            </div>
          </div>

          {/* Centered Overlapping Avatar positioned cleanly ABOVE the banner */}
          <div className="absolute inset-x-0 -bottom-10 sm:-bottom-12 flex justify-center z-20 pointer-events-none">
            <button
              type="button"
              aria-label="Change avatar"
              className="relative group/avatar cursor-pointer bg-transparent border-0 p-0 pointer-events-auto"
              onClick={() => {
                setAestheticTab("avatar");
                setShowAestheticModal(true);
              }}
            >
              <Avatar className="w-22 h-22 sm:w-26 sm:h-26 rounded-2xl border-4 border-white shadow-lg bg-white overflow-hidden ring-1 ring-black/10">
                <AvatarImage 
                  src={profile.avatar_url || selectedAvatar} 
                  alt={profile.username}
                  className="object-cover" 
                />
                <AvatarFallback className="font-bold text-xl bg-obsidian text-white">
                  {profile.username ? profile.username.charAt(0).toUpperCase() : "C"}
                </AvatarFallback>
              </Avatar>

              {/* Quick Avatar Edit Badge */}
              <div 
                className="absolute -bottom-1 -right-1 p-1.5 rounded-xl bg-obsidian hover:bg-cobalt text-white shadow-md border-2 border-white transition-colors duration-150"
                title="Change Avatar"
              >
                <Camera className="w-3.5 h-3.5" />
              </div>
            </button>
          </div>
        </div>

        {/* Creator Identity Header */}
        <div className="text-center space-y-1">
          <div className="flex items-center justify-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold font-display text-ink tracking-tight">{profile.username}</h2>
            {profile.instagram_verified && (
              <span className="p-0.5 rounded-full bg-emerald-100 text-emerald-600" title="Verified Creator">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            )}
          </div>
          <div className="flex items-center justify-center gap-2 flex-wrap text-xs text-slate font-helvetica">
            <span>@{profile.nickname || profile.username || 'creator'}</span>
            <span>&bull;</span>
            <button
              type="button"
              onClick={() => {
                setAestheticTab("avatar");
                setShowAestheticModal(true);
              }}
              className="text-cobalt hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Palette className="w-3 h-3" /> Customize Lookbook
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="col-span-1 md:col-span-2 border-black/[0.08]">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="font-display">Public Identity</CardTitle>
              {!isEditing && (
                <Button variant="ghost" size="icon" className="min-h-[44px] min-w-[44px]" onClick={() => setIsEditing(true)}>
                  <Pencil className="h-4 w-4 text-steel" />
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-4 font-helvetica">
              <div className="space-y-2">
                <Label htmlFor="nickname">Nickname</Label>
                {isEditing ? (
                  <Input
                    id="nickname"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                  />
                ) : (
                  <p className="text-slate text-sm">{nickname || "Not set"}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                {isEditing ? (
                  <Textarea
                    id="bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    maxLength={150}
                    className="h-24"
                  />
                ) : (
                  <p className="text-slate text-sm">{bio || "No bio yet."}</p>
                )}
                {isEditing && (
                  <p className="text-xs text-steel font-mono text-right">
                    {bio.length}/150
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card id="creator-socials-section" className="col-span-1 border-black/[0.08]">
            <CardHeader>
              <CardTitle className="font-display">Social Connection</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center space-y-4">
              {profile.instagram_verified ? (
                <div className="w-full text-center space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-500/25">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span className="font-mono text-xs font-bold text-emerald-800">@{profile.instagram_username}</span>
                  </div>
                  <p className="font-helvetica text-xs text-slate pb-2">Your account is verified.</p>
                  <Button variant="outline" size="sm" onClick={handleDisconnectInstagram} className="min-h-[40px]">
                    Disconnect
                  </Button>
                </div>
              ) : (
                <>
                  <p className="font-helvetica text-xs text-center text-slate">
                    Connect your Instagram account to verify creator eligibility and unlock campaigns.
                  </p>
                  <div className="w-full space-y-2">
                    <Label htmlFor="instagramUser">Instagram Username</Label>
                    <Input 
                      id="instagramUser" 
                      placeholder="@username" 
                      value={instagramUsername}
                      onChange={(e) => setInstagramUsername(e.target.value.replace('@', ''))}
                    />
                  </div>
                  <Button variant="creator" className="w-full min-h-[44px]" onClick={handleVerify} disabled={isVerifying}>
                    <HugeiconsIcon icon={InstagramIcon} size={16} strokeWidth={1.8} className="mr-2" aria-hidden="true" />
                    {isVerifying ? "Verifying..." : "Verify & Connect"}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="border-black/[0.08]">
          <CardHeader>
            <CardTitle className="font-display">Private Contact Details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4 font-helvetica">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <p className="text-slate text-sm font-mono">{profile.email}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              {isEditing ? (
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              ) : (
                <p className="text-slate text-sm font-mono">{phone || "Not set"}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {isEditing && (
          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={handleCancel} className="min-h-[44px]">Discard</Button>
            <Button variant="creator" onClick={handleSave} className="min-h-[44px]">Save Profile</Button>
          </div>
        )}

        {/* Minimal Creator Tiers (Clipping, UGC & Affiliate) */}
        {(profile.clipping_profile || profile.ugc_profile || profile.affiliate_profile) && (() => {
          const affTrack = profile.affiliate_profile;
          const isAffiliate = tierTrackTab === "affiliate" && !!affTrack;
          const isUgc = tierTrackTab === "ugc" && !!profile.ugc_profile;
          const activeVideoTrack = isUgc ? profile.ugc_profile! : (profile.clipping_profile || profile.ugc_profile);
          const currentTier: ClippingProfile | AffiliateProfile | undefined = isAffiliate ? affTrack : activeVideoTrack;
          if (!currentTier) return null;

          const formatCompact = (n: number) =>
            n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}K` : String(n);

          const primaryDone = isAffiliate ? affTrack!.accepted_demos : activeVideoTrack!.accepted_clips;
          const primaryReq = isAffiliate
            ? affTrack!.next_level?.required_accepted_demos ?? 1
            : activeVideoTrack!.next_level?.required_accepted_clips ?? 1;
          const secondaryDone = isAffiliate ? affTrack!.cleared_sales : activeVideoTrack!.verified_views;
          const secondaryReq = isAffiliate
            ? affTrack!.next_level?.required_cleared_sales ?? 1
            : activeVideoTrack!.next_level?.required_verified_views ?? 1;

          const clipPct = currentTier.next_level
            ? Math.min(Math.round((primaryDone / Math.max(primaryReq, 1)) * 100), 100)
            : 100;
          const viewPct = currentTier.next_level
            ? Math.min(Math.round((secondaryDone / Math.max(secondaryReq, 1)) * 100), 100)
            : 100;

          return (
            <Card id="creator-clipping-tier" className="border-black/[0.08]">
              <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <CardTitle className="font-display text-base">Creator Tiers</CardTitle>
                  <CardDescription className="text-xs text-slate">
                    Daily capacity and milestone progress.
                  </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl bg-well p-1 border border-black/[0.07]">
                    {profile.clipping_profile && (
                      <button
                        type="button"
                        onClick={() => setTierTrackTab("clipping")}
                        className={`px-3 py-1 rounded-lg font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                          tierTrackTab === "clipping" ? "bg-white text-ink shadow-xs border border-black/10" : "text-slate hover:text-ink"
                        }`}
                      >
                        Clipping
                      </button>
                    )}
                    {profile.ugc_profile && (
                      <button
                        type="button"
                        onClick={() => setTierTrackTab("ugc")}
                        className={`px-3 py-1 rounded-lg font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                          tierTrackTab === "ugc" ? "bg-white text-ink shadow-xs border border-black/10" : "text-slate hover:text-ink"
                        }`}
                      >
                        UGC
                      </button>
                    )}
                    {profile.affiliate_profile && (
                      <button
                        type="button"
                        onClick={() => setTierTrackTab("affiliate")}
                        className={`px-3 py-1 rounded-lg font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                          tierTrackTab === "affiliate" ? "bg-white text-ink shadow-xs border border-black/10" : "text-slate hover:text-ink"
                        }`}
                      >
                        Affiliate
                      </button>
                    )}
                  </div>

                  {currentTier.banned ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-rose-50 text-rose-700 border border-rose-500/25 shrink-0">
                      Suspended · 3 Strikes
                    </span>
                  ) : currentTier.cooldown_active ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-amber-50 text-amber-800 border border-amber-500/25 shrink-0">
                      Cooldown Active
                    </span>
                  ) : currentTier.inactivity_status === "dormant" ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-amber-50 text-amber-800 border border-amber-500/25 shrink-0">
                      Dormant · {currentTier.days_until_reset ?? 7}d to {isAffiliate && currentTier.level >= 4 ? `Level ${currentTier.level - 1}` : "Level 1"}
                    </span>
                  ) : currentTier.inactivity_status === "reset" ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-rose-50 text-rose-700 border border-rose-500/25 shrink-0">
                      Reset to Level 1
                    </span>
                  ) : currentTier.level > 1 ? (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-500/25 shrink-0">
                      Active · {currentTier.days_until_dormant}d shield
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-well text-slate border border-black/[0.08] shrink-0">
                      Active
                    </span>
                  )}
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl bg-well border border-black/[0.06] p-3.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-steel font-bold block">
                      {isAffiliate ? "Affiliate Level" : isUgc ? "UGC Level" : "Clipping Level"}
                    </span>
                    <span className="font-display text-xl font-bold text-ink tabular-nums mt-1 block">
                      Level {currentTier.level} <span className="text-xs font-mono font-normal text-steel">/ {currentTier.max_level}</span>
                    </span>
                  </div>

                  <div className="rounded-xl bg-well border border-black/[0.06] p-3.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-steel font-bold block">
                      {isAffiliate ? "Daily Demos" : "Daily Submissions"}
                    </span>
                    <span className="font-mono text-xl font-bold text-ink tabular-nums mt-1 block">
                      {currentTier.daily_remaining} <span className="text-xs font-normal text-steel">/ {currentTier.daily_cap} left</span>
                    </span>
                  </div>

                  <div className="rounded-xl bg-well border border-black/[0.06] p-3.5">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-steel font-bold block">
                      {isAffiliate ? "Cleared Sales / RTO" : isUgc ? "Min Spread Ratio" : "Per-Campaign Limit"}
                    </span>
                    <span className="font-mono text-xl font-bold text-ink tabular-nums mt-1 block">
                      {isAffiliate
                        ? `${affTrack!.cleared_sales} · ${(affTrack!.rto_rate * 100).toFixed(0)}% RTO`
                        : isUgc
                        ? `${(((activeVideoTrack!.min_spread_ratio ?? 0.015) * 100)).toFixed(1)}%`
                        : activeVideoTrack!.per_campaign_cap
                        ? `${activeVideoTrack!.per_campaign_cap} / day`
                        : "No sub-cap"}
                    </span>
                  </div>
                </div>

                {currentTier.next_level ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate">
                          {isAffiliate ? `Accepted Demos · 2.5K+ (L${currentTier.next_level.level})` : `Accepted ${isUgc ? "Reels" : "Clips"} (L${currentTier.next_level.level})`}
                        </span>
                        <span className="font-bold text-ink tabular-nums">
                          {primaryDone} / {primaryReq}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-black/[0.07] rounded-full overflow-hidden">
                        <div className="h-full bg-cobalt rounded-full transition-[width] duration-300" style={{ width: `${clipPct}%` }} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate">
                          {isAffiliate ? `Cleared Sales (L${currentTier.next_level.level})` : `Verified Views (L${currentTier.next_level.level})`}
                        </span>
                        <span className="font-bold text-ink tabular-nums">
                          {isAffiliate ? `${secondaryDone} / ${secondaryReq}` : `${formatCompact(secondaryDone)} / ${formatCompact(secondaryReq)}`}
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-black/[0.07] rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-600 rounded-full transition-[width] duration-300" style={{ width: `${viewPct}%` }} />
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="font-mono text-xs text-emerald-700">
                    {isAffiliate
                      ? `Maximum Affiliate tier reached (${affTrack!.accepted_demos} demos · ${affTrack!.cleared_sales} cleared sales).`
                      : `Maximum tier reached (${activeVideoTrack!.accepted_clips} accepted · ${formatCompact(activeVideoTrack!.verified_views)} verified views).`}
                  </p>
                )}

                {currentTier.inactivity_status === "dormant" && (
                  <p className="font-helvetica text-xs text-amber-800 bg-amber-50 border border-amber-500/20 rounded-xl px-3.5 py-2.5">
                    {isAffiliate
                      ? `Upholding warning: generate a cleared sale or demo within ${currentTier.days_until_reset ?? 7} days to preserve Level ${currentTier.level}.`
                      : `Dormant after 30 days of inactivity. Submit or get a video accepted within ${currentTier.days_until_reset ?? 7} days to keep Level ${currentTier.level}.`}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })()}

        {/* Danger Zone: DPDP Act 2023 Account Erasure */}
        <Card id="creator-privacy-section" className="border-red-200 bg-red-50/30">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-red-900 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-600" />
                  Account Privacy & DPDP Erasure
                </CardTitle>
                <CardDescription className="text-xs text-red-700/80 mt-1">
                  Exercise your right to erasure under India's Digital Personal Data Protection Act, 2023.
                </CardDescription>
              </div>
              <Button 
                variant="destructive" 
                size="sm"
                onClick={() => setShowDeleteModal(true)}
                className="bg-red-600 hover:bg-red-700 text-xs font-semibold gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Account
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="font-helvetica text-xs text-slate leading-relaxed">
              Deleting your account immediately and permanently overwrites your personal identifiers (name, email, phone, Instagram handle, and PAN) with pseudonymized hashes in our active database. Blockchain ledger transactions on Base L2 remain immutable by mathematical design.
            </p>
          </CardContent>
        </Card>

        {/* Delete Account Confirmation Dialog */}
        <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
          <DialogContent className="bg-white border-black/10 text-ink sm:max-w-md">
            <DialogHeader>
              <div className="flex items-center gap-2 text-rose-600 mb-1">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <DialogTitle className="text-lg font-display font-bold text-ink">Permanently Delete Account?</DialogTitle>
              </div>
              <DialogDescription className="font-helvetica text-xs text-slate leading-relaxed">
                This action is permanent and cannot be undone. All your personal data, profile settings, and social links will be scrubbed under India's DPDP Act, 2023.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2 text-xs">
              <div className="space-y-1.5">
                <Label htmlFor="deleteReason" className="text-xs font-semibold text-charcoal">Optional Reason for Leaving</Label>
                <Input
                  id="deleteReason"
                  placeholder="Tell us why you are leaving (optional)"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5 p-3 rounded-lg bg-red-50 border border-red-200 text-red-900">
                <p className="font-semibold text-xs">Please type <span className="font-mono font-bold text-red-600">DELETE</span> to confirm:</p>
                <Input
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="Type DELETE"
                  className="h-9 bg-white border-red-300 font-mono text-xs uppercase"
                />
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-0">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button 
                variant="destructive" 
                size="sm"
                onClick={handleDeleteAccount}
                disabled={isDeleting || deleteConfirmText.trim().toUpperCase() !== "DELETE"}
                className="bg-red-600 hover:bg-red-700 text-xs font-bold"
              >
                {isDeleting ? "Scrubbing Data..." : "Confirm Permanent Deletion"}
              </Button>
            </DialogFooter>
          </DialogContent> </Dialog>
        {/* Aesthetic Lookbook (Avatar & Banner) Customization Modal */}
        <Dialog open={showAestheticModal} onOpenChange={setShowAestheticModal}>
          <DialogContent className="bg-white border-black/10 text-ink w-[calc(100vw-1.5rem)] sm:max-w-2xl max-h-[85dvh] p-0 gap-0 flex flex-col overflow-hidden rounded-2xl">
            {/* Sticky Top Section: Header + Tabs */}
            <div className="shrink-0 bg-white border-b border-black/10 px-5 pt-5 pb-0">
              <DialogHeader className="text-left pr-8 pb-3">
                <div className="flex items-center gap-2 text-cobalt mb-0.5">
                  <Palette className="w-5 h-5" />
                  <DialogTitle className="text-lg font-bold font-display text-ink">Customize Profile Lookbook</DialogTitle>
                </div>
                <DialogDescription className="font-helvetica text-xs text-slate">
                  Choose from curated avatar presets and banner headers for your profile.
                </DialogDescription>
              </DialogHeader>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAestheticTab("avatar")}
                  className={`min-h-[42px] px-3 text-xs font-semibold flex items-center gap-1.5 transition-colors border-b-2 -mb-px cursor-pointer ${
                    aestheticTab === "avatar"
                      ? "border-cobalt text-cobalt font-bold"
                      : "border-transparent text-slate hover:text-ink"
                  }`}
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Profile Avatars</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAestheticTab("banner")}
                  className={`min-h-[42px] px-3 text-xs font-semibold flex items-center gap-1.5 transition-colors border-b-2 -mb-px cursor-pointer ${
                    aestheticTab === "banner"
                      ? "border-cobalt text-cobalt font-bold"
                      : "border-transparent text-slate hover:text-ink"
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Profile Banners</span>
                </button>
              </div>
            </div>

            {/* Scrollable Middle Section: Avatar & Banner Presets */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 py-4 [scrollbar-gutter:stable]">
              {aestheticTab === "avatar" ? (
                <div className="space-y-3">
                  <p className="font-helvetica text-xs text-slate">Select an avatar preset for your creator identity:</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {PRESET_AVATARS.map((av) => {
                      const isSelected = selectedAvatar === av.url;
                      return (
                        <button
                          type="button"
                          key={av.id}
                          onClick={() => setSelectedAvatar(av.url)}
                          className={`group relative rounded-2xl p-2.5 border-2 text-left cursor-pointer transition-colors duration-150 ${
                            isSelected
                              ? "border-cobalt bg-cobalt/[0.04] ring-2 ring-cobalt/20"
                              : "border-black/10 hover:border-black/25 bg-white"
                          }`}
                        >
                          <div className="relative aspect-square rounded-xl overflow-hidden bg-black/5 mb-2">
                            <img src={av.url} alt={av.tag || av.name} className="w-full h-full object-cover" />
                            {isSelected && (
                              <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-cobalt text-white flex items-center justify-center shadow-xs">
                                <Check className="w-3 h-3 stroke-[3]" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex items-center justify-center pt-0.5">
                            <span className="inline-block max-w-full truncate text-[10px] font-mono font-bold uppercase tracking-wider text-ink-deep bg-creator-pink/25 px-2.5 py-1 rounded-full">
                              {av.tag}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="font-helvetica text-xs text-slate">Select a wide header banner for your public profile deck:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {PRESET_BANNERS.map((bn) => {
                      const isSelected = selectedBanner === bn.url;
                      return (
                        <button
                          type="button"
                          key={bn.id}
                          onClick={() => setSelectedBanner(bn.url)}
                          className={`group relative rounded-2xl overflow-hidden border-2 text-left cursor-pointer transition-colors duration-150 ${
                            isSelected
                              ? "border-cobalt ring-2 ring-cobalt/20"
                              : "border-black/10 hover:border-black/25"
                          }`}
                        >
                          <div
                            className="h-24 sm:h-28 w-full bg-cover bg-center relative"
                            style={{ backgroundImage: `url(${bn.url})` }}
                          >
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                            <div className="absolute inset-x-2.5 bottom-2 flex items-end justify-between text-white">
                              <div className="min-w-0">
                                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-ink-deep bg-white/95 px-1.5 py-0.5 rounded-full">
                                  {bn.tag}
                                </span>
                                <h4 className="font-helvetica font-bold text-xs text-white mt-1 truncate">{bn.name}</h4>
                                <p className="text-[10px] text-zinc-300 truncate">{bn.description}</p>
                              </div>
                              {isSelected && (
                                <div className="w-5 h-5 rounded-full bg-cobalt text-white flex items-center justify-center shrink-0 shadow-xs">
                                  <Check className="w-3 h-3 stroke-[3]" />
                                </div>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Bottom Section: Actions */}
            <DialogFooter className="shrink-0 bg-white border-t border-black/10 px-5 py-3.5 gap-2 sm:justify-end flex-col-reverse sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAestheticModal(false)}
                disabled={isSavingAesthetic}
                className="min-h-[44px] text-xs w-full sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="creator"
                onClick={handleSaveAestheticModal}
                disabled={isSavingAesthetic}
                className="min-h-[44px] text-xs font-semibold w-full sm:w-auto"
              >
                {isSavingAesthetic ? "Saving Lookbook..." : "Apply & Save Lookbook"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </CreatorLayout>
  );
};

export default Profile;
