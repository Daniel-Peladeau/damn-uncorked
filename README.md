<div align="center">

# 🍾 DamnUncorked

**A private wine logging, rating & discovery site for Dan & Madison**

![Next.js](https://img.shields.io/badge/Next.js_16-black?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React_19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-black?style=for-the-badge&logo=vercel&logoColor=white)

</div>

---

## ✨ Features

- 🍷 **Wine logging** — record every bottle with winery, vintage, type, and grape varieties (blends with percentages supported); edit or delete a wine after the fact
- 🖼️ **Label photos** — a bottle photo is looked up automatically from [Open Food Facts](https://world.openfoodfacts.org) when you log a wine
- ⭐ **Multi-criteria ratings** — score appearance, nose, palate, finish, and value independently, plus an overall 1–10
- 👥 **Independent reviews** — Dan and Madison each log, edit, or delete their own take on the same bottle, with combined scores shown side by side
- 📊 **Dashboard** — your top wines and running stats (total logged, average rating, would-buy-again count)
- 🔎 **Search, filter & sort** — find wines by name, winery, region, grape, or type; filter chips for type, would-buy-again, and review status; sort by rating, vintage, or date added
- ⌘ **Command palette** — press <kbd>⌘K</kbd> / <kbd>Ctrl K</kbd> anywhere for global search and quick navigation
- 🗺️ **Winery map** — interactive map of every winery you've tried, with location search (OpenStreetMap Nominatim) when adding a winery
- 🌗 **Light / dark / system theme**
- 📱 **Mobile-friendly** — installs to your home screen, bottom navigation with one-tap Add Wine, built to use at the table, at a winery, or on the couch
- 🔒 **Private by design** — Google OAuth or magic-link sign-in, restricted to an email allowlist

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript (strict) |
| Styling | Tailwind CSS 4 + shadcn/ui (Nova preset); Newsreader + Jost + Geist Mono |
| Icons | Lucide (`lucide-react`) |
| Command palette | `cmdk` (via shadcn `command` + `dialog`) |
| Theming | `next-themes` |
| Database | Supabase — Postgres + PostGIS, Row Level Security on every table |
| Auth | Supabase Auth — Google OAuth + magic link, email allowlist |
| Storage | Supabase Storage (wine label photos) |
| Map | Leaflet + react-leaflet + OpenStreetMap tiles, Nominatim geocoding |
| Hosting | Vercel (Hobby) |

---

## 🚀 Local Development

**Prerequisites:** Node.js 20.9+, a Supabase project, Git

```bash
# 1. Clone the repo
git clone https://github.com/Daniel-Peladeau/damn-uncorked.git
cd damn-uncorked

# 2. Install dependencies
npm install

# 3. Create .env.local with your Supabase URL and anon key (see below)

# 4. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Every route except the landing page and `/auth/*` requires a signed-in, allowlisted account.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (also type-checks) |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Generate route types and run TypeScript |
| `npm test` | Run the unit tests (needs Node.js 22) |

### Adding shadcn/ui components

The shadcn CLI is intentionally **not** a project dependency. Run it on demand:

```bash
npx shadcn@latest add <component>
```

---

## 🔑 Environment Variables

Create `.env.local` in the project root (it is git-ignored — never commit it):

```bash
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

Optional, to switch map providers. The defaults are OpenStreetMap's own services:

| Variable | What it sets |
|---|---|
| `GEOCODER_URL` | Location search endpoint. It must speak Nominatim's search API |
| `NEXT_PUBLIC_MAP_TILE_URL` | Map tile URL template. Read at build time; also update the attribution in `components/WineryMap.tsx` |

---

## 🗄️ Database

Supabase Postgres with the **PostGIS** extension enabled. The schema is built from `supabase/migrations/`; see [Changing the database](#changing-the-database). Generated types live in `lib/types/database.ts`.

| Table | Purpose |
|---|---|
| `allowed_users` | Email allowlist (Dan + Madison) |
| `wineries` | Name, region, country, website, notes, PostGIS `geography(POINT)` |
| `grapes` | Grape varieties and color |
| `wines` | An abstract wine product, linked to a winery |
| `wine_vintages` | A specific year of a wine, with label photo URL |
| `wine_grapes` | Wine ↔ grape join table (blend percentages) |
| `reviews` | One row per user per vintage, with all rating fields |

View: `winery_locations` (winery coordinates for the map).

### Changing the database

Every change is a new file in `supabase/migrations/`. Never edit one that has already been applied. Only step 2 needs Docker.

1. **Create** the file: `npx supabase@3.8.0 migration new short_description`, then write the SQL in it.
2. **Test locally:** `npx supabase@3.8.0 db start` creates a local database from the migrations; `npx supabase@3.8.0 db reset` rebuilds it after each edit. Then run the access policy tests, which must finish without an error (CI also runs them on every PR):
   ```bash
   docker exec -i supabase_db_damn-uncorked psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/access_policies.sql
   ```
3. **Update** `lib/types/database.ts`, and commit it with the migration.
4. **Merge** it in its own PR, before any code that needs it: Vercel puts code live as soon as it merges. Everything already live must keep working after the change. To remove something, merge the code that stops using it first.
5. **Staging** is automatic. The "Apply migrations" workflow (`.github/workflows/migrations.yml`) applies the migration there and runs the access policy tests.
6. **Production** waits for approval. Check the code that needs the change on its PR's Vercel preview, which uses staging. If the migration deletes or rewrites data, make a backup first. Then open the run in GitHub Actions and choose **Review deployments** → `production-database` → **Approve and deploy**. When it finishes, merge the code.

If a run doesn't finish:

- **Connection problem or paused project:** fix it, then use **Re-run failed jobs**.
- **The migration fails on staging:** it was applied nowhere, so correct the file in a new PR.
- **You reject it, or it fails on production:** staging already has it. Remove or correct the file in a new PR, then [start staging over](#staging) from `main`.

Later merges stop before production while an earlier migration is still missing there. To apply everything that's missing, run the workflow by hand from `main`; it asks for the same approval.

**One-time setup**, in GitHub → Settings → Environments. Supabase's own "Deploy to production" must stay off, or it would skip the approval.

| Environment | Deployment branches | Required reviewers | Secret `DB_URL` |
|---|---|---|---|
| `staging-database` | `main` only | none | staging's session pooler string |
| `production-database` | `main` only | the owner | production's session pooler string |

Put the real password in each string. Never add these as repository secrets, which any branch's workflow could read.

These commands use the local database unless you add `--remote`. Never add it to `db reset` for production: it erases the project.

### Staging

Staging is a separate Supabase project with made-up data only. Local development (`.env.local`) and Vercel previews should use its URL and key; production's belong only in Vercel's Production environment. Free projects pause after about a week of low activity, so it may need resuming in the dashboard first.

**Apply migrations by hand**, only needed when the workflow can't. Copy the **Session pooler** string from **Connect** in the staging project, leaving the password placeholder in it. Run the `read` lines one at a time in zsh; they keep the password out of your shell history. The password must be letters and numbers only.

```bash
read -s "PW?Staging database password: "
read "URL?Staging session pooler string: "
npx supabase@3.8.0 db push --dry-run --remote="${URL/\[*\]/$PW}"
```

If the preview lists only the migrations you expect, apply them and clear the password:

```bash
npx supabase@3.8.0 db push --remote="${URL/\[*\]/$PW}"
unset PW URL
```

**Add test data.** Add your email to `allowed_users` in the SQL editor, sign in to the app once, then follow the comment at the top of `supabase/staging-data.sql`.

**Start over**, for example after abandoning a branch whose migration was already applied. From `main`, run the two `read` lines again, run `echo $URL`, and check that the project ID after `postgres.` matches the one in the staging dashboard's address. Only then run the command below. It erases everything in that project, so afterwards add the test data again as above.

```bash
npx supabase@3.8.0 db reset --remote="${URL/\[*\]/$PW}"
```

---

## 📁 Project Structure

```
damn-uncorked/
├── app/
│   ├── page.tsx          # Public landing page
│   ├── (app)/            # Signed-in app: dashboard, wines, map, about
│   ├── api/geocode/      # Winery location search (Nominatim)
│   └── auth/             # Sign-in page + OAuth callback
├── components/           # Shared UI (forms/, layout/, ui/ = shadcn)
├── lib/
│   ├── supabase/         # Supabase clients (browser + server) and queries
│   ├── wines/            # Wine/winery/vintage find-or-create logic
│   ├── reviews/          # Review validation
│   └── types/            # Shared TypeScript types
├── docs/                 # Architecture diagram
├── public/               # Static assets
├── proxy.ts              # Auth guard (Next.js 16's replacement for middleware.ts)
├── BACKLOG.md            # Live roadmap / task tracker
└── CLAUDE.md             # AI assistant conventions (read this first)
```

---

## ⭐ Rating System

Each wine review scores five criteria independently on a **1–5 scale**, plus an overall gut-feel score out of 10:

| Criteria | What you're scoring |
|---|---|
| 👁️ Appearance | Color, clarity, bubbles |
| 👃 Nose | Aroma complexity and pleasantness |
| 👅 Palate | How it actually tastes |
| ⏱️ Finish | How long the taste lingers |
| 💰 Value | Was it worth what you paid? |
| ⭐ Overall | Your holistic 1–10 — not an average |

Reviews also capture tasting notes, food pairing, occasion, and whether you'd buy it again.

---

## 🤝 Contributing

- Never push to `main` — use `feat/…`, `fix/…`, or `chore/…` branches and open a PR
- Conventional commit messages (`feat: add wine entry form`)
- Squash-merge after CI passes, then delete the branch
- See [`CLAUDE.md`](CLAUDE.md) for full conventions and [`BACKLOG.md`](BACKLOG.md) for what's next

---

<div align="center">

Made with 🍾 by Dan & Madison

</div>
