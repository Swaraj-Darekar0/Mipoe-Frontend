/**
 * Application feature flags & integration switches.
 *
 * When live Meta OAuth App credentials (META_APP_ID / META_APP_SECRET / META_REDIRECT_URI)
 * are provisioned, set `VITE_SIMULATE_META_OAUTH=false` in `.env` (or flip `simulateOAuth`
 * to `false` below). The real `getInstagramAuthUrl()` flow remains wired cleanly alongside
 * the simulation path.
 */
export const APP_CONFIG = {
  instagram: {
    simulateOAuth:
      import.meta.env.VITE_SIMULATE_META_OAUTH !== undefined
        ? import.meta.env.VITE_SIMULATE_META_OAUTH !== "false"
        : true,
    defaultSimulatedHandle: "creatorxyz",
  },
} as const;
