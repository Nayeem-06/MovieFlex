# MovieFlex

Discover Movies. Explore Details. Find Where to Watch.

A responsive movie discovery and information platform built with **HTML5, CSS3 and Vanilla JavaScript**, backed by **Supabase** (Postgres, Auth, RLS, Storage) and deployable to **Vercel**. MovieFlex does **not** host or stream copyrighted films — trailers are official embeds and all viewing links lead to legitimate external providers.

## Run locally (no accounts needed)

MovieFlex ships in **local demo mode** with a sample catalogue, so you can run it immediately.

1. Open `index.html` in a modern browser, **or** (recommended) serve the folder:
   - With Node: `npx serve .`
   - With Python: `python -m http.server 8080`
2. Open the printed URL (e.g. `http://localhost:8080`).

Demo accounts (local mode only):

| Role  | Email                   | Password   |
|-------|-------------------------|------------|
| Admin | admin@movieflex.local   | Admin@123  |
| User  | user@movieflex.local    | User@123   |

All data in demo mode is stored in your browser's `localStorage`. Restore it anytime from **Settings → Reset Demo Data**.

## Switch to live Supabase (later)

1. Create a Supabase project; run the SQL in `database/schema.sql` and `database/policies.sql`.
2. Create a Storage bucket for posters/backdrops/avatars and apply its policies.
3. Edit `js/config.js`:
   ```js
   useSupabase: true,
   supabaseUrl: "https://YOUR-PROJECT.supabase.co",
   supabaseAnonKey: "YOUR-PUBLIC-ANON-KEY",
   ```
4. Create your admin user through Supabase Auth, then set that profile's `role` to `ADMIN` in the `profiles` table (trusted process — never self-assignable).

> The anon/publishable key is safe in the browser. **Never** put the service-role key in frontend code.

## Environment variables

| Name                        | Scope            | Secret | Purpose                              |
|-----------------------------|------------------|--------|--------------------------------------|
| `SUPABASE_URL`              | frontend (public)| no     | Supabase project URL                 |
| `SUPABASE_ANON_KEY`         | frontend (public)| no     | Anon / publishable key               |
| `TMDB_API_KEY`              | Vercel function  | yes    | TMDB metadata proxy (`/api/tmdb/*`)  |
| `SUPABASE_SERVICE_ROLE_KEY` | Vercel function  | yes    | Elevated server ops (if ever needed) |
| `STREAMING_API_KEY`         | Vercel function  | yes    | Optional availability provider       |

Copy `.env.example` to `.env.local` for local Vercel dev. Real secrets are git-ignored.

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. Import the repo in Vercel (framework preset: **Other**, no build command, output directory `.`).
3. Add the environment variables above.
4. Deploy. The site is served as static files; `/api/tmdb/*` runs as a serverless function.

## Project structure

```
index.html, search.html, movie.html, login.html, register.html, ... (public/user pages)
admin/            admin dashboard and management pages
assets/           images, icons, fonts
css/              global, components, responsive, admin
js/
  config.js       configuration + backend switch
  utils.js        DOM/format/validation helpers
  seed.js         local demo data
  backend.js      data-access abstraction (mock + Supabase stub)
  services.js     domain/business logic
  components.js   reusable UI + app bootstrap
  pages/          page controllers
  admin/          admin shell + controllers
api/tmdb/         TMDB serverless proxy
database/         schema, policies, seed, migrations
tests/            test plan / checks
docs/             (optional) extended documentation
vercel.json
```

## Notes

- Recommendations (similar movies, matcher) are **rule-based**, not ML.
- Missing streaming data is shown as "information is currently unavailable", never as "unavailable everywhere".
- External ratings always keep their source (IMDb / TMDB) and are never merged with CineVault community ratings.