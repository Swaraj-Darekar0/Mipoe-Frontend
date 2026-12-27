# STATE_FLOW.md – Data Flow & State Management

## Overview
- **API Layer:** All backend communication is handled via `/src/lib/api.ts` (FastAPI backend).
- **State Management:**
  - **Zustand:** Used for global state (user, auth, session, etc.).
  - **React Query:** Used for data fetching, caching, and background updates.
- **Hooks:** Custom hooks in `/src/hooks/` encapsulate logic for device detection, toasts, and API integration.

## Data Flow
1. **Page/Container Component** triggers a data fetch (e.g., on mount or user action).
2. **API Call** is made via `/src/lib/api.ts` (using fetch/axios or React Query hooks).
3. **State Update:**
   - If using React Query, data is cached and available via hooks.
   - If using Zustand, state is updated directly and available app-wide.
4. **UI Components** receive data via props or context, rendering the latest state.

## Example
- **Login Flow & Cookie Session:**
  - `/src/pages/Login.tsx` calls login endpoint. On success, the backend sets an HttpOnly cookie session and returns user metadata (saved in `localStorage` for driving client-side UI).
  - **API Fetch (`api.ts`)**: Requests default to `options.credentials = 'include'` so cookies are sent automatically. If a request returns `401 Unauthorized`, the client clears user metadata and redirects to `/login`.
  - **OAuth Callback (`AuthCallback.tsx`)**: Exchanges Supabase Google login credentials with the FastAPI backend, which verifies the identity, sets the local `access_token` cookie, and registers metadata.

- **Creator Onboarding & Instagram Linkage Flow:**
  - `/src/pages/creator/CompleteProfile.tsx` collects `nickname`, `bio`, and `phone`.
  - The "Connect Instagram" button calls `getInstagramAuthUrl()` to get the Meta OAuth page URL (or Sandbox URL if credentials are not configured).
  - The Meta OAuth callback redirects back to the backend `/api/auth/meta/callback`, which exchanges the authorization code, verifies a linked Instagram Professional/Business account, saves the encrypted tokens to the database, and redirects the browser back to the onboarding page with `?success=true` or `?error=msg`.
  - **Developer Sandbox Mode**: If Meta app credentials are not set, the browser redirects to `/creator/complete-profile?mock_oauth=true`. This launches a modal allowing the developer to simulate a professional account linkage (calls `/api/auth/meta/mock-callback` with status success) or a personal account rejection.
  - Form submission is locked until the Instagram account is successfully linked and verified.

- **Brand Onboarding & Social Media Linkage Flow:**
  - `/src/components/brand/BrandOnboarding.tsx` performs PAN card validation and collects brand profile customizations.
  - **Logo File Upload Flow**: Brand onboarding replaces text inputs with an image file input (supporting source images up to 25MB). The frontend validates format (JPG, PNG, WebP) and size, then center-crops and compresses the image browser-side using HTML5 Canvas to an **up to 720x720px WebP** format. A local object URL is generated to render an instant live mockup preview. The tiny compressed WebP file (~50KB) is then uploaded to the backend upload endpoint `/api/brand/onboarding/logo`, which validates, re-encodes, and saves the file to Supabase storage.
  - Connecting Instagram and YouTube channels is **mandatory** for completing profile setup.
  - **Developer Sandbox Mode**: Connect buttons open a sandbox simulation modal allowing the user to select "Simulate OAuth Success" (which populates the profile fields with `@brand_instagram` / `Brand Official Channel` handles and saves them to the database) or "Simulate OAuth Failure" (resulting in connection cancel notifications).

- **Web 2.5 Authentication & Embedded Smart Account Flow:**
  - Login/Register pages (`Login.tsx`, `Register.tsx`) provide 1-click "Continue with Google" powered by Privy (`@privy-io/react-auth`).
  - Upon Google OAuth completion, Privy provisions a non-custodial MPC smart account on Base L2 (`user.wallet.address`).
  - The client extracts the Privy verification token and dispatches `syncPrivyUser()` (`POST /api/auth/privy-sync`), passing role, email, and wallet address.
  - The FastAPI backend validates the token, upserts the `Creator` or `Brand` record in PostgreSQL, links the EVM wallet address, issues an HttpOnly session cookie (`access_token`), and returns user session metadata.
  - The user is seamlessly routed to the appropriate dashboard without exposure to crypto seed phrases or gas fees.

- **Brand Zero-Fee Deposit Flow (Option B):**
  - Brands navigate to `src/pages/brand/AddFunds.tsx` featuring a 2-column Bento layout.
  - The left column handles instant UPI deposits via `onramp.money`. The brand enters INR amount and clicks "Proceed to UPI Payment".
  - The frontend calls `api.createDepositOrder({ amount, gateway: "onramp" })`. Under Option B, WeScroll absorbs onramp processing fees, guaranteeing 100% budget credit (`platform_fee: 0.0`).
  - The returned hosted widget URL is launched in a modal using `src/utils/payments/onramp/index.ts`. On completion, Onramp emits a webhook and callback, crediting the brand's wallet balance.
  - The right column provides the brand's embedded Base L2 EVM address and QR code for direct USDC transfers.

- **Creator Just-In-Time (JIT) Dynamic TDS Withdrawal Flow:**
  - Zero upfront bank account or PAN friction during creator onboarding (`CompleteProfile.tsx` takes under 10 seconds).
  - When withdrawing from `src/pages/creator/Wallet.tsx`, the creator enters their payout amount and UPI ID.
  - A real-time **Dynamic Tax Card** evaluates PAN status:
    - If PAN is unverified: Discloses 20% penalty TDS deduction under Section 206AA, prompting the creator to add PAN to save 19% tax.
    - An inline action allows creators to enter and verify their PAN on-the-fly (`POST /api/auth/verify-pan`), immediately dropping TDS to 1% under Section 194S.
  - The creator confirms the transaction breakdown and submits `api.creatorWithdraw({ amount, upi_id, pan_number })`.
  - The backend records gross amount, TDS deduction, and net amount in `creator_transactions`, updates the ledger atomically, and triggers off-ramp disbursement.

- **DPDP Act / GDPR PII Scrubbing Flow:**
  - Users can delete their account via profile settings or `DELETE /api/auth/account`.
  - The backend marks `is_deleted = TRUE`, timestamps `deleted_at`, and pseudonymizes personal PII (`deleted_{id}_{timestamp}@anonymized.wescroll`).
  - The session JWT `jti` is blocklisted in Redis DB 2, while financial transaction ledger records are retained intact to meet the 6-year statutory audit retention requirement.
  - Subsequent API requests using deleted credentials return `HTTP 401/403 Forbidden`.

- **Clipper & UGC Engines (10k Verification Gate, R_spread on UGC, Payouts & Levels 1–10):**
  - Submitted clips for both `clipping` and `influencer` (UGC) campaigns are rate-gated by independent `clipping_level` / `ugc_level` tiers (`2/day` at Level 1 up to `30/day` at Level 10, with per-campaign sub-caps from Level 3+).
  - Clips below the 10,000-view baseline show `Waiting · Qualifying` with current views in `CampaignView.tsx` and stay hidden from `Admin.tsx`.
  - Once a clip crosses 10,000 views, it surfaces in `Admin.tsx` (with `R_spread = (Shares + Saves) / Views` checked exclusively on UGC, never on Clipping) for `Approve`, `Soft Reject` (24h cooldown), or `Hard Reject` (+1 strike, -2 levels, 72h lock).
  - Acceptance unlocks Clipping retroactive CPV milestones or UGC `base_payout` (`₹1,000+`) + `+1K` incremental CPV, and advances level progress.
  - `Profile.tsx` displays a minimal `Creator Tiers` card with a `Clipping` | `UGC` toggle, daily limits, next-level progress bars, and the universal 30-day inactivity + 7-day dormant grace → Level 1 reset shield.

## Maintenance
- **Responsive Creator Campaign Grid**: `MarketplaceExplorer.tsx`, `Campaigns.tsx`, `AffiliateCampaigns.tsx`, and `Dashboard.tsx` render 2 columns on mobile (`grid-cols-2`) and dynamically adjust columns on tablet/desktop (`sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]`), paired with compact mobile card typography in `CampaignCard.tsx` and `AffiliateCampaignCard.tsx` so campaigns appear above the fold with lower cognitive load.
- Any new API endpoint or stateful feature must update this file with its data flow pattern.
- **Affiliate Type B State Flow (Creator Tiers, Demo Gate & RTO Escrow)**:
  - `Profile.tsx` renders all 3 creator tracks (`Clipping | UGC | Affiliate`) inside the single `Creator Tiers` segmented card using `clipping_profile`, `ugc_profile`, and `affiliate_profile` from `fetchCreatorProfile()`.
  - `AffiliateCampaigns.tsx` & `BrandAffiliateCampaignAnalytics.tsx` configure and display Type B floors (`base_payout >= 1000`, `min_views_threshold >= 2500`, `rto_hold_days` `3–14d`, commission `>= 10%` or `>= ₹100`).
  - `AffiliateCampaignView.tsx` fetches directly via `getCreatorAffiliateCampaignById()` (with list fallback), submits product demos via `submitAffiliateDemo()`, polls status badges (`Qualifying <2.5K` / `In Admin Queue` / `Approved · ₹Base`), and surfaces `Pending RTO Hold` vs `Cleared` vs `RTO Cancelled` vs `Blocked · Self-Order` states. `AffiliateCampaigns.tsx` cleanly imports `MetricCell` alongside `PortalPageHeader` for both Guest and Creator views.
  - `Admin.tsx` segments `Affiliate Approvals` into `Campaigns | Product Demos`, enabling Admin Accept (`₹Base` honorarium unlock) / Soft Reject / Hard Reject on `2,500+`-view Affiliate demos.

