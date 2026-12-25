# AABWATCH — Karachi's Intelligent Water Response Network

> **Don't Just Report Water Problems. Get Them Resolved.**

Built for **CodeStorm Karachi Hack Day 2026** using **100% pure JavaScript (`.js` / `.jsx`)** — React + Vite (`/client`), Node.js + Express (`/server`), Supabase (PostgreSQL, Auth, Storage, Realtime, RLS), Leaflet/OpenStreetMap, Recharts, and Google Gemini AI via the official `@google/genai` SDK.

---

## Project Structure

```text
/
  package.json                 # Unified root scripts running Express + Vite on port 3000
  vite.config.js               # Pure JS Vite configuration targeting /client
  .env.example                 # Environment variable template
  supabase/
    schema.sql                 # PostgreSQL tables, indexes, triggers, storage bucket, realtime, RLS
    seed_demo.sql              # Optional clearly labeled Karachi demo records (is_demo = TRUE)
  client/                      # React + Vite frontend (JavaScript / JSX only)
    package.json
    .env.example
    index.html
    src/
      config/                  # Supabase client, Axios client, constants
      context/                 # AuthContext, IncidentContext (Realtime + demo fallback)
      data/                    # Clearly labeled Karachi sample demo dataset
      utils/                   # Explainable scoring, geo validation, formatting, CSV export
      components/              # Navbar, AppShell, KarachiMap, AiAssistantWidget, shared UI
      pages/                   # Landing, Auth, Citizen Dashboard, Report, Map, Detail, Admin, Analytics
  server/                      # Node.js + Express backend (JavaScript ES modules only)
    package.json
    .env.example
    server.js                  # Express entry mounting /api/* and Vite middleware (dev) / dist (prod)
    config/                    # env, Gemini client, Supabase admin client
    middleware/                # Auth/Admin verification, rate limiting, validation, error handler
    services/                  # Gemini Interactions API service
    controllers/               # health, AI, admin
    routes/                    # /api/health, /api/ai/*, /api/admin/*
    utils/                     # constants, priority scoring, duplicate matching, JS syntax checker
```

---

## Environment Variables

Configure these environment variables before connecting external services:

### Server-only secrets (never expose in browser bundles)
- `GEMINI_API_KEY` — Google Gemini API key (automatically injected inside AI Studio via Settings > Secrets)
- `GEMINI_MODEL` — Defaults to `gemini-helium`
- `SUPABASE_URL` — Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key (used only by Express admin verification routes)
- `APP_URL` — Base URL for CORS origin checks

### Client public keys (`/client/.env` or root `.env`)
- `VITE_SUPABASE_URL` — Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — Your Supabase anonymous/public key
- `VITE_API_BASE_URL` — Defaults to `/api`

---

## Supabase Setup

1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run `supabase/schema.sql`. This creates:
   - `profiles`, `incidents`, `incident_history`, `notifications`, `admin_notes`
   - `public_incidents` view (hides personal reporter IDs/emails from public queries)
   - Role-escalation protection trigger + Row Level Security (RLS) policies
   - `incident-images` Storage bucket (5 MB limit, JPEG/PNG/WebP)
   - Realtime publication for `incidents`, `incident_history`, and `notifications`
3. *(Optional)* Run `supabase/seed_demo.sql` to load clearly labeled demo incidents (`is_demo = TRUE`).
4. To promote a user to admin, update their profile strictly from the Supabase SQL Editor:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-admin@example.com';
   ```
   Public sign-ups always default to `citizen` and cannot self-assign admin privileges.

---

## Running Locally

```bash
npm install
npm run dev      # Starts Express + Vite on http://localhost:3000
npm run lint     # Validates all .js and .jsx syntax
npm run build    # Builds frontend into /dist
npm start        # Runs production server serving /dist and /api/*
```

### Demo Preview Behavior
When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are not yet set, AABWATCH clearly labels all records as **Sample Data Preview** and persists actions locally in browser storage so every page (including Citizen Dashboard, Admin Console, Map, Reporting, Duplicate Detection, and Analytics) can be explored immediately. As soon as Supabase credentials are provided, it switches seamlessly to live Supabase Auth, PostgreSQL, Storage, Realtime, and RLS enforcement.
