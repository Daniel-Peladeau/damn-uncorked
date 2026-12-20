# Changelog

All notable changes to DamnUncorked are recorded here. Versions follow [Semantic Versioning](https://semver.org/).

## [0.10.0] — 2026-12-19

More to record on each bottle, a dashboard that shows what's new and what's good value, and a shared list of wines to try next.

### Reviews
- Record the price paid, where you bought it and the date tasted on each review. Date tasted defaults to today (#145)

### Dashboard
- "Waiting for your review" lists wines the other person has rated and you haven't, each with a one-tap Review button (#142)
- A recent activity feed shows the latest wines added and reviews posted (#142)
- Value insights: your best wines at or under $25, and average spend per bottle by wine type. The section appears once you have 3 priced reviews (#135)

### Want to try
- A shared list for wines you haven't opened yet. "Tried it — review" pre-fills Add Wine and removes the entry once the review saves (#141)

### Export
- Download every review as a CSV file, one row per review with the wine, winery, grapes, scores, price and notes (#144)

### Look and feel
- Toast confirmations after saving, and a 5-second Undo after deleting a wine, a review or a Want to try entry (#138)
- View transitions: a wine card's label morphs into the wine page header, and other pages cross-fade. Turned off when reduced motion is on (#139)
- Each page has its own browser tab title, and shared links show a preview image (#137)

### Security and maintenance
- Dev dependency updates for published advisories (cross-spawn, minimatch) (#132, #147)
- Documented why a Snyk Leaflet finding doesn't apply to how the map uses it (#133)

### Coming next
- Label photo upload (#41)
- Checking the app on a real phone (#45)
- Production smoke test, then 1.0 (#49)

## [0.9.0] — 2026-11-30

The first tagged release. DamnUncorked is a private wine journal for two people: log a bottle, each rate it on your own, compare notes, and see where it came from on a map.

### Logging wines
- Add a wine in one form: winery, wine, vintage, grapes (including blends with percentages) and your review. Existing wineries are reused rather than duplicated (#18, #69)
- Live winery location search while you type, so each winery lands on the map in the right place (#88)
- A bottle photo is fetched automatically from Open Food Facts when one exists (#40)
- If you have already reviewed a wine, Add Wine sends you to that review instead of creating a duplicate (#99)
- Edit a wine's details after saving, and delete a wine you logged (#69, #91)

### Reviews
- Separate reviews for each person, scoring appearance, nose, palate, finish and value (1–5) plus an overall score (1–10), with tasting notes, food pairing, occasion and "would buy again" (#30, #98)
- Both reviews shown side by side, with combined scores once you've both rated a wine (#31, #32, #124)
- A prompt to add your review when only the other person has rated it (#34)
- Edit or delete your own review (#33, #62)

### Finding wines
- Search by name, winery, region, grape or type (#65)
- Sort by highest or lowest rating, vintage (newest or oldest) or date added (#52, #107)
- Filter chips for wine type, "would buy again" and review status (#90)
- Search, sorting and filtering now run in the database, and the wine list is paginated, so it stays fast as the cellar grows (#130)
- ⌘K command palette for jumping to any wine or page (#89)

### Dashboard and map
- Dashboard with top-rated wines and collection stats (#36, #105)
- Winery map on OpenStreetMap, where each pin links to that winery's wines (#38, #121, #125)

### Look and feel
- New "Cellar Journal" design: Newsreader headings, a champagne-gold accent, colour tokens per wine type and label-style wine cards (#122, #123)
- Light, dark and system themes (#81)
- Mobile layout with bottom navigation and one-tap Add Wine, tested at phone width (#86, #126, #128)
- Breadcrumbs, an account menu, and a public landing page (#55, #72, #85)
- Loading skeletons, empty states and error pages (#53, #54, #73)
- Profile page with display names (#116)
- Accessibility fixes for links, buttons and the sidebar (#127, #128)

### Security and maintenance
- Google sign-in with a magic-link fallback, limited to an allowlist of two accounts (#2, #95, #117)
- Security headers and a report-only Content Security Policy (#94, #104)
- Kept user content out of server error logs and fixed CodeQL format-string alerts (#70, #97, #113)
- Next.js and other dependencies upgraded to clear published security advisories (#27, #28, #93, #100, #111, #112, #118, #129)

### Coming next
- Label photo upload (#41)
- Checking the app on a real phone (#45)
- Production smoke test, then 1.0 (#49)
