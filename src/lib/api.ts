import { supabase } from './supabaseClient';

function resolveApiBase(): string {
  const override = typeof window !== 'undefined' ? localStorage.getItem('API_BASE_OVERRIDE') : null;
  if (override) return override;

  const envUrl = import.meta.env.VITE_API_BASE_URL;
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const normalizedHost = host === '[::1]' ? '127.0.0.1' : host;
  const isLocalBrowser = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';

  // In local Vite dev (`npm run dev`), proxy backend requests same-origin via `vite.config.ts`
  // to avoid Windows IPv6 [::1] -> IPv4 127.0.0.1 ~2s stall and cross-host SameSite cookie drops.
  if (import.meta.env.DEV && isLocalBrowser) {
    return '';
  }

  if (envUrl) {
    if (isLocalBrowser && (envUrl.includes('://localhost:') || envUrl.includes('://127.0.0.1:'))) {
      try {
        const parsed = new URL(envUrl);
        if (parsed.hostname !== normalizedHost) {
          parsed.hostname = normalizedHost;
          return parsed.toString().replace(/\/$/, '');
        }
      } catch {
        // fall through to configured URL
      }
    }
    return envUrl;
  }

  return isLocalBrowser ? `http://${normalizedHost}:5000` : 'https://api.wescroll.in';
}

export const API_BASE = resolveApiBase();

interface PersistentCacheEntry {
  bodyText: string;
  status: number;
  statusText: string;
  headers: [string, string][];
  timestamp: number;
  tier: 'static' | 'profile' | 'none';
}

const MEMORY_CACHE = new Map<string, PersistentCacheEntry>();
const INFLIGHT_REQUESTS = new Map<string, Promise<Response>>();

// --- Token Management ---
export const setAuthTokens = (userId: string, role: string, accessToken?: string) => {
  sessionStorage.setItem('user_id', userId); 
  sessionStorage.setItem('role', role);
  localStorage.setItem('user_id', userId);
  localStorage.setItem('role', role);
  if (accessToken) {
    sessionStorage.setItem('access_token', accessToken);
    localStorage.setItem('access_token', accessToken);
  }
};

export const getUserId = () => sessionStorage.getItem('user_id') || localStorage.getItem('user_id');
export const getRole = () => sessionStorage.getItem('role') || localStorage.getItem('role');
export const getAccessToken = () => sessionStorage.getItem('access_token') || localStorage.getItem('access_token');

export const clearAuthTokens = () => {
  sessionStorage.clear();
  localStorage.removeItem('user_id');
  localStorage.removeItem('role');
  localStorage.removeItem('access_token');
  localStorage.removeItem('wallet_address');

  // Wipe all SWR / persistent profile & metadata cache entries to prevent cross-account leaks
  try {
    Object.keys(localStorage)
      .filter(k => k.startsWith('mipoe_cache_'))
      .forEach(k => localStorage.removeItem(k));
  } catch {
    // Ignore storage errors
  }

  // Clear in-memory caches and inflight promises
  MEMORY_CACHE.clear();
  INFLIGHT_REQUESTS.clear();
};

export async function checkAuthStatus(
  timeoutMs = 3500
): Promise<{ authenticated: boolean; user_id?: string; role?: string; username?: string; reachable?: boolean }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await apiFetch(`${API_BASE}/api/auth/me`, { signal: controller.signal });
    if (res.status === 401 || res.status === 403) {
      clearAuthTokens();
      return { authenticated: false, reachable: true };
    }
    if (!res.ok) return { authenticated: false, reachable: true };
    const data = await res.json();
    if (data.authenticated && data.user_id && data.role) {
      setAuthTokens(data.user_id, data.role);
      return { ...data, reachable: true };
    }
    return { authenticated: false, reachable: true };
  } catch {
    return { authenticated: false, reachable: false };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function resolveCreatorEntryPath(): Promise<string> {
  const session = await checkAuthStatus(4500);
  if (session.authenticated && session.role === 'creator') {
    return '/creator/dashboard';
  }
  if (session.authenticated && session.role === 'brand') {
    return '/brand/dashboard';
  }

  if (!session.reachable && getUserId()) {
    const storedRole = getRole();
    if (storedRole === 'creator') return '/creator/dashboard';
    if (storedRole === 'brand') return '/brand/dashboard';
  }

  return '/creator/campaigns';
}

export async function logout(): Promise<void> {
  try {
    await apiFetch(`${API_BASE}/logout`, {
      method: 'DELETE',
    });
  } catch (error) {
    console.error("Logout failed on backend, clearing tokens from frontend anyway.", error);
  } finally {
    clearAuthTokens();
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.warn("Supabase signOut error:", err);
    }
  }
}

export function getEndpointTier(url: string): 'static' | 'profile' | 'none' {
  // If explicitly requested nocache=true, bypass client caching entirely
  if (url.includes('nocache=true')) {
    return 'none';
  }

  // TIER 3: ZERO STALE TOLERANCE - Financial, Payout, TDS, Ledger, & Active Auth State
  if (
    url.includes('/wallet-balance') ||
    url.includes('/creator-withdraw') ||
    url.includes('/withdrawals') ||
    url.includes('/payout-details') ||
    url.includes('/verify-payout-details') ||
    url.includes('/virtual-account') ||
    url.includes('/transactions') ||
    url.includes('/refund') ||
    url.includes('/allocate-budget') ||
    url.includes('/reclaim-budget') ||
    url.includes('/distribute-to-creator') ||
    url.includes('/bulk-distribute') ||
    url.includes('/create-deposit-order') ||
    url.includes('/verify-deposit') ||
    url.includes('/api/auth/verify-pan') ||
    url.includes('/api/auth/me') ||
    url.includes('/campaign-summary/') ||
    url.includes('/affiliate-dashboard/')
  ) {
    return 'none';
  }

  // TIER 2: STALE-WHILE-REVALIDATE - User Profiles & Campaign Metadata (2-3 min TTL)
  if (
    url.includes('/api/brand/profile') ||
    url.includes('/api/creator/profile') ||
    url.includes('/api/creator/your-campaigns') ||
    url.includes('/api/creator/campaign-clips') ||
    url.includes('/api/brand/campaigns')
  ) {
    return 'profile';
  }

  // TIER 1: STATIC & CATALOGS - Persistent Cache (10-15 min TTL)
  if (
    url.includes('/api/campaigns') ||
    url.includes('/api/brand/affiliate/status') ||
    url.includes('/api/products') ||
    url.includes('/store/')
  ) {
    return 'static';
  }

  return 'none';
}

const TIER_TTL: Record<'static' | 'profile' | 'none', number> = {
  static: 10 * 60 * 1000,
  profile: 2 * 60 * 1000,
  none: 0,
};

function invalidateMatchingCaches(url: string) {
  MEMORY_CACHE.clear();
  if (typeof window === 'undefined') return;

  if (url.includes('/campaign')) {
    Object.keys(localStorage)
      .filter(k => k.startsWith('mipoe_cache_') && (k.includes('campaign') || k.includes('profile')))
      .forEach(k => localStorage.removeItem(k));
  } else if (
    url.includes('/profile') ||
    url.includes('/onboarding') ||
    url.includes('/auth/meta') ||
    url.includes('/verify-instagram')
  ) {
    Object.keys(localStorage)
      .filter(k => k.startsWith('mipoe_cache_') && k.includes('profile'))
      .forEach(k => localStorage.removeItem(k));
  }
}

export function getCachedJson<T>(endpointPath: string, maxAgeMs: number = 1000 * 60 * 15): T | null {
  if (typeof window === 'undefined') return null;
  const fullUrl = `${API_BASE}${endpointPath}`;
  try {
    const mem = MEMORY_CACHE.get(fullUrl);
    if (mem && Date.now() - mem.timestamp < maxAgeMs) {
      return JSON.parse(mem.bodyText) as T;
    }
    const raw = localStorage.getItem(`mipoe_cache_${fullUrl}`);
    if (raw) {
      const entry: PersistentCacheEntry = JSON.parse(raw);
      if (Date.now() - entry.timestamp < maxAgeMs) {
        MEMORY_CACHE.set(fullUrl, entry);
        return JSON.parse(entry.bodyText) as T;
      }
    }
  } catch {
    // Ignore JSON parse or storage errors
  }
  return null;
}

export function getCachedBrandProfile(): BrandProfile | null {
  return getCachedJson<BrandProfile>('/api/brand/profile');
}

export function getCachedBrandCampaigns(): Campaign[] | null {
  return getCachedJson<Campaign[]>('/api/brand/campaigns');
}

export function getCachedCreatorCampaigns(): Campaign[] | null {
  return getCachedJson<Campaign[]>('/api/creator/your-campaigns');
}

export function getCachedAffiliateStatus(): AffiliateStatus | null {
  return getCachedJson<AffiliateStatus>('/api/brand/affiliate/status');
}

function buildRequestHeaders(
  options: RequestInit,
  tier: 'static' | 'profile' | 'none'
): Record<string, string> {
  const incomingHeaders = new Headers(options.headers || undefined);
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  };
  incomingHeaders.forEach((value, key) => {
    headers[key] = value;
  });

  const hasAuthHeader = Object.keys(headers).some(k => k.toLowerCase() === 'authorization');
  if (!hasAuthHeader) {
    const token = getAccessToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  if (tier === 'none') {
    headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
    headers['Pragma'] = 'no-cache';
  }

  if (!(options.body instanceof FormData)) {
    const hasContentType = Object.keys(headers).some(k => k.toLowerCase() === 'content-type');
    if (!hasContentType) {
      headers['Content-Type'] = 'application/json';
    }
  }

  return headers;
}

function extractErrorMessage(data: any, fallback: string): string {
  if (!data || typeof data !== 'object') return fallback;
  if (typeof data.msg === 'string' && data.msg) return data.msg;
  if (typeof data.detail === 'string' && data.detail) return data.detail;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    const messages = data.detail
      .map((item: any) => item?.msg || (typeof item === 'string' ? item : ''))
      .filter(Boolean);
    if (messages.length > 0) return messages.join(', ');
  }
  if (typeof data.error === 'string' && data.error) return data.error;
  return fallback;
}

function triggerBackgroundRevalidate(url: string, options: RequestInit, tier: 'static' | 'profile' | 'none') {
  if (INFLIGHT_REQUESTS.has(url)) return;

  const revalHeaders = buildRequestHeaders(options, tier);
  const revalPromise = fetch(url, { ...options, headers: revalHeaders, credentials: 'include' })
    .then(async res => {
      if (res.ok) {
        const bodyText = await res.text();
        const headersList: [string, string][] = [];
        res.headers.forEach((val, key) => headersList.push([key, val]));
        const entry: PersistentCacheEntry = {
          bodyText,
          status: res.status,
          statusText: res.statusText,
          headers: headersList,
          timestamp: Date.now(),
          tier,
        };
        MEMORY_CACHE.set(url, entry);
        try {
          localStorage.setItem(`mipoe_cache_${url}`, JSON.stringify(entry));
        } catch {
          // ignore quota exceeded
        }
      }
    })
    .catch(() => {})
    .finally(() => {
      INFLIGHT_REQUESTS.delete(url);
    });

  INFLIGHT_REQUESTS.set(url, revalPromise as any);
}

export async function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const method = (options.method || 'GET').toUpperCase();
  const tier = getEndpointTier(url);

  // Invalidate on mutations
  if (method !== 'GET') {
    invalidateMatchingCaches(url);
  }

  // Handle GET Caching and Deduplication
  if (method === 'GET' && tier !== 'none') {
    // 1. In-Flight Request Deduplication
    const inflight = INFLIGHT_REQUESTS.get(url);
    if (inflight) {
      return inflight.then(res => res.clone());
    }

    // 2. Fast In-Memory Cache Check
    const mem = MEMORY_CACHE.get(url);
    if (mem && (Date.now() - mem.timestamp < TIER_TTL[tier])) {
      return new Response(mem.bodyText, {
        status: mem.status,
        statusText: mem.statusText,
        headers: new Headers(mem.headers),
      });
    }

    // 3. Persistent LocalStorage Cache Check (Survives F5 Reload)
    const storageKey = `mipoe_cache_${url}`;
    const persisted = localStorage.getItem(storageKey);
    if (persisted) {
      try {
        const entry: PersistentCacheEntry = JSON.parse(persisted);
        const age = Date.now() - entry.timestamp;

        if (age < TIER_TTL[tier]) {
          MEMORY_CACHE.set(url, entry);
          return new Response(entry.bodyText, {
            status: entry.status,
            statusText: entry.statusText,
            headers: new Headers(entry.headers),
          });
        }

        // SWR: Return stale cached data immediately for 0ms blank flash, trigger silent background revalidation
        if (tier === 'profile') {
          triggerBackgroundRevalidate(url, options, tier);
          return new Response(entry.bodyText, {
            status: entry.status,
            statusText: entry.statusText,
            headers: new Headers(entry.headers),
          });
        }
      } catch {
        localStorage.removeItem(storageKey);
      }
    }
  }

  // 4. Dispatch Network Request
  const networkPromise = (async () => {
    try {
      options.credentials = 'include';
      options.headers = buildRequestHeaders(options, tier);

      const response = await fetch(url, options);

      if (response.status === 401) {
        const isAuthRoute = url.endsWith('/login') || url.endsWith('/register') || url.endsWith('/api/auth/google-sync') || url.endsWith('/api/auth/me');
        const path = typeof window !== 'undefined' ? window.location.pathname : '';
        const isPublicPage = path === '/' || path.startsWith('/login') || path.startsWith('/register') || path.startsWith('/explore') || path.startsWith('/creator/campaigns') || path.startsWith('/creator/affiliate-campaigns') || path.startsWith('/creator/dashboard/');
        if (!isAuthRoute && !isPublicPage) {
          clearAuthTokens();
          window.location.href = '/login';
        }
      }

      if (response.ok && tier !== 'none') {
        try {
          const clone = response.clone();
          const bodyText = await clone.text();
          const headersList: [string, string][] = [];
          response.headers.forEach((val, key) => {
            headersList.push([key, val]);
          });
          const entry: PersistentCacheEntry = {
            bodyText,
            status: response.status,
            statusText: response.statusText,
            headers: headersList,
            timestamp: Date.now(),
            tier,
          };
          MEMORY_CACHE.set(url, entry);
          try {
            localStorage.setItem(`mipoe_cache_${url}`, JSON.stringify(entry));
          } catch {
            // quota exceeded fallback
          }
        } catch (e) {
          console.warn("Failed to cache response:", e);
        }
      }

      return response;
    } finally {
      INFLIGHT_REQUESTS.delete(url);
    }
  })();

  if (method === 'GET') {
    INFLIGHT_REQUESTS.set(url, networkPromise);
  }

  const result = await networkPromise;
  return result.clone();
}

export interface GoogleSyncResponse {
  msg: string;
  access_token?: string;
  token?: string;
  user_id?: string;
  role?: string;
  username?: string;
  wallet_address?: string;
  profile_completed?: boolean;
  role_mismatch?: boolean;
  requested_role?: string;
  existing_role?: string;
  email?: string;
}

export async function syncGoogleUser(
  supabaseToken: string,
  role?: string,
  confirmedRole?: string
): Promise<GoogleSyncResponse> {
  const res = await apiFetch(`${API_BASE}/api/auth/google-sync`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${supabaseToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ role, confirmed_role: confirmedRole }) 
  });
  
  const data = await res.json();
  if (!res.ok) throw new Error(extractErrorMessage(data, 'Failed to sync Google user'));

  if (data.user_id && data.role) {
    setAuthTokens(data.user_id, data.role, data.access_token || data.token);
    if (data.wallet_address) {
      localStorage.setItem('wallet_address', data.wallet_address);
    }
  }
  return data;
}

export interface WalletSyncResponse {
  access_token?: string;
  token?: string;
  role: string;
  username: string;
  user_id: string;
  wallet_address?: string;
  smart_account_address?: string;
  wallet_provider?: string;
  okto_id?: string;
  profile_completed?: boolean;
  pan_verification_status?: string;
  is_tds_applicable?: boolean;
  msg?: string;
}

export type OktoSyncResponse = WalletSyncResponse;

export async function syncWalletUser(params: {
  auth_token: string;
  role: 'brand' | 'creator';
  wallet_address?: string;
  email?: string;
  phone?: string;
  name?: string;
}): Promise<WalletSyncResponse> {
  const res = await apiFetch(`${API_BASE}/api/auth/wallet-sync`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(extractErrorMessage(data, 'Failed to sync wallet user'));

  if (data.user_id && data.role) {
    setAuthTokens(data.user_id, data.role, data.access_token || data.token);
    if (data.wallet_address) {
      localStorage.setItem('wallet_address', data.wallet_address);
    }
  }
  return data;
}

export const syncOktoUser = syncWalletUser;

export async function verifyPan(panNumber: string, nameOnPan?: string): Promise<{
  status: string;
  pan_number: string;
  tds_rate_percentage: number;
  savings_vs_penalty: string;
  msg: string;
}> {
  const res = await apiFetch(`${API_BASE}/api/auth/verify-pan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pan_number: panNumber, name_on_pan: nameOnPan }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || data.detail || 'Failed to verify PAN');
  return data;
}

export async function deleteAccount(reason?: string): Promise<{ status: string; msg: string }> {
  const res = await apiFetch(`${API_BASE}/api/auth/account`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason, confirm_text: 'DELETE' }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || data.detail || 'Failed to delete account');
  clearAuthTokens();
  localStorage.removeItem('wallet_address');
  return data;
}


interface LoginResponse {
  access_token?: string;
  token?: string;
  role: string;
  username: string;
  user_id: string;
  wallet_address?: string;
  profile_completed?: boolean;
  msg?: string;
}

interface RegisterResponse extends LoginResponse {
  msg: string;
}

interface ErrorResponse {
  msg: string;
}

export interface Campaign {
  id: number;
  name: string;
  platform: string;
  budget: number;       // The "Target" budget (Promise)
  funds_allocated: number;
  funds_distributed: number;  // NEW: Amount paid to creators
  cpv: number;
  hashtag: string | null;
  audio: string | null;
  deadline: string;
  requirements: string | null;
  description?: string;
  brand_id: string;
  is_active: boolean;
  total_view_count: number;
  view_threshold: number;
  baseline_view_threshold?: number;
  base_payout?: number;
  min_spread_ratio?: number;
  min_creator_level?: number;
  waiting_below_threshold_count?: number;
  category: string;  // Changed from specific union type to string
  campaign_type?: 'influencer' | 'clipping';
  campaign_approval?: 'pending_approval' | 'approved' | 'rejected';
  rejection_reason?: string;
  asset_link: string;
  image_url: string;
  follower_range?: string;
  is_deadline_ended?: boolean;
  earned?: number;
  submitted_clips?: SubmittedClipData[]; // Changed from ClipData[]
  accepted_clips?: Array<{
    id: number;
    campaign_id: number;
    creator_id: string;
    creator_name: string;
    clip_url: string;
    media_id?: string;
    view_count: number;
    like_count?: number;
    comment_count?: number;
    caption?: string;
    instagram_posted_at?: string;
    submitted_at: string;
  }>;
  creator_rankings?: Array<{
    creator_id: string;
    creator_name: string;
    total_views: number;
    clip_count: number;
  }>;
}

export interface WalletBalanceResponse {
  role: string;
  balance: number;
  currency: string;
}

export async function uploadCampaignImage(file: File): Promise<string> {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("File size exceeds the 5MB limit. Please upload a smaller image.");
  }
  if (!file.type.startsWith("image/")) {
    throw new Error("Only image file formats (PNG, JPG, WebP) are allowed.");
  }
  try {
    // 1. Generate a unique file path (prevent overwrites)
    // Structure: brand_id_timestamp_filename
    // Note: We use a random string or timestamp to ensure uniqueness
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `campaign_covers/${fileName}`;

    // 2. Upload to Supabase Storage
    // We upload to the 'campaign-images' bucket we created in SQL
    const { error: uploadError } = await supabase.storage
      .from('campaign-images')
      .upload(filePath, file);

    if (uploadError) {
      throw new Error(`Image upload failed: ${uploadError.message}`);
    }

    // 3. Get the Public URL
    // This is the string we will send to your Flask Backend
    const { data } = supabase.storage
      .from('campaign-images')
      .getPublicUrl(filePath);

    return data.publicUrl;
    
  } catch (error: any) {
    console.error('Upload error:', error);
    throw new Error(error.message || 'Failed to upload image');
  }
}

export async function uploadStoreImage(file: File): Promise<string> {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("File size exceeds the 5MB limit. Please upload a smaller image.");
  }
  if (!file.type.startsWith("image/")) {
    throw new Error("Only image file formats (PNG, JPG, WebP) are allowed.");
  }
  try {
    const fileExt = file.name.split('.').pop() || 'webp';
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;
    const filePath = `creator_store/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('campaign-images')
      .upload(filePath, file);

    if (uploadError) {
      throw new Error(`Image upload failed: ${uploadError.message}`);
    }

    const { data } = supabase.storage
      .from('campaign-images')
      .getPublicUrl(filePath);

    return data.publicUrl;
    
  } catch (error: any) {
    console.error('Upload error:', error);
    throw new Error(error.message || 'Failed to upload image');
  }
}

export async function deleteCampaignImage(fullUrl: string): Promise<void> {
  try {
    // Extract the file path from the full URL
    // URL format: .../storage/v1/object/public/campaign-images/campaign_covers/filename.webp
    // We need: campaign_covers/filename.webp
    const path = fullUrl.split('/campaign-images/')[1];
    
    if (!path) {
      console.warn("Could not extract path from URL, skipping delete:", fullUrl);
      return;
    }

    const { error } = await supabase.storage
      .from('campaign-images')
      .remove([path]);

    if (error) {
      console.error('Error deleting old image:', error);
      // We log but don't throw, because failing to delete shouldn't crash the app
    }
  } catch (error) {
    console.error('Error in deleteCampaignImage:', error);
  }
}

export async function updateCampaignImage(id: number, payload: { image_url: string }): Promise<UpdateClipResponse> {
  const res = await apiFetch(`${API_BASE}/api/brand/campaigns/${id}/image`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  const data: UpdateClipResponse = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to update campaign image');
  return data;
}

export interface ClipData { // New interface to combine submitted and accepted clip data
  id: number;
  campaign_id: number;
  creator_id: string;
  clip_url: string;
  submitted_at: string;
  status: 'pending' | 'in_review' | 'accepted' | 'rejected'; // Inferred status
  is_deleted_by_admin?: boolean; // Only for submitted clips (rejected by admin)
  feedback?: string; // Only for submitted clips (rejection feedback)
  rejection_type?: 'soft' | 'hard' | null;
  rejected_at?: string | null;
  is_qualified?: boolean;
  baseline_view_threshold?: number;
  share_count?: number;
  save_count?: number;
  spread_ratio?: number;
  min_spread_ratio?: number;
  spread_qualified?: boolean;
  media_id?: string; // Only for accepted clips
  view_count?: number; // Only for accepted clips
  caption?: string; // Only for accepted clips
  instagram_posted_at?: string; // Only for accepted clips
  // Removed accepted_date?: string; // Made optional for ClipData
}

export interface SubmittedClipData {
  id: number;
  campaign_id: number;
  creator_id: string;
  clip_url: string;
  submitted_at: string; // Corresponds to submission_date in SQL
  status: string;
  is_deleted_by_admin?: boolean;
  feedback?: string;
  rejection_type?: 'soft' | 'hard' | null;
  rejected_at?: string | null;
  is_qualified?: boolean;
  view_count?: number; // Added as per app.py's expectation for this object
  share_count?: number;
  save_count?: number;
  spread_ratio?: number;
  min_spread_ratio?: number;
  spread_qualified?: boolean;
}

export interface AcceptedClipData {
  id: number;
  campaign_id: number;
  creator_id: string;
  clip_url: string;
  submitted_at: string; // Corresponds to submitted_at in SQL
  media_id?: string;
  view_count?: number;
  caption?: string;
  instagram_posted_at?: string;
  // removed accepted_date as it's now in ClipData
}

export interface ClippingNextLevel {
  level: number;
  required_accepted_clips: number;
  required_verified_views: number;
  daily_cap: number;
  per_campaign_cap?: number | null;
}

export interface ClippingProfile {
  track?: 'clipping' | 'ugc';
  level: number;
  max_level: number;
  daily_cap: number;
  daily_used: number;
  daily_remaining: number;
  per_campaign_cap?: number | null;
  min_spread_ratio?: number | null;
  accepted_clips: number;
  verified_views: number;
  lifetime_accepted_clips: number;
  lifetime_verified_views: number;
  next_level?: ClippingNextLevel | null;
  inactivity_status: 'active' | 'dormant' | 'reset';
  days_until_dormant: number;
  days_until_reset?: number | null;
  strikes: number;
  banned?: boolean;
  cooldown_active: boolean;
  cooldown_until?: string | null;
}

export interface AffiliateNextLevel {
  level: number;
  required_accepted_demos: number;
  required_cleared_sales: number;
  max_rto_rate?: number | null;
  daily_cap: number;
  per_campaign_cap?: number | null;
}

export interface AffiliateProfile {
  track: 'affiliate';
  level: number;
  max_level: number;
  daily_cap: number;
  daily_used: number;
  daily_remaining: number;
  per_campaign_cap?: number | null;
  accepted_demos: number;
  cleared_sales: number;
  refunded_sales: number;
  rto_rate: number;
  max_rto_rate?: number | null;
  upholding_sales_30d: number;
  next_level?: AffiliateNextLevel | null;
  inactivity_status: 'active' | 'dormant' | 'demoted' | 'reset';
  days_until_dormant: number;
  days_until_reset?: number | null;
  strikes: number;
  banned?: boolean;
  cooldown_active: boolean;
  cooldown_until?: string | null;
}

export interface CreatorProfile {
  username: string;
  email: string;
  nickname?: string;
  bio?: string;
  phone?: string;
  wallet_address?: string;
  join_date?: string;
  profile_completed: boolean;
  instagram_username?: string;
  instagram_verified?: boolean;
  instagram_account_id?: string;
  instagram_account_type?: string;
  instagram_follower_count?: number;
  avatar_url?: string;
  banner_url?: string;
  clipping_profile?: ClippingProfile;
  ugc_profile?: ClippingProfile;
  affiliate_profile?: AffiliateProfile;
  msg?: string;
}

interface CreateCampaignResponse {
  msg: string;
  campaign_id: number;
}

interface SubmitClipResponse {
  msg: string;
  clip_id: number;
}

interface DeleteResponse {
  msg: string;
}

interface UpdateClipResponse {
  msg: string;
}

export async function register({ email, password, role, username, consentGiven }: { email: string, password: string, role: string, username: string, consentGiven: boolean }): Promise<RegisterResponse> {
  try {
    const res = await apiFetch(`${API_BASE}/register`, {
      method: 'POST',
      body: JSON.stringify({ email, password, role, username, consent_given: consentGiven })
    });
    const data: RegisterResponse = await res.json();
    if (!res.ok) throw new Error(extractErrorMessage(data, 'Registration failed'));

    if (data.user_id && data.role) {
        setAuthTokens(data.user_id, data.role, data.access_token || data.token);
        if (data.wallet_address) {
          localStorage.setItem('wallet_address', data.wallet_address);
        }
    }

    return data;
  } catch (error: unknown) {
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      throw new Error('Unable to connect to the server. Please check if the backend is running.');
    }
    throw error;
  }
}

export async function login({ email, password, role, consentGiven }: { email: string, password: string, role: string, consentGiven: boolean }): Promise<LoginResponse> {
  try {
    const res = await apiFetch(`${API_BASE}/login`, {
      method: 'POST',
      body: JSON.stringify({ email, password, role, consent_given: consentGiven })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(extractErrorMessage(data, 'Login failed'));
    }
    
    if (data.user_id && data.role) {
        setAuthTokens(data.user_id, data.role, data.access_token || data.token);
        if (data.wallet_address) {
          localStorage.setItem('wallet_address', data.wallet_address);
        }
    }

    return data;
  } catch (error: unknown) {
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      throw new Error('Unable to connect to the server. Please check if the backend is running.');
    }
    throw error;
  }
}


export async function createCampaign(campaign: Omit<Campaign, 'id' | 'is_active' | 'total_view_count' | 'submitted_clips' | 'accepted_clips'> & { asset_link?: string }): Promise<CreateCampaignResponse> {
  const res = await apiFetch(`${API_BASE}/api/brand/campaigns`, {
    method: 'POST',
    body: JSON.stringify(campaign)
  });
  const data: CreateCampaignResponse = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to create campaign');
  return data;
}

export async function fetchBrandCampaigns(): Promise<Campaign[]> {
  const res = await apiFetch(`${API_BASE}/api/brand/campaigns`);
  if (!res.ok) throw new Error('Failed to fetch campaigns');
  return res.json();
}

export async function fetchAllCampaigns(): Promise<Campaign[]> {
  const res = await apiFetch(`${API_BASE}/api/campaigns`);
  if (!res.ok) throw new Error('Failed to fetch campaigns');
  return res.json();
}

export async function fetchCampaignById(id: number, nocache = false): Promise<Campaign> {
  const url = `${API_BASE}/api/campaigns/${id}${nocache ? '?nocache=true' : ''}`;
  const res = await apiFetch(url);
  if (!res.ok) throw new Error('Failed to fetch campaign');
  return res.json();
}

export async function fetchCreatorCampaigns(): Promise<Campaign[]> {
  try {
    const res = await apiFetch(`${API_BASE}/api/creator/your-campaigns`);

    if (!res.ok) {
      const errorData: ErrorResponse = await res.json().catch(() => ({}));
      throw new Error(errorData.msg || 'Failed to fetch your campaigns');
    }

    let campaigns: Campaign[] = await res.json();

    // Normalise data coming from backend for frontend expectations
    campaigns = campaigns.map((campaign: any) => {
      // Provide default category if missing
      if (!campaign.category) {
        campaign.category = 'fashion_clothing';
      }

      // Convert backend 'pending' status to frontend 'in_review'
      if (Array.isArray(campaign.submitted_clips)) {
        campaign.submitted_clips = campaign.submitted_clips.map((clip: any) => ({
          ...clip,
          status: clip.status === 'pending' ? 'in_review' : clip.status
        }));
      }

      return campaign;
    });

    return campaigns;
  } catch (error) {
    console.error('Error in fetchCreatorCampaigns:', error);
    throw error;
  }
}

export async function submitClip(data: { campaign_id: number, clip_url: string }): Promise<SubmitClipResponse> {
  const res = await apiFetch(`${API_BASE}/api/creator/submit-clip`, {
    method: 'POST',
    body: JSON.stringify(data)
  });
  const result: SubmitClipResponse = await res.json();
  if (!res.ok) throw new Error(result.msg || 'Failed to submit clip');
  return result;
}

export async function fetchCreatorClipsForCampaign(campaign_id: number): Promise<ClipData[]> {
  const res = await apiFetch(`${API_BASE}/api/creator/campaign-clips?campaign_id=${campaign_id}`);
  if (!res.ok) throw new Error('Failed to fetch submitted clips');
  return res.json();
}

export async function deleteCampaign(id: number): Promise<DeleteResponse> {
  const res = await apiFetch(`${API_BASE}/api/brand/campaigns/${id}`, {
    method: 'DELETE'
  });
  
  // If the campaign was already deleted (404), that's fine - it's already gone
  if (res.status === 404) {
    return { msg: 'Campaign already deleted or not found' };
  }
  
  // For all other error statuses, handle them as before
  if (!res.ok) {
    let errorMsg = 'Failed to delete campaign';
    try {
      const data = await res.json();
      errorMsg = data.msg || errorMsg;
    } catch (e) {
      // If we can't parse the error as JSON, use the status text
      errorMsg = res.statusText || errorMsg;
    }
    throw new Error(errorMsg);
  }
  
  // If we get here, the deletion was successful
  return { msg: 'Campaign deleted successfully' };
}

export async function deleteClip(id: number): Promise<DeleteResponse> {
  const res = await apiFetch(`${API_BASE}/api/creator/clip/${id}`, {
    method: 'DELETE'
  });
  const data: DeleteResponse = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to delete clip');
  return data;
}

export async function deleteClipAdmin(id: number): Promise<DeleteResponse> {
  const res = await apiFetch(`${API_BASE}/api/admin/clip/${id}`, {
    method: 'DELETE'
  });
  const data: DeleteResponse = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to delete clip');
  return data;
}

export async function updateCampaignBudget(id: number, payload: { budget: number }): Promise<UpdateClipResponse> {
  const res = await apiFetch(`${API_BASE}/api/brand/campaigns/${id}/budget`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  const data: UpdateClipResponse = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to update campaign budget');
  return data;
}

export async function updateCampaignRequirements(id: number, payload: { requirements: string }): Promise<UpdateClipResponse> {
  const res = await apiFetch(`${API_BASE}/api/brand/campaigns/${id}/requirements`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  const data: UpdateClipResponse = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to update campaign requirements');
  return data;
}

export async function updateCampaignDescription(id: number, payload: { description: string }): Promise<UpdateClipResponse> {
  const res = await apiFetch(`${API_BASE}/api/brand/campaigns/${id}/description`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  const data: UpdateClipResponse = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to update campaign description');
  return data;
}

export async function updateCampaignStatus(id: number, payload: { is_active: boolean }): Promise<UpdateClipResponse> {
  const res = await apiFetch(`${API_BASE}/api/brand/campaigns/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  const data: UpdateClipResponse = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to update campaign status');
  return data;
}

export async function updateCampaignViewThreshold(id: number, payload: { view_threshold: number }): Promise<UpdateClipResponse> {
  const res = await apiFetch(`${API_BASE}/api/brand/campaigns/${id}/view_threshold`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  const data: UpdateClipResponse = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to update campaign view threshold');
  return data;
}

export async function updateCampaignDeadline(id: number, payload: { deadline: string }): Promise<UpdateClipResponse> {
  const res = await apiFetch(`${API_BASE}/api/brand/campaigns/${id}/deadline`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  const data: UpdateClipResponse = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to update campaign deadline');
  return data;
}

export async function fetchBrandCampaignClips(campaignId: number): Promise<{
  campaign_id: number;
  accepted_clips: ClipData[];
  submitted_clips: ClipData[];
  all_clips: ClipData[];
}> {
  const res = await apiFetch(`${API_BASE}/api/brand/campaigns/${campaignId}/clips`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch brand campaign clips');
  return data;
}

export async function updateBrandCampaignClipStatus(
  campaignId: number,
  clipId: number,
  payload: { status: 'accepted' | 'rejected'; feedback?: string }
): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/api/brand/campaigns/${campaignId}/clips/${clipId}/status`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to update clip status');
  return data;
}

export async function fetchAdminCampaigns(): Promise<Campaign[]> {
  const res = await apiFetch(`${API_BASE}/api/admin/campaigns`, {
      });
  if (!res.ok) throw new Error('Failed to fetch admin campaigns');
  return res.json();
}

export async function adminUpdateClip(
  id: number,
  payload: { status: string; feedback?: string; rejection_type?: 'soft' | 'hard' }
): Promise<UpdateClipResponse> {
  const res = await apiFetch(`${API_BASE}/api/admin/clip/${id}`, {
    method: 'PUT',
    
    body: JSON.stringify(payload)
  });
  const data: UpdateClipResponse = await res.json();
  if (!res.ok) throw new Error(extractErrorMessage(data, 'Failed to update clip'));
  return data;
}

export async function updateSubmittedClipViewCount(
  clipId: number,
  viewCount: number,
  shareCount?: number,
  saveCount?: number
): Promise<{ msg: string; new_view_count: number; qualified_for_admin: boolean; spread_ratio?: number }> {
  const res = await apiFetch(`${API_BASE}/api/admin/submitted-clip/${clipId}/view-count`, {
    method: 'PUT',
    body: JSON.stringify({
      view_count: viewCount,
      ...(shareCount !== undefined ? { share_count: shareCount } : {}),
      ...(saveCount !== undefined ? { save_count: saveCount } : {}),
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(extractErrorMessage(data, 'Failed to update submitted clip views'));
  return data;
}

export async function fetchCreatorProfile(nocache = false): Promise<CreatorProfile> {
  try {
    const url = `${API_BASE}/api/creator/profile` + (nocache ? '?nocache=true' : '');
    const res = await apiFetch(url);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(extractErrorMessage(data, 'Failed to fetch creator profile'));
    }
    return data as CreatorProfile;
  } catch (error: unknown) {
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      throw new Error('Unable to connect to the server. Please check if the backend is running.');
    }
    throw error;
  }
}

export async function verifyInstagram(username: string): Promise<{ exists: boolean; msg?: string }> {
  const res = await apiFetch(`${API_BASE}/verify-instagram`, {
    method: 'POST',
    body: JSON.stringify({ username })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(extractErrorMessage(data, 'Failed to verify Instagram username'));
  return data;
}

export async function getInstagramAuthUrl(): Promise<{ url: string }> {
  const res = await apiFetch(`${API_BASE}/api/auth/meta/authorize`);
  const data = await res.json();
  if (!res.ok) throw new Error(extractErrorMessage(data, 'Failed to fetch Instagram authorization URL'));
  return data;
}

export async function simulateMockMetaCallback(payload: { status: 'success' | 'failure'; username?: string; error_msg?: string }): Promise<{ msg: string; username?: string }> {
  const res = await apiFetch(`${API_BASE}/api/auth/meta/mock-callback`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(extractErrorMessage(data, 'Failed to simulate Instagram callback'));
  return data;
}

export async function updateCreatorProfile(profileData: {
  nickname?: string;
  bio?: string;
  phone?: string;
  instagram_username?: string;
  avatar_url?: string;
  banner_url?: string;
}): Promise<UpdateClipResponse & { profile_completed?: boolean }> {
  try {
    const res = await apiFetch(`${API_BASE}/api/creator/profile`, {
      method: 'PUT',
      
      body: JSON.stringify(profileData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(extractErrorMessage(data, 'Failed to update profile'));
    return data;
  } catch (error: unknown) {
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      throw new Error('Unable to connect to the server. Please check if the backend is running.');
    }
    throw error;
  }
}

// --- NEW BRAND PROFILE ENDPOINTS ---

export interface BrandProfile {
  id: number;
  username: string;
  email: string;
  phone?: string;
  onboarding_status?: string;
  pan_verification_status?: string;
  pan_holder_name?: string;
  business_address?: string;
  logo_url?: string;
  banner_url?: string;
  description?: string;
  instagram_url?: string;
  youtube_url?: string;
  website_url?: string;
  category?: string;
  consent_given?: boolean;
  PII_verify_consent_given?: boolean;
  rejection_reason?: string;
  msg?: string;
}

export async function getBrandProfile(nocache = false): Promise<BrandProfile> {
  try {
    const url = `${API_BASE}/api/brand/profile` + (nocache ? '?nocache=true' : '');
    const res = await apiFetch(url);
    const data = await res.json();
    if (!res.ok) {
      throw new Error(extractErrorMessage(data, 'Failed to fetch brand profile'));
    }
    return data as BrandProfile;
  } catch (error: unknown) {
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      throw new Error('Unable to connect to the server. Please check if the backend is running.');
    }
    throw error;
  }
}

export async function updateBrandProfile(profileData: { username?: string; email?: string; phone?: string; business_address?: string }): Promise<UpdateClipResponse> {
  try {
    const res = await apiFetch(`${API_BASE}/api/brand/profile`, {
      method: 'PUT',
      
      body: JSON.stringify(profileData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(extractErrorMessage(data, 'Failed to update brand profile'));
    return data;
  } catch (error: unknown) {
    if (error instanceof TypeError && error.message === 'Failed to fetch') {
      throw new Error('Unable to connect to the server. Please check if the backend is running.');
    }
    throw error;
  }
}

export interface VerifyPanRequest {
  pan_number: string;
  pan_holder_name: string;
  business_address: string;
  PII_verify_consent_given: boolean;
}

export async function verifyBrandPan(payload: VerifyPanRequest): Promise<{ msg: string; status: string }> {
  const res = await apiFetch(`${API_BASE}/api/brand/onboarding/verify-pan`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(extractErrorMessage(data, 'PAN verification submission failed'));
  return data;
}

export interface SubmitBrandProfileRequest {
  logo_url?: string;
  banner_url?: string | null;
  description?: string;
  instagram_url?: string;
  youtube_url?: string;
  website_url?: string;
  category: "Personal Agency" | "Product Based";
}

export async function submitBrandProfile(payload: SubmitBrandProfileRequest): Promise<{ msg: string; status: string }> {
  const res = await apiFetch(`${API_BASE}/api/brand/onboarding/profile`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(extractErrorMessage(data, 'Brand profile submission failed'));
  return data;
}

export async function uploadBrandLogo(file: File): Promise<{ logo_url: string; msg: string }> {
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("File size exceeds the 5MB limit. Please upload a smaller image.");
  }
  if (!file.type.startsWith("image/")) {
    throw new Error("Only image file formats (PNG, JPG, WebP) are allowed.");
  }
  const formData = new FormData();
  formData.append('file', file);
  
  const res = await apiFetch(`${API_BASE}/api/brand/onboarding/logo`, {
    method: 'POST',
    body: formData
  });
  const data = await res.json();
  if (!res.ok) throw new Error(extractErrorMessage(data, 'Logo upload failed'));
  return data;
}

export async function adminDeleteBrand(brandId: number): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/api/admin/brands/${brandId}`, {
    method: 'DELETE'
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Brand deletion failed');
  return data;
}

export interface AdminOnboardingBrand {
  id: number;
  username: string;
  email: string;
  phone?: string;
  onboarding_status: string;
  pan_verification_status?: string;
  pan_holder_name?: string;
  business_address?: string;
  logo_url?: string;
  banner_url?: string;
  description?: string;
  instagram_url?: string;
  youtube_url?: string;
  website_url?: string;
  category?: string;
  masked_pan?: string;
  rejection_reason?: string;
}

export async function fetchAdminBrandsOnboarding(): Promise<AdminOnboardingBrand[]> {
  const res = await apiFetch(`${API_BASE}/api/admin/brands/onboarding`);
  if (!res.ok) throw new Error('Failed to fetch admin brands onboarding');
  return res.json();
}

export async function verifyBrandCompliance(brandId: number, payload: { action: 'approve' | 'reject'; reason?: string }): Promise<{ msg: string; onboarding_status: string }> {
  const res = await apiFetch(`${API_BASE}/api/admin/brands/${brandId}/verify`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to update compliance status');
  return data;
}


// --- PAYMENT ENDPOINTS ---

export interface DepositOrderResponse {
  gateway: 'cashfree' | 'razorpay';
  order_id: string;
  amount: number;
  currency?: string;
  payment_session_id?: string; // Cashfree
  key_id?: string;             // Razorpay
  simulated?: boolean;
}

export type CashfreeOrderResponse = DepositOrderResponse;

export interface VirtualAccountResponse {
  account_number: string;
  ifsc: string;
  vpa_id: string;
  bank_name?: string;
  gateway?: string;
}

export async function createDepositOrder(amount: number, gateway: string = 'onramp'): Promise<DepositOrderResponse> {
  const res = await apiFetch(`${API_BASE}/api/payments/create-deposit-order`, {
    method: 'POST',
    body: JSON.stringify({ amount, gateway })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to create deposit order');
  return data;
}

export interface VerifyDepositPayload {
  order_id?: string;
  gateway?: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
  amount?: number;
}

export async function verifyDeposit(
  payload: string | VerifyDepositPayload
): Promise<{ msg: string; new_balance: number; gateway?: string }> {
  const body = typeof payload === 'string' ? { order_id: payload } : payload;
  const res = await apiFetch(`${API_BASE}/api/payments/verify-deposit`, {
    method: 'POST',
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Payment verification failed');
  return data;
}

export async function getVirtualAccount(): Promise<VirtualAccountResponse> {
  const res = await apiFetch(`${API_BASE}/api/payments/virtual-account`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch virtual account');
  return data;
}

export async function getCreatorVirtualAccount(): Promise<VirtualAccountResponse> {
  const res = await apiFetch(`${API_BASE}/api/payments/creator/virtual-account`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch creator virtual account');
  return data;
}



// 3. ADD New Functions
export async function getWalletBalance(): Promise<WalletBalanceResponse> {
  const res = await apiFetch(`${API_BASE}/api/payments/wallet-balance`, {
      });
  if (!res.ok) throw new Error('Failed to fetch wallet balance');
  return res.json();
}

export async function allocateBudget(campaignId: number, amount: number): Promise<{
  msg: string;  
  allocated_amount: number; 
  new_wallet_balance: number; 
  new_funds_allocated: number;
  campaign_id: number; }> {
  const res = await apiFetch(`${API_BASE}/api/payments/allocate-budget`, {
    method: 'POST',
    
    body: JSON.stringify({ campaign_id: campaignId, amount })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Allocation failed');
  return data;
}

export async function reclaimBudget(campaignId: number, amount: number): Promise<{ 
  msg: string;
  reclaimed_amount: number;
  new_wallet_balance: number;
  new_funds_allocated: number;
  campaign_id: number;
 }> {
  const res = await apiFetch(`${API_BASE}/api/payments/reclaim-budget`, {
    method: 'POST',
    
    body: JSON.stringify({ campaign_id: campaignId, amount })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Reclaim failed');
  return data;
}

// --- NEW: CREATOR DISTRIBUTION & WITHDRAWAL ENDPOINTS ---

export interface DistributeFundsResponse {
  msg: string;
  campaign_id: number;
  creator_id: string;
  total_earnings: number;
  creator_share: number;
  platform_commission: number;
  view_count: number;
  new_creator_wallet: number;
  new_funds_distributed: number;
}

export async function distributeFundsToCreator(
  campaignId: number,
  creatorId: string,
  viewCount: number,
  cpv: number,
  viewThreshold: number
): Promise<DistributeFundsResponse> {
  const res = await apiFetch(`${API_BASE}/api/payments/distribute-to-creator`, {
    method: 'POST',
    
    body: JSON.stringify({
      campaign_id: campaignId,
      creator_id: creatorId,
      view_count: viewCount,
      cpv: cpv,
      view_threshold: viewThreshold
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Distribution failed');
  return data;
}

export interface CreatorWithdrawResponse {
  msg: string;
  gross_amount?: number;
  amount: number;
  tds_rate?: number;
  tds_amount?: number;
  net_amount?: number;
  tds_section?: string;
  has_pan?: boolean;
  new_balance: number;
  payout_method: string;
  destination_upi?: string;
  reference_id: string;
  utr: string;
  status: string;
}

export async function creatorWithdraw(
  amount: number,
  payoutMethod: 'upi' | 'bank' = 'upi',
  upiId?: string,
  panNumber?: string,
  bankAccount?: string,
  ifsc?: string
): Promise<CreatorWithdrawResponse> {
  const payload: any = {
    amount,
    payout_method: payoutMethod
  };

  if (payoutMethod === 'upi') {
    payload.upi_id = upiId;
  } else if (payoutMethod === 'bank') {
    payload.bank_account = bankAccount;
    payload.ifsc = ifsc;
  }

  if (panNumber) {
    payload.pan_number = panNumber;
  }

  const res = await apiFetch(`${API_BASE}/api/payments/creator-withdraw`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || data.detail || 'Withdrawal failed');
  return data;
}

export interface Transaction {
  id: number;
  user_type: string;
  user_id: string;
  campaign_id?: number;
  amount: number;
  type: string;  // 'deposit', 'allocation', 'reclaim', 'earning', 'payout', 'commission'
  status: string;  // 'pending', 'success', 'failed'
  external_txn_id?: string;
  description: string;
  created_at: string;
  campaign?: {
    name: string;
  };
}

export interface TransactionsResponse {
  msg: string;
  user_type: string;
  user_id: string;
  count: number;
  transactions: Transaction[];
  limit: number;
  offset: number;
}

export async function getTransactions(
  userType: 'brand' | 'creator',
  userId: string,
  campaignId?: number,
  txnType?: string,
  status?: string,
  limit: number = 50,
  offset: number = 0
): Promise<TransactionsResponse> {
  const params = new URLSearchParams();
  if (campaignId) params.append('campaign_id', campaignId.toString());
  if (txnType) params.append('txn_type', txnType);
  if (status) params.append('status', status);
  params.append('limit', limit.toString());
  params.append('offset', offset.toString());

  const res = await apiFetch(
    `${API_BASE}/api/payments/transactions/${userType}/${userId}?${params.toString()}`,
    {
          }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch transactions');
  return data;
}

export interface BrandRefundableSummary {
  wallet_balance: number;
  active_campaign_locks: number;
  max_refundable_amount: number;
  active_campaign_count: number;
  currency: string;
  tds_applicable: boolean;
  tds_note: string;
}

export async function getBrandRefundableSummary(): Promise<BrandRefundableSummary> {
  const res = await apiFetch(`${API_BASE}/api/brand/refundable-summary`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || data.detail || 'Failed to fetch refundable summary');
  return data;
}

export async function brandWithdrawFunds(payload: {
  amount: number;
  payout_method: 'upi' | 'bank';
  upi_id?: string;
  bank_account?: string;
  ifsc?: string;
  account_holder_name?: string;
}): Promise<{
  status: string;
  withdrawn_amount: number;
  remaining_wallet_balance: number;
  transaction_id: number;
  payout_method: string;
  tds_rate_percentage: number;
  tds_deducted: number;
  msg: string;
}> {
  const res = await apiFetch(`${API_BASE}/api/brand/withdraw-funds`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || data.detail || 'Withdrawal request failed');
  return data;
}

// --- NEW: PHASE 3 ENDPOINTS (Fund Locking with Inclusive Fees) ---

export interface RefundResponse {
  msg: string;
  campaign_id: number;
  refundable_amount: number;
  funds_allocated: number;
  funds_distributed: number;
  new_wallet_balance: number;
}

export async function refundCampaign(campaignId: number): Promise<RefundResponse> {
  const res = await apiFetch(`${API_BASE}/api/payments/refund-campaign`, {
    method: 'POST',
    
    body: JSON.stringify({ campaign_id: campaignId })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Refund failed');
  return data;
}

export interface CampaignFinancialSummary {
  funds_allocated: number;
  funds_distributed: number;
  refundable: number;
  platform_earnings: number;
  utilization_percentage: number;
}

export interface CampaignSummaryResponse {
  msg: string;
  campaign_id: number;
  budget: number;
  cpv: number;
  view_threshold: number;
  total_view_count: number;
  deadline: string;
  financial_summary: CampaignFinancialSummary;
  participation: {
    creator_count: number;
    total_clips: number;
  };
}

export async function getCampaignSummary(campaignId: number): Promise<CampaignSummaryResponse> {
  const res = await apiFetch(`${API_BASE}/api/payments/campaign-summary/${campaignId}`, {
      });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch campaign summary');
  return data;
}

export interface PendingPayout {
  creator_id: string;
  creator_name: string;
  total_views: number;
  total_earnings: number;
  already_paid: number;
  pending_amount: number;
  creator_share: number;
  platform_commission: number;
}

export interface PendingPayoutsResponse {
  msg: string;
  campaign_id: number;
  campaign_metrics: {
    cpv: number;
    view_threshold: number;
    total_campaign_views: number;
  };
  pending_count: number;
  total_pending_amount: number;
  pending_payouts: PendingPayout[];
}

export async function getPendingPayouts(campaignId: number): Promise<PendingPayoutsResponse> {
  const res = await apiFetch(`${API_BASE}/api/brand/campaigns/${campaignId}/pending-payouts`, {
      });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch pending payouts');
  return data;
}

// --- PHASE 4: PERFORMANCE LOOP ---

export interface CreatorEarnings {
  total_earned: number;
  creator_share: number;
  platform_commission: number;
  total_already_paid: number;
  pending_amount: number;
  pending_creator_share: number;
}

export interface EarningsCalculationResponse {
  msg: string;
  campaign_id: number;
  creator_id: string;
  campaign_metrics: {
    cpv: number;
    view_threshold: number;
    brand_id: string;
  };
  performance: {
    total_clips: number;
    total_views: number;
    milestones_reached: number;
  };
  earnings: CreatorEarnings;
  clips?: any[];
}

export async function calculateEarnings(
  campaignId: number,
  creatorId: string,
  includeClips: boolean = false
): Promise<EarningsCalculationResponse> {
  const params = new URLSearchParams();
  if (includeClips) params.append('include_clips', 'true');

  const res = await apiFetch(
    `${API_BASE}/api/payments/calculate-earnings/${campaignId}/${creatorId}?${params.toString()}`,
    {
          }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to calculate earnings');
  return data;
}

export interface BulkDistributionResult {
  campaign_id: number;
  creator_id: string;
  status: 'success' | 'failed';
  reason?: string;
  total_earnings?: number;
  creator_share?: number;
  platform_commission?: number;
  new_creator_wallet?: number;
}

export interface BulkDistributeResponse {
  msg: string;
  summary: {
    total_requested: number;
    successful: number;
    failed: number;
    total_distributed: number;
  };
  results: BulkDistributionResult[];
}

export async function bulkDistribute(distributions: Array<{
  campaign_id: number;
  creator_id: string;
  view_count: number;
  cpv: number;
  view_threshold: number;
}>): Promise<BulkDistributeResponse> {
  const res = await apiFetch(`${API_BASE}/api/payments/bulk-distribute`, {
    method: 'POST',
    
    body: JSON.stringify({ distributions })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Bulk distribution failed');
  return data;
}

// --- PHASE 4: VIEW COUNT TRACKING & PERFORMANCE LOOP ---

export interface UpdateViewCountResponse {
  msg: string;
  clip_id: number;
  campaign_id: number;
  old_view_count: number;
  new_view_count: number;
  view_count_diff: number;
}

export async function updateClipViewCount(clipId: number, viewCount: number): Promise<UpdateViewCountResponse> {
  const res = await apiFetch(`${API_BASE}/api/admin/clip/${clipId}/view-count`, {
    method: 'PUT',
    
    body: JSON.stringify({ view_count: viewCount })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to update view count');
  return data;
}

export interface UpdateCampaignViewsResponse {
  msg: string;
  campaign_id: number;
  old_total_views: number;
  new_total_views: number;
  view_diff: number;
  clip_count: number;
}

export async function updateCampaignViewCount(campaignId: number, totalViewCount?: number): Promise<UpdateCampaignViewsResponse> {
  const body: any = {};
  if (totalViewCount !== undefined) {
    body.total_view_count = totalViewCount;
  }

  const res = await apiFetch(`${API_BASE}/api/admin/campaign/${campaignId}/update-views`, {
    method: 'PUT',
    
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to update campaign views');
  return data;
}

export interface CreatorPerformanceMetric {
  creator_id: string;
  creator_name: string;
  total_views: number;
  clips: number;
  total_earned: number;
  total_paid: number;
  pending: number;
}

export interface CampaignPerformanceAnalytics {
  msg: string;
  campaign_id: number;
  overview: {
    total_clips: number;
    total_creators: number;
    total_views: number;
    milestones_reached: number;
    cpv: number;
    view_threshold: number;
  };
  financial: {
    funds_allocated: number;
    funds_distributed: number;
    total_earned: number;
    total_pending: number;
    utilization_percentage: number;
    remaining_budget: number;
  };
  creator_performance: CreatorPerformanceMetric[];
}

export async function getCampaignPerformanceAnalytics(campaignId: number): Promise<CampaignPerformanceAnalytics> {
  const res = await apiFetch(`${API_BASE}/api/admin/analytics/campaign-performance/${campaignId}`, {
      });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch analytics');
  return data;
}

// --- PHASE 5: PAYOUT DETAILS MANAGEMENT ---

export interface PayoutDetailsUPI {
  msg: string;
  payout_method: 'upi';
  upi_id: string;
}

export interface PayoutDetailsBank {
  msg: string;
  payout_method: 'bank';
  bank_account: string;
  ifsc: string;
  account_holder_name: string;
}

export type SavePayoutDetailsResponse = PayoutDetailsUPI | PayoutDetailsBank;

export async function savePayoutDetails(
  payoutMethod: 'upi' | 'bank',
  details: {
    upi_id?: string;
    bank_account?: string;
    ifsc?: string;
    account_holder_name?: string;
  }
): Promise<SavePayoutDetailsResponse> {
  const res = await apiFetch(`${API_BASE}/api/payments/creator/payout-details`, {
    method: 'POST',
    
    body: JSON.stringify({
      payout_method: payoutMethod,
      ...details
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to save payout details');
  return data;
}

export async function getPayoutDetails(): Promise<SavePayoutDetailsResponse | { msg: string; payout_method: null }> {
  const res = await apiFetch(`${API_BASE}/api/payments/creator/payout-details`, {
      });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch payout details');
  return data;
}

export interface VerifyPayoutDetailsResponse {
  msg: string;
  verified: boolean;
  payout_method?: 'upi' | 'bank';
  missing?: string[];
}

export async function verifyPayoutDetails(): Promise<VerifyPayoutDetailsResponse> {
  const res = await apiFetch(`${API_BASE}/api/payments/creator/verify-payout-details`, {
    method: 'POST',
    
    body: JSON.stringify({})
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Payout details verification failed');
  return data;
}

export interface WithdrawalRecord {
  id: number;
  amount: number;
  status: 'pending' | 'success' | 'failed';
  payout_method: 'upi' | 'bank';
  reference_id?: string;
  utr?: string;
  created_at: string;
  type: string;
}

export interface WithdrawalHistoryResponse {
  msg: string;
  withdrawals: WithdrawalRecord[];
  count: number;
  limit: number;
  offset: number;
}

export async function getWithdrawalHistory(
  status?: 'pending' | 'success' | 'failed',
  limit = 20,
  offset = 0
): Promise<WithdrawalHistoryResponse> {
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  params.append('limit', limit.toString());
  params.append('offset', offset.toString());

  const res = await apiFetch(`${API_BASE}/api/payments/creator/withdrawals?${params}`, {
      });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch withdrawal history');
  return data;
}

// --- NEW NOTIFICATION ENDPOINTS ---

export interface Notification {
  id?: string;
  message: string;
  type: 'clip_approved' | 'clip_rejected' | 'earning_payout' | 'withdrawal_initiated';
  timestamp: string; // ISO format
  campaign_id?: number;
  clip_id?: number;
  amount?: number;
  payout_method?: string;
  clip_thumbnail?: string;
  feedback?: string;
}

export interface NotificationsResponse {
  msg: string;
  notifications: Notification[];
}

export async function getCreatorNotifications(creatorId: string): Promise<NotificationsResponse> {
  if (!creatorId) {
    throw new Error('creatorId not provided.');
  }

  const res = await apiFetch(`${API_BASE}/api/payments/creator/notifications/${creatorId}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch creator notifications');
  return data;
}

export async function deleteCreatorNotification(notificationId: string): Promise<{ msg: string }> {
  if (!notificationId) {
    throw new Error('notificationId not provided.');
  }

  const res = await apiFetch(`${API_BASE}/api/payments/creator/notifications/${notificationId}`, {
    method: 'DELETE',
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to delete creator notification');
  return data;
}

// Note: the function `deleteCreatorNotification` is exported above as a named export.
// --- PHASE 6: COMPREHENSIVE REFUND FLOW ---

export interface RefundRequest {
  refund_id: number;
  campaign_id: number;
  type: 'mid_campaign' | 'partial_return' | 'campaign_deletion' | 'dispute_resolution';
  requested_amount: number;
  approved_amount: number | null;
  refundable_amount: number;
  status: 'pending' | 'approved' | 'rejected' | 'completed' | 'failed';
  reason: string;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface RefundRequestsResponse {
  msg: string;
  refund_requests: RefundRequest[];
  count: number;
  limit: number;
  offset: number;
}

export async function requestRefund(
  campaignId: number,
  requestedAmount: number,
  reason: string
): Promise<{
  msg: string;
  refund_id: number;
  campaign_id: number;
  requested_amount: number;
  refundable_amount: number;
  status: string;
  created_at: string;
}> {
  const res = await apiFetch(`${API_BASE}/api/payments/request-refund`, {
    method: 'POST',
    
    body: JSON.stringify({
      campaign_id: campaignId,
      requested_amount: requestedAmount,
      reason
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to request refund');
  return data;
}

export async function getRefundRequests(
  status?: 'pending' | 'approved' | 'rejected' | 'completed',
  campaignId?: number,
  limit = 20,
  offset = 0
): Promise<RefundRequestsResponse> {
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (campaignId) params.append('campaign_id', campaignId.toString());
  params.append('limit', limit.toString());
  params.append('offset', offset.toString());

  const res = await apiFetch(`${API_BASE}/api/payments/refund-requests?${params}`, {
      });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch refund requests');
  return data;
}

export interface RefundStatusResponse {
  msg: string;
  refund_id: number;
  campaign_id: number;
  status: 'pending' | 'approved' | 'rejected' | 'completed' | 'failed';
  type: string;
  requested_amount: number;
  refundable_amount: number;
  approved_amount: number | null;
  reason: string;
  rejection_reason: string | null;
  timeline: {
    created_at: string;
    updated_at: string;
    completed_at: string | null;
  };
  transaction?: {
    id: number;
    amount: number;
    status: string;
    created_at: string;
  };
}

export async function getRefundStatus(refundId: number): Promise<RefundStatusResponse> {
  const res = await apiFetch(`${API_BASE}/api/payments/refund-status/${refundId}`, {
      });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch refund status');
  return data;
}

export interface ApproveRefundResponse {
  msg: string;
  refund_id: number;
  campaign_id: number;
  approved_amount: number;
  brand_wallet_updated: number;
  status: string;
  processed_at: string;
}

export async function approveRefund(
  refundId: number,
  approvedAmount?: number,
  approvalReason?: string
): Promise<ApproveRefundResponse> {
  const res = await apiFetch(`${API_BASE}/api/payments/admin/approve-refund`, {
    method: 'POST',
    
    body: JSON.stringify({
      refund_id: refundId,
      approved_amount: approvedAmount,
      approval_reason: approvalReason
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to approve refund');
  return data;
}

export async function rejectRefund(
  refundId: number,
  rejectionReason: string
): Promise<{
  msg: string;
  refund_id: number;
  status: string;
  rejection_reason: string;
}> {
  const res = await apiFetch(`${API_BASE}/api/payments/admin/reject-refund`, {
    method: 'POST',
    
    body: JSON.stringify({
      refund_id: refundId,
      rejection_reason: rejectionReason
    })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to reject refund');
  return data;
}

export interface AuditTrailRecord {
  refund_id: number;
  brand_id: string;
  campaign_id: number;
  type: string;
  requested_amount: number;
  approved_amount: number | null;
  status: string;
  reason: string;
  created_at: string;
  completed_at: string | null;
}

export interface RefundAuditTrailResponse {
  msg: string;
  audit_trail: AuditTrailRecord[];
  count: number;
  summary: {
    total_refunded: number;
    pending_approval: number;
    limit: number;
    offset: number;
  };
}

export async function getRefundAuditTrail(
  brandId?: string,
  campaignId?: number,
  status?: string,
  limit = 50,
  offset = 0
): Promise<RefundAuditTrailResponse> {
  const params = new URLSearchParams();
  if (brandId) params.append('brand_id', brandId);
  if (campaignId) params.append('campaign_id', campaignId.toString());
  if (status) params.append('status', status);
  params.append('limit', limit.toString());
  params.append('offset', offset.toString());

  const res = await apiFetch(`${API_BASE}/api/payments/admin/refund-audit-trail?${params}`, {
      });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch refund audit trail');
  return data;
}

// Revert a failed withdrawal
export const revertFailedWithdrawal = async (transaction_id: number): Promise<{ msg: string; new_balance: number }> => {
  const res = await apiFetch(`${API_BASE}/api/payments/creator/revert-withdrawal`, {
    method: 'POST',
    
    body: JSON.stringify({ transaction_id })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to revert withdrawal');
  return data;
};

export async function requestPasswordReset(email: string): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/request-password-reset`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || data.detail || 'Failed to send reset email');
  return data;
}

export async function resetPassword(token: string, password: string): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, password })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || data.detail || 'Failed to reset password');
  return data;
}

export async function approveCampaign(campaignId: number): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/api/admin/campaigns/${campaignId}/approve`, {
    method: 'POST'
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to approve campaign');
  return data;
}

export async function rejectCampaign(campaignId: number, reason: string): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/api/admin/campaigns/${campaignId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to reject campaign');
  return data;
}

// --- NEW: Affiliate Space API functions ---

export interface AffiliateStatus {
  status: 'not_started' | 'completed';
  shopify_shop: string | null;
  has_shopify_token: boolean;
  custom_api_key: string | null;
}

export async function getAffiliateStatus(nocache = false): Promise<AffiliateStatus> {
  const url = `${API_BASE}/api/brand/affiliate/status` + (nocache ? '?nocache=true' : '');
  const res = await apiFetch(url);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch affiliate status');
  return data;
}

export async function connectShopify(shopName: string): Promise<{ url: string }> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/shopify/connect`, {
    method: 'POST',
    body: JSON.stringify({ shop_name: shopName })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to connect Shopify');
  return data;
}

export async function connectCustom(): Promise<{
  api_key: string;
  webhook_url: string;
  webhook_secret: string;
  msg: string;
}> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/custom/connect`, {
    method: 'POST'
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to activate custom API key');
  return data;
}

export interface AffiliateProduct {
  id: number;
  brand_id: number;
  name: string;
  description: string | null;
  images: string[] | null;
  product_url: string | null;
  price: number;
  variants: any[] | null;
  category: string | null;
  status: string;
  sync_source: 'shopify' | 'manual';
  external_product_id: string | null;
  created_at: string;
  updated_at: string;
}

export async function getBrandProducts(): Promise<AffiliateProduct[]> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/products`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch catalog products');
  return data;
}

export async function createManualProduct(product: {
  name: string;
  description?: string;
  price: number;
  product_url?: string;
  images?: string[];
  variants?: any[];
  category?: string;
}): Promise<AffiliateProduct> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/products`, {
    method: 'POST',
    body: JSON.stringify(product)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to add product manually');
  return data;
}

export async function updateManualProduct(id: number, product: {
  name: string;
  description?: string;
  price: number;
  product_url?: string;
  images?: string[];
  variants?: any[];
  category?: string;
}): Promise<AffiliateProduct> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(product)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to edit product');
  return data;
}

export async function deleteProduct(id: number): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/products/${id}`, {
    method: 'DELETE'
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to delete product');
  return data;
}

export async function triggerShopifySync(): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/shopify/sync`, {
    method: 'POST'
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to sync Shopify products');
  return data;
}

export interface AffiliateCampaign {
  id: number;
  brand_id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  start_date: string;
  deadline: string;
  budget: number;
  funds_allocated: number;
  funds_distributed: number;
  commission_type: 'percentage' | 'fixed';
  commission_value: number;
  creator_requirements: any;
  status: 'draft' | 'active' | 'paused' | 'ended';
  campaign_approval: 'pending_approval' | 'approved' | 'rejected';
  is_active: boolean;
  created_at: string;
  campaign_type?: string;
  products?: AffiliateProduct[];
  partners?: Array<{
    id: number;
    creator_id: number;
    username: string;
    code: string;
    status: string;
    created_at: string;
  }>;
}

export async function createAffiliateCampaign(campaign: {
  name: string;
  description?: string;
  image_url?: string;
  start_date: string;
  deadline: string;
  commission_type: 'percentage' | 'fixed';
  commission_value: number;
  min_views_threshold?: number;
  base_payout?: number;
  min_creator_level?: number;
  rto_hold_days?: number;
  require_whisper_check?: boolean;
  creator_requirements?: any;
  product_ids: number[];
  campaign_type?: string;
}): Promise<{ msg: string; campaign_id: number }> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/campaigns`, {
    method: 'POST',
    body: JSON.stringify(campaign)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || data.msg || 'Failed to create affiliate campaign');
  return data;
}

export async function getBrandAffiliateCampaigns(): Promise<AffiliateCampaign[]> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/campaigns`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch brand affiliate campaigns');
  return data;
}

export async function getAffiliateCampaignDetails(id: number): Promise<AffiliateCampaign> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/campaigns/${id}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch affiliate campaign details');
  return data;
}

export async function deleteAffiliateCampaign(id: number): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/campaigns/${id}`, {
    method: 'DELETE'
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to delete affiliate campaign');
  return data;
}

export interface CreatorAffiliateCampaign {
  id: number;
  brand_id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  deadline: string;
  commission_type: 'percentage' | 'fixed';
  commission_value: number;
  min_views_threshold?: number;
  base_payout?: number;
  min_creator_level?: number;
  rto_hold_days?: number;
  creator_requirements: any;
  campaign_type?: string;
  joined: boolean;
  application_status?: string;
  affiliate_code: string | null;
  products: Array<{
    id: number;
    name: string;
    price: number;
    images: string[] | null;
  }>;
}

export interface AffiliateDemoClip {
  id: number;
  campaign_id: number;
  creator_id?: number;
  creator_name?: string;
  clip_url: string;
  submitted_at: string | null;
  view_count: number;
  share_count: number;
  save_count: number;
  spread_ratio: number;
  min_spread_ratio: number;
  spread_qualified?: boolean;
  min_views_threshold?: number;
  is_qualified?: boolean;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  rejection_type?: 'soft' | 'hard' | null;
  feedback?: string | null;
  base_payout_paid: boolean;
  base_payout_amount: number;
}

export interface AdminAffiliateDemoGroup {
  id: number;
  name: string;
  min_views_threshold: number;
  base_payout: number;
  rto_hold_days: number;
  waiting_below_threshold_count: number;
  submitted_demos: AffiliateDemoClip[];
  accepted_demos: AffiliateDemoClip[];
}

export async function getCreatorAffiliateCampaigns(): Promise<CreatorAffiliateCampaign[]> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/creator/campaigns`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || data.msg || 'Failed to fetch creator affiliate campaigns');
  return data;
}

export async function getCreatorAffiliateCampaignById(campaignId: number): Promise<CreatorAffiliateCampaign> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/creator/campaigns/${campaignId}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || data.msg || 'Affiliate campaign not found');
  return data;
}

export async function joinAffiliateCampaign(campaignId: number): Promise<{
  msg: string;
  affiliate_code: string;
  referral_url: string;
}> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/creator/join-campaign`, {
    method: 'POST',
    body: JSON.stringify({ campaign_id: campaignId })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || data.msg || 'Failed to join affiliate campaign');
  return data;
}

export async function allocateAffiliateBudget(campaignId: number, amount: number): Promise<any> {
  const res = await apiFetch(`${API_BASE}/api/payments/affiliate/allocate-budget`, {
    method: 'POST',
    body: JSON.stringify({ campaign_id: campaignId, amount })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to allocate budget');
  return data;
}

export async function reclaimAffiliateBudget(campaignId: number, amount: number): Promise<any> {
  const res = await apiFetch(`${API_BASE}/api/payments/affiliate/reclaim-budget`, {
    method: 'POST',
    body: JSON.stringify({ campaign_id: campaignId, amount })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to reclaim budget');
  return data;
}

export async function getBrandConversions(): Promise<any[]> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/conversions`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch conversion events');
  return data;
}

export async function getCreatorConversions(): Promise<any[]> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/creator/conversions`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch creator conversion events');
  return data;
}

export async function submitAffiliateDemo(
  campaignId: number,
  clipUrl: string,
  instagramPostedAt?: string
): Promise<{ msg: string; demo_id: number; min_views_threshold: number }> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/creator/submit-demo`, {
    method: 'POST',
    body: JSON.stringify({
      campaign_id: campaignId,
      clip_url: clipUrl,
      instagram_posted_at: instagramPostedAt || undefined,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || data.msg || 'Failed to submit product demo reel');
  return data;
}

export async function getCreatorAffiliateDemos(campaignId: number): Promise<AffiliateDemoClip[]> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/creator/demos?campaign_id=${campaignId}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || data.msg || 'Failed to fetch affiliate demos');
  return data;
}

export async function fetchAdminAffiliateDemos(): Promise<AdminAffiliateDemoGroup[]> {
  const res = await apiFetch(`${API_BASE}/api/admin/affiliate/demos`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || data.msg || 'Failed to fetch admin affiliate demos');
  return data;
}

export async function reviewAdminAffiliateDemo(
  demoId: number,
  status: 'accepted' | 'rejected',
  feedback?: string,
  rejectionType?: 'soft' | 'hard'
): Promise<{ msg: string; base_payout_released?: number; creator_level?: number; penalty?: any }> {
  const res = await apiFetch(`${API_BASE}/api/admin/affiliate/demo/${demoId}`, {
    method: 'PUT',
    body: JSON.stringify({
      status,
      feedback: feedback || undefined,
      rejection_type: rejectionType || undefined,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || data.msg || 'Failed to review affiliate demo');
  return data;
}

export async function reviewCreatorAffiliateApplication(
  campaignId: number,
  creatorId: number,
  action: "approve" | "reject"
): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/campaigns/${campaignId}/review-creator`, {
    method: 'POST',
    body: JSON.stringify({ creator_id: creatorId, action })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to review creator application');
  return data;
}

export async function fetchAdminAffiliateCampaigns(): Promise<any[]> {
  const res = await apiFetch(`${API_BASE}/api/admin/affiliate/campaigns`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch admin affiliate campaigns');
  return data;
}

export async function approveAffiliateCampaign(campaignId: number): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/api/admin/affiliate/campaigns/${campaignId}/approve`, {
    method: 'POST'
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to approve affiliate campaign');
  return data;
}

export async function rejectAffiliateCampaign(campaignId: number, reason: string): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/api/admin/affiliate/campaigns/${campaignId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ reason })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to reject affiliate campaign');
  return data;
}

export async function updateAffiliateCampaign(
  id: number,
  campaign: {
    name?: string;
    description?: string;
    image_url?: string;
    start_date?: string;
    deadline?: string;
    commission_type?: 'percentage' | 'fixed';
    commission_value?: number;
    creator_requirements?: any;
    product_ids?: number[];
    campaign_type?: string;
  }
): Promise<{ msg: string; campaign_id: number }> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/campaigns/${id}`, {
    method: 'PUT',
    body: JSON.stringify(campaign)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to update affiliate campaign');
  return data;
}

export async function getCRMPartners(): Promise<any[]> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/crm/partners`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch CRM partners');
  return data;
}

export async function getMappingClicks(mappingId: number): Promise<any[]> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/mappings/${mappingId}/clicks`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch mapping click logs');
  return data;
}

export async function getMappingConversions(mappingId: number): Promise<any[]> {
  const res = await apiFetch(`${API_BASE}/api/brand/affiliate/mappings/${mappingId}/conversions`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch mapping conversion logs');
  return data;
}


// --- Creator Storefront API Types & Functions ---

export interface CreatorStoreConfig {
  banner_url: string | null;
  bio: string | null;
}

export interface PromotedProduct {
  id: number;
  product_id: number;
  affiliate_mapping_id: number;
  affiliate_code: string;
  total_clicks: number;
  name: string;
  price: number;
  image_url: string | null;
  product_url?: string | null;
  description: string | null;
}

export interface CreatorStoreData {
  store: CreatorStoreConfig;
  promoted_products: PromotedProduct[];
}

export interface EligibleProduct {
  product_id: number;
  name: string;
  price: number;
  image_url: string | null;
  description: string | null;
  campaign_name: string;
  affiliate_mapping_id: number;
  is_promoted: boolean;
  affiliate_code: string | null;
}

export interface PublicStoreData {
  creator: {
    username: string;
    nickname: string;
  };
  store: CreatorStoreConfig;
  promoted_products: Omit<PromotedProduct, 'id' | 'affiliate_mapping_id' | 'total_clicks'>[];
}

const MOCK_PUBLIC_STORES: Record<string, PublicStoreData> = {
  riaunfiltered: {
    creator: {
      username: 'riaunfiltered',
      nickname: 'Ria Sharma'
    },
    store: {
      banner_url: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1600&q=80',
      bio: 'Beauty, fragrance, and everyday glow picks I would actually keep on my shelf.'
    },
    promoted_products: [
      {
        product_id: 101,
        affiliate_code: 'MOCK-RIA-MINIMALIST',
        name: 'Minimalist SPF 50 Sunscreen',
        price: 399,
        image_url: 'https://m.media-amazon.com/images/I/51YTdG8RPSL._SL1000_.jpg',
        product_url: 'https://www.amazon.in/Minimalist-Sunscreen-Multi-Vitamins-Cream/dp/B09FPS9D5T',
        description: 'Lightweight daily sunscreen pick for creators shooting outdoors or under studio lights.'
      },
      {
        product_id: 102,
        affiliate_code: 'MOCK-RIA-MAYBELLINE',
        name: 'Maybelline Fit Me Matte + Poreless Foundation',
        price: 490,
        image_url: 'https://m.media-amazon.com/images/I/31VJdsZMnGL._SL1000_.jpg',
        product_url: 'https://www.amazon.in/Maybelline-Poreless-Liquid-Foundation-Control/dp/B0BRKCH48H',
        description: 'A compact base product for quick GRWM clips, reels, and creator touch-ups.'
      }
    ]
  },
  ashokkumar: {
    creator: {
      username: 'AshokKumar',
      nickname: 'Ashok Kumar'
    },
    store: {
      banner_url: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1600&q=80',
      bio: 'Minimal fashion edits, daily wear, and clean monochrome creator gear.'
    },
    promoted_products: [
      {
        product_id: 201,
        affiliate_code: 'MOCK-RIYA-EARBUDS',
        name: 'boAt Airdopes True Wireless Earbuds',
        price: 1299,
        image_url: 'https://m.media-amazon.com/images/I/61bcY1YYXoL._SL1000_.jpg',
        product_url: 'https://www.amazon.in/Airdopes-141-Playtime-Resistance-Bluetooth/dp/B09N3ZNHTY',
        description: 'Easy audio pick for shooting outfit transitions, voiceovers, and commute content.'
      },
      {
        product_id: 202,
        affiliate_code: 'MOCK-RIYA-FITME',
        name: 'Maybelline Fit Me Foundation',
        price: 490,
        image_url: 'https://m.media-amazon.com/images/I/31VJdsZMnGL._SL1000_.jpg',
        product_url: 'https://www.amazon.in/Maybelline-Poreless-Liquid-Foundation-Control/dp/B0BRKCH48H',
        description: 'Creator-kit essential for quick camera-ready styling.'
      }
    ]
  },
  karanvibe: {
    creator: {
      username: 'karanvibe',
      nickname: 'Karan Patel'
    },
    store: {
      banner_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1600&q=80',
      bio: 'Tech, lifestyle, audio, and desk-friendly creator setup recommendations.'
    },
    promoted_products: [
      {
        product_id: 301,
        affiliate_code: 'MOCK-KARAN-EARBUDS',
        name: 'Nicosure Nicotine Lozenges - 2mg (Ice Mint Flavor)',
        price: 306,
        image_url: 'https://nicosure.in/wp-content/uploads/2020/03/FOP-Thummbnail-D2C-1.webp',
        product_url: 'https://nicosure.in/product/icemint-lozenges/',
        description: 'Nico sure gum,reduces nicotine cravings, and helps you stay focused during long editing sessions.'
      },
            {
        product_id: 301,
        affiliate_code: 'MOCK-KARAN-EARBUDS',
        name: 'Nicosure Nicotine Gums - 2mg (Paan Bliss)',
        price: 479,
        image_url: 'https://nicosure.in/wp-content/uploads/2025/05/Paan_FOP_D2C.webp',
        product_url: 'https://nicosure.in/product/paan-gums/',
        description: 'Nico sure gum,reduces nicotine cravings, and helps you stay focused during long editing sessions (Paan flavour).'
      },
            {
        product_id: 301,
        affiliate_code: 'MOCK-KARAN-EARBUDS',
        name: 'Nicosure Icemint Lozenges (2mg) Container Pack',
        price: 409,
        image_url: 'https://nicosure.in/wp-content/uploads/2025/05/Lozenges-Container-1.webp',
        product_url: 'http://nicosure.in/product/nicosure-icemint-lozenges-2mg-container-pack/',
        description: 'Nico sure gum,reduces nicotine cravings, and helps you stay focused during long editing sessions.'
      },
    ]
  },
  ananyaglow: {
    creator: {
      username: 'ananyaglow',
      nickname: 'Ananya Roy'
    },
    store: {
      banner_url: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=1600&q=80',
      bio: 'Skincare-first creator picks for glow routines, campaign prep, and everyday content days.'
    },
    promoted_products: [
      {
        product_id: 401,
        affiliate_code: 'MOCK-ANANYA-SPF',
        name: 'Minimalist SPF 50 Sunscreen',
        price: 399,
        image_url: 'https://m.media-amazon.com/images/I/51YTdG8RPSL._SL1000_.jpg',
        product_url: 'https://www.amazon.in/Minimalist-Sunscreen-Multi-Vitamins-Cream/dp/B09FPS9D5T',
        description: 'Daily SPF for creators who film outdoors, near windows, or under bright lights.'
      },
      {
        product_id: 402,
        affiliate_code: 'MOCK-ANANYA-BASE',
        name: 'Maybelline Fit Me Matte + Poreless Foundation',
        price: 490,
        image_url: 'https://m.media-amazon.com/images/I/31VJdsZMnGL._SL1000_.jpg',
        product_url: 'https://www.amazon.in/Maybelline-Poreless-Liquid-Foundation-Control/dp/B0BRKCH48H',
        description: 'A quick base product for beauty demos and campaign shoot days.'
      }
    ]
  },
  meeraedits: {
    creator: {
      username: 'meeraedits',
      nickname: 'Meera Kapoor'
    },
    store: {
      banner_url: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1600&q=80',
      bio: 'Editing desk, creator tools, and small upgrades that make content days smoother.'
    },
    promoted_products: [
      {
        product_id: 501,
        affiliate_code: 'MOCK-MEERA-EARBUDS',
        name: 'boAt Airdopes 141 Bluetooth Earbuds',
        price: 1299,
        image_url: 'https://m.media-amazon.com/images/I/61bcY1YYXoL._SL1000_.jpg',
        product_url: 'https://www.amazon.in/Airdopes-141-Playtime-Resistance-Bluetooth/dp/B09N3ZNHTY',
        description: 'A simple audio pick for editing, previewing reels, and creator calls.'
      }
    ]
  },
  devanshdesk: {
    creator: {
      username: 'devanshdesk',
      nickname: 'Devansh Rao'
    },
    store: {
      banner_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1600&q=80',
      bio: 'Budget tech and desk essentials for filming, editing, and staying consistent.'
    },
    promoted_products: [
      {
        product_id: 601,
        affiliate_code: 'MOCK-DEVANSH-EARBUDS',
        name: 'boAt Airdopes True Wireless Earbuds',
        price: 1299,
        image_url: 'https://m.media-amazon.com/images/I/61bcY1YYXoL._SL1000_.jpg',
        product_url: 'https://www.amazon.in/Airdopes-141-Playtime-Resistance-Bluetooth/dp/B09N3ZNHTY',
        description: 'Wireless earbuds for editing checks, client calls, and quick creator travel.'
      }
    ]
  },
  ishaglowfile: {
    creator: {
      username: 'ishaglowfile',
      nickname: 'Isha Menon'
    },
    store: {
      banner_url: 'https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=1600&q=80',
      bio: 'Skincare prep, everyday base products, and camera-ready glow routines.'
    },
    promoted_products: [
      {
        product_id: 701,
        affiliate_code: 'MOCK-ISHA-SPF',
        name: 'Minimalist SPF 50 Sunscreen',
        price: 399,
        image_url: 'https://m.media-amazon.com/images/I/51YTdG8RPSL._SL1000_.jpg',
        product_url: 'https://www.amazon.in/Minimalist-Sunscreen-Multi-Vitamins-Cream/dp/B09FPS9D5T',
        description: 'Light daily sunscreen for prep routines before long content days.'
      },
      {
        product_id: 702,
        affiliate_code: 'MOCK-ISHA-FITME',
        name: 'Maybelline Fit Me Foundation',
        price: 490,
        image_url: 'https://m.media-amazon.com/images/I/31VJdsZMnGL._SL1000_.jpg',
        product_url: 'https://www.amazon.in/Maybelline-Poreless-Liquid-Foundation-Control/dp/B0BRKCH48H',
        description: 'Quick base product for beauty reviews, try-ons, and GRWM clips.'
      }
    ]
  },
  zoyafits: {
    creator: {
      username: 'zoyafits',
      nickname: 'Zoya Khan'
    },
    store: {
      banner_url: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1600&q=80',
      bio: 'Fashion finds, compact creator bags, and everyday styling picks.'
    },
    promoted_products: [
      {
        product_id: 801,
        affiliate_code: 'MOCK-ZOYA-BASE',
        name: 'Maybelline Fit Me Matte + Poreless Foundation',
        price: 490,
        image_url: 'https://m.media-amazon.com/images/I/31VJdsZMnGL._SL1000_.jpg',
        product_url: 'https://www.amazon.in/Maybelline-Poreless-Liquid-Foundation-Control/dp/B0BRKCH48H',
        description: 'A small creator bag essential for quick fit checks and events.'
      }
    ]
  },
  nikhilnomad: {
    creator: {
      username: 'nikhilnomad',
      nickname: 'Nikhil Verma'
    },
    store: {
      banner_url: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1600&q=80',
      bio: 'Travel-friendly tech and creator kit picks for long shoot days.'
    },
    promoted_products: [
      {
        product_id: 901,
        affiliate_code: 'MOCK-NIKHIL-EARBUDS',
        name: 'boAt Airdopes 141 Bluetooth Earbuds',
        price: 1299,
        image_url: 'https://m.media-amazon.com/images/I/61bcY1YYXoL._SL1000_.jpg',
        product_url: 'https://www.amazon.in/Airdopes-141-Playtime-Resistance-Bluetooth/dp/B09N3ZNHTY',
        description: 'Portable audio for travel edits, long rides, and location shoot days.'
      },
      {
        product_id: 902,
        affiliate_code: 'MOCK-NIKHIL-SPF',
        name: 'Minimalist SPF 50 Sunscreen',
        price: 399,
        image_url: 'https://m.media-amazon.com/images/I/51YTdG8RPSL._SL1000_.jpg',
        product_url: 'https://www.amazon.in/Minimalist-Sunscreen-Multi-Vitamins-Cream/dp/B09FPS9D5T',
        description: 'Travel SPF for outdoor content and bright shoot locations.'
      }
    ]
  }
};

export async function getCreatorStore(): Promise<CreatorStoreData> {
  const res = await apiFetch(`${API_BASE}/api/creator/store`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch creator storefront');
  return data;
}

export async function updateCreatorStore(payload: { banner_url?: string | null; bio?: string | null }): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/api/creator/store`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to update creator storefront');
  return data;
}

export async function getEligibleProducts(): Promise<EligibleProduct[]> {
  const res = await apiFetch(`${API_BASE}/api/creator/store/eligible-products`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch eligible products');
  return data;
}

export async function promoteProduct(productId: number, affiliateMappingId: number): Promise<{ msg: string; affiliate_code: string }> {
  const res = await apiFetch(`${API_BASE}/api/creator/store/products`, {
    method: 'POST',
    body: JSON.stringify({ product_id: productId, affiliate_mapping_id: affiliateMappingId })
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to promote product');
  return data;
}

export async function unpromoteProduct(productId: number): Promise<{ msg: string }> {
  const res = await apiFetch(`${API_BASE}/api/creator/store/products/${productId}`, {
    method: 'DELETE'
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to unpromote product');
  return data;
}

export async function getPublicStore(username: string): Promise<PublicStoreData> {
  const mockStore = MOCK_PUBLIC_STORES[username.toLowerCase()];
  if (mockStore) return mockStore;

  const res = await apiFetch(`${API_BASE}/api/public/store/${username}`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.msg || 'Failed to fetch public storefront');
  return data;
}

export interface BrandTaxInfo {
  gstin?: string;
  legal_business_name?: string;
  billing_address?: string;
  state_code?: string;
  extracted_pan?: string;
  updated_at?: string;
}

export interface BrandTaxInvoice {
  invoice_id: string;
  transaction_id: number;
  external_txn_id?: string;
  date: string | null;
  gross_amount: number;
  taxable_amount: number;
  gst_rate: string;
  gst_amount: number;
  cgst: number;
  sgst: number;
  description: string;
  status: string;
}

export interface BrandTaxInvoicesResponse {
  tax_info: BrandTaxInfo;
  has_gstin: boolean;
  invoices: BrandTaxInvoice[];
}

export interface UpdateBrandTaxDetailsPayload {
  gstin: string;
  legal_business_name: string;
  billing_address: string;
}

export async function getBrandTaxInvoices(): Promise<BrandTaxInvoicesResponse> {
  const res = await apiFetch(`${API_BASE}/api/brand/tax-invoices`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || data.msg || 'Failed to fetch tax invoices');
  return data;
}

export async function updateBrandTaxDetails(payload: UpdateBrandTaxDetailsPayload): Promise<{ msg: string; tax_info: BrandTaxInfo }> {
  const res = await apiFetch(`${API_BASE}/api/brand/tax-invoices`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || data.msg || 'Failed to save GST details');
  return data;
}



