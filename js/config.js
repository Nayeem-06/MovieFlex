/* =========================================================================
   MovieFlex - Application Configuration
   -------------------------------------------------------------------------
   This is the ONLY file you normally edit to switch between local mock mode
   and a live Supabase backend.

   - useSupabase = false  -> runs fully locally with in-browser mock data
                             (no accounts/keys needed). Data persists in
                             localStorage so you can click around immediately.
   - useSupabase = true   -> uses your Supabase project (Auth/Postgres/Storage).
                             Fill supabaseUrl + supabaseAnonKey first.

   NEVER put the Supabase service-role key or any secret here. Browser code
   only ever receives the public anon/publishable key.
   ========================================================================= */
window.MF = window.MF || {};

MF.config = {
  appName: "MovieFlex",
  tagline: "Discover Movies. Explore Details. Find Where to Watch.",

  /* ---- Backend selection ---- */
  useSupabase: false,
  supabaseUrl: "", // e.g. https://your-project.supabase.co
  supabaseAnonKey: "", // public anon / publishable key (safe in browser)

  /* ---- External metadata (TMDB) ---- */
  // When enabled, the frontend calls /api/tmdb/* (a Vercel serverless function
  // that keeps the real TMDB key server-side). Leave false for local-only use.
  tmdbEnabled: false,

  /* ---- Behaviour ---- */
  defaultCountryId: "bd", // ISO2 of the default streaming country
  itemsPerPage: 12,
  maxUploadBytes: 5 * 1024 * 1024, // 5 MB poster/backdrop/avatar limit
  allowedImageTypes: ["image/jpeg", "image/png", "image/webp"],

  /* ---- Demo accounts (MOCK MODE ONLY, clearly labelled in the UI) ----
     These exist only in the local seed. In live Supabase mode real accounts
     are created through Supabase Auth and these are ignored. */
  demo: {
    admin: { email: "admin@movieflex.local", password: "Admin@123" },
    user: { email: "user@movieflex.local", password: "User@123" },
  },

  storageKey: "movieflex_db_v2",
  sessionKey: "movieflex_session_v1",
};