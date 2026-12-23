# DamnUncorked — Backlog

A prioritized list of features and tasks. Work top-to-bottom within each phase.
Check boxes as items are completed. Claude Code reads this file at the start of each session.

---

## Phase 1 — Auth & Infrastructure
*Nothing else ships without this. Do these in order.*

- [x] Set up Google OAuth provider in Supabase dashboard
- [x] Configure allowed redirect URLs in Supabase (localhost:3000 + Vercel production URL)
- [x] Build `/auth/signin` page — Google OAuth button + magic link fallback
- [x] Build `/auth/callback` route handler — exchanges OAuth code for session
- [x] Write `proxy.ts` — protect all routes, redirect unauthenticated users to `/auth/signin` (Next.js 16 uses `proxy.ts` not `middleware.ts`)
- [x] On sign-in, verify user email against `allowed_users` table — reject if not listed
- [x] Add sign-out button to sidebar footer
- [x] Connect GitHub repo to Vercel, add env vars to Vercel dashboard
- [x] Add production URL to Supabase redirect allowlist + Google OAuth console

---

## Phase 1.5 — Dependency Security (Dependabot)
*36 open Dependabot alerts on `main` as of 2026-08-31 (18 high, 17 medium, 1 low). Clear before piling on more Phase 2+ code — see https://github.com/Daniel-Peladeau/damn-uncorked/security/dependabot.*

- [x] Upgrade `next` (currently 16.2.9) to the patched release — covers the bulk of the high/medium `next` alerts (Server Actions DoS/SSRF, Turbopack middleware bypass, rewrites SSRF, cache confusion, Image Optimization DoS, internal Server Function disclosure, unbounded Edge payload)
- [x] Run a dependency audit/update pass for transitive packages and re-check remaining alerts: `brace-expansion`, `fast-uri`, `ip-address`, `js-yaml`, `nanoid`, `postcss`, `sharp`, `undici`, `hono` / `@hono/node-server`
- [x] Re-run `gh api repos/Daniel-Peladeau/damn-uncorked/dependabot/alerts` (or check the Dependabot tab) after upgrades to confirm the count has dropped, and triage/dismiss any that don't apply to how this app actually uses the package
- [ ] Full Snyk dependency review + allow Snyk to open fix/upgrade PRs (GitHub issue #92)

---

## Security — Database Hardening
*From a 2026-10-24 review of the live Supabase policies and advisors. This repo is public, so specifics are kept out of tracked files.*

- [x] Tighten RLS policies on shared tables
- [x] Apply the Supabase security-advisor cleanup migration

---

## Phase 2 — Real Data (Replace Mock)
*Requires Phase 1 complete. Work in this order — each depends on the previous.*

- [x] Wire up wine entry form — find-or-create winery, create wine + vintage + review rows
- [x] Wine list page — fetch real wines from Supabase (replace mockWines)
- [x] Wine detail page — fetch real wine + reviews from Supabase (replace mockWines.find)
- [x] Dashboard — real top wines, real stats (total, avg rating, would-buy-again count)
- [x] Remove `lib/mock-data.ts` once all pages use real data

---

## Phase 3 — Reviews
*The core of the app — Dan and Madison each log independent reviews.*

- [x] Display both users' reviews on wine detail page (side by side or tabbed)
- [x] Show combined/averaged scores where both have reviewed
- [x] Edit existing review (update form pre-populated with saved values)
- [x] "Not yet reviewed" state — prompt the current user to add their review

---

## Phase 4 — Winery Map
- [x] Implement Leaflet + react-leaflet on `/map` page
- [x] Plot all wineries with PostGIS coordinates on OpenStreetMap tiles
- [x] Clicking a pin opens a popup with winery name + link to their wines
- [x] Handle SSR: Leaflet is client-only, needs dynamic import with `ssr: false`

---

## Phase 5 — Enhancements
*Auto-fetch (PR #40) hotlinks a bottle photo from Open Food Facts by winery+wine name during entry — free, no key, but coverage is hit-or-miss (weak for boutique wines) and image QUALITY is inconsistent since it's crowd-sourced (e.g. Kim Crawford's photo has other items visible in the background). Manual upload below is still needed as the real fix for both gaps, not just a fallback for zero-coverage wines.*

- [ ] Label photo upload — Supabase Storage, URL saved to `wine_vintages.label_image_url` (GitHub issue #41)
- [x] Display label photo on wine detail page — landed as a side effect of PR #40's auto-fetch feature (`<Image>` rendering `vintage.label_image_url` in `app/(app)/wines/[id]/page.tsx`)
- [x] Wine search — filter by name, winery, region, grape, or type (GitHub issue #42)
- [x] Sort wines — by rating, vintage, date added (GitHub issue #43)
- [x] Delete review (with confirmation) (GitHub issue #44)
- [x] Delete wine (with confirmation) — limited to whoever logged it (GitHub issue #63)
- [x] Edit a wine's details after creation (GitHub issue #66)
- [x] Live winery location search when adding a wine, not just post-save geocoding (GitHub issue #68)
- [x] Value insights on the dashboard — best rated under $25 and average spend per bottle, by type; hidden until 3+ priced reviews (GitHub issue #135)
- [x] Recent activity and "Waiting for your review" on the dashboard — last 10 wines added / reviews posted with who and when; wines the other person reviewed that you haven't (GitHub issue #142)
- [x] Export wines and reviews to CSV — "Export CSV" on the Profile page; one row per review, formula-injection safe (GitHub issue #144)
- [x] Toast confirmations for saves and deletes, with a 5-second Undo on every delete (GitHub issue #138)
- [x] "Want to try" list — shared list of bottles not opened yet (name is enough); "Tried it — review" pre-fills Add Wine and clears the entry once reviewed (GitHub issue #141)

---

## Phase 6 — Polish & Deploy
- [x] Visual design refresh — "Cellar Journal" theme, shipped in phased PRs #122–#128 (GitHub issues #50, #120)
- [x] Build public landing page at `/` (GitHub issue #11)
- [ ] Mobile testing pass — browser QA at phone width done (#126, #128); remaining: real-device check, empty states on wine list + map, reduced-motion behaviour (GitHub issue #45)
- [x] Empty states — what shows when no wines are logged yet (GitHub issue #46)
- [x] Loading states — skeletons while Supabase data fetches (GitHub issue #47)
- [x] Error boundaries — graceful fallback if a page fetch fails (GitHub issue #48)
- [ ] Final Vercel production deploy + smoke test (GitHub issue #49)
- [x] Account dropdown menu in sidebar (GitHub issue #67)
- [x] Dark mode toggle — light / dark / system (GitHub issue #74)
- [x] Command palette / global search ⌘K (GitHub issue #75)
- [x] Breadcrumbs in TopBar instead of a generic "Page" title (GitHub issue #76)
- [x] Filter chips on wine list — type, would buy again, review status (GitHub issue #77)
- [x] Mobile bottom navigation with one-tap Add Wine (GitHub issue #78)
- [x] Profile page with display names — `profiles` table + `/profile` (GitHub issue #79)
- [x] Move wine search/sort into Postgres + paginate the wine list (GitHub issue #80)
- [x] View transitions — wine card tile/name morph into the wine page header, subtle cross-fade between pages, reduced-motion aware (GitHub issue #139)

---

## Scale to 100 Users
*Open the app to friends and beta testers on free tiers. Capacity table, decisions and order: GitHub issue #179. Also needed along the way: #41, #45, #49.*

**Safe foundation**
- [x] Complete database access hardening (GitHub issue #155)
- [ ] Version-control database migrations and add a staging project (GitHub issue #156)
- [ ] Add CI, automated tests and branch protection (GitHub issue #157)
- [ ] Automated off-site backups with a tested restore (GitHub issue #158)
- [ ] Replace location autocomplete and throttle outside lookups (GitHub issue #170)

**Multi-user model**
- [ ] Groups and per-review visibility: schema and access rules (GitHub issue #159)
- [ ] Make the shared wine catalog safe for many users (GitHub issue #162)
- [ ] Group management and visibility controls (GitHub issue #160)
- [ ] Replace two-person "partner" logic with groups (GitHub issue #161)
- [ ] Scope "Want to try" lists to a person or group (GitHub issue #163)
- [ ] Keep price and purchase location private by default (GitHub issue #164)
- [ ] Generalize copy and add first-run onboarding (GitHub issue #165)

**Invites and beta launch**
- [ ] Member invites with limits (GitHub issue #166)
- [ ] Set up sign-in for outside users (domain, Google, email) (GitHub issue #167)
- [ ] Privacy policy, terms and account deletion (GitHub issue #168)
- [ ] Per-user rate limits and quotas (GitHub issue #169)
- [ ] Admin tools and content reporting (GitHub issue #171)
- [ ] Error monitoring and monthly usage checks (GitHub issue #172)
- [ ] Remove queries that load every row (GitHub issue #174)
- [ ] Staged beta rollout: 5, 25, then 100 people (GitHub issue #173)

**Capacity and cost**
- [ ] Cut CPU use and auth calls per page (GitHub issue #175)
- [ ] Test with 100 users' worth of data (GitHub issue #176)

**Only when needed**
- [ ] Move to Supabase Pro when a trigger is hit (GitHub issue #177)
- [ ] Decision gate: before making any money from the app (GitHub issue #178)

---

## Completed
- [x] Next.js scaffold with TypeScript strict mode, Tailwind, shadcn/ui Nova preset
- [x] Supabase project created (US East), PostGIS enabled, full schema applied
- [x] Supabase client helpers (`lib/supabase/client.ts`, `lib/supabase/server.ts`)
- [x] App layout: sidebar, top bar, mobile hamburger menu
- [x] Core pages: Dashboard, Wines, Wine Detail, Add Wine (scaffold), About, Map (placeholder)
- [x] WineCard and PageHeader reusable components
- [x] shadcn/ui form components: Input, Textarea, Label, Checkbox, Select
- [x] Wine type moved to `lib/types/wine.ts`, fortified added to union
- [x] Sidebar active state fixed for sub-routes
- [x] Server components used correctly (no unnecessary `'use client'`)
- [x] `noUnusedLocals` / `noUnusedParameters` enforced in tsconfig
- [x] MVP PR reviewed, fixed, and merged to main
