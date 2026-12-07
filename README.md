# Ubuntu News

A live world-news front page. Headlines and photographs are gathered from public, documented
APIs and every story links straight back to where it was published — nothing is written or
paraphrased by the site.

Built with **Svelte 5 (JavaScript, runes)**, **shadcn-svelte** components and **Tailwind CSS v4**.

---

## What changed in this rewrite

The previous version was a Vite + React + TypeScript shadcn/ui scaffold with hard-coded demo
articles. It now is:

| Area | Before | Now |
| --- | --- | --- |
| Framework | React 18 + TypeScript | Svelte 5, plain JavaScript, `$state` / `$derived` / `$effect` |
| Components | shadcn/ui (Radix, React) | **shadcn-svelte v1.8.2** sources ported to `.svelte` + JS, on Bits UI primitives |
| Styling | Tailwind v3 + HSL variables | Tailwind v4 + oklch design tokens, warm "newsroom paper" palette |
| Content | 12 fake articles in `localStorage` | Live headlines from open news indexes + community sources |
| Imagery | Bundled stock photos | Resolved live from Wikimedia Commons, with photographer + licence credits |
| Routing | React Router | Dependency-free hash router (`src/lib/router.svelte.js`) |
| Fonts | system default | Inter (UI) + Newsreader (editorial headings), self-hosted via Fontsource |

No UI was invented: layout, spacing and interaction patterns come from the shadcn-svelte
component sources and a classic broadsheet hierarchy (masthead → lead → columns → wire).

## Live data

All endpoints are free, key-less and CORS-enabled. They are documented on
[public-apis/public-apis](https://github.com/public-apis/public-apis).

| Feed | Used for | Endpoint |
| --- | --- | --- |
| Open news index | the wire, section desks, search | `api.gdeltproject.org/api/v2/doc/doc` |
| Publisher RSS → JSON | section desks (world, politics, business, technology, science, sport, culture, environment) | `api.rss2json.com/v1/api.json` |
| Spaceflight news | science & space column | `api.spaceflightnewsapi.net/v4/articles/` |
| Community discussion | technology column, points and comment counts | `hn.algolia.com/api/v1/search` |
| Reference rates | USD strip above the fold | `open.er-api.com/v6/latest/USD` |
| **Photography** | every story image, with credit and licence | `commons.wikimedia.org/w/api.php` |

Publisher names are not shown in the interface — sections, timestamps and author
lines carry the context, and every story still links out to where it was
published.

### How imagery works

1. A story is kept if its feed ships a usable picture; otherwise the media API
   supplies one.
2. `src/lib/news/images.js` searches Commons for `filetype:bitmap <query>` and
   keeps only landscape photographs ≥ 1000×560 px, filtering out maps, charts,
   logos, flags and montages, then de-duplicating near-identical frames.
3. Queries are grouped per section (one request per desk, not per story) and the
   first few stories on a page also get a headline-specific search via
   `titleQuery()`.
4. Results are cached for 24 hours in memory and `sessionStorage`.
5. Each photo carries `Artist` + `LicenseShortName` from Commons, rendered as a
   credit under the image and linking to the original file page.

If Commons returns nothing, the card falls back to a deterministic tonal
placeholder — never a broken image or a publisher name.

Each feed module is isolated with `Promise.allSettled`, so one failing provider
renders an inline notice instead of breaking the page.

## Project layout

```
src/
  app.css                  Tailwind v4 theme + shadcn-svelte "nova" component styles
  main.js                  mount + theme/router bootstrap
  App.svelte               route switch (keyed per route)
  routes/                  Home, Section, Article, Latest, Search, About, NotFound
  lib/components/ui/       ported shadcn-svelte components (button, badge, card, input,
                           separator, skeleton, sheet) — plain JS
  lib/components/news/     editorial components (masthead, ticker, cards, images, states)
  lib/news/                API clients, media search, section metadata, formatting
  lib/stores/images.svelte.js   fills story imagery from the media API
  lib/stores/              reactive feed containers + article lookup cache
  lib/router.svelte.js     hash router
  lib/theme.svelte.js      light/dark preference
scripts/render-check.js    SSR smoke test for every route
```

## Commands

```bash
npm install
npm run dev        # http://localhost:8080
npm run build      # static build in dist/
npm run preview
npm run render-check   # server-render every route and report failures
```

## Deploying

`vercel.json` is included: framework `vite`, output `dist/`. The site is fully static and uses
hash routing (`/#/section/world`), so it also works on GitHub Pages, Netlify, S3 or any CDN with
no rewrite rules.

## Notes on data

* Headlines, summaries and photographs belong to their original publishers and
  photographers. Ubuntu News shows only syndicated feed content, links out to the
  full article, and credits every photograph with its author and licence.
* The news index can return non-English or machine-translated titles; search
  results are filtered to Latin-script headlines to keep the English reading room
  consistent.
* Feed thumbnails are re-requested at a usable width before being displayed.
* Community posts are shown with their real points and comment counts.
