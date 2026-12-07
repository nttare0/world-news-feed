# Ubuntu News

A live world-news front page. Every headline is pulled from a public, documented API and links
straight back to the publisher — nothing is written or paraphrased by the site.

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
| Content | 12 fake articles in `localStorage` | Live feeds: Guardian, GDELT, Spaceflight News, Hacker News, FX rates |
| Routing | React Router | Dependency-free hash router (`src/lib/router.svelte.js`) |
| Fonts | system default | Inter (UI) + Newsreader (editorial headings), self-hosted via Fontsource |

No UI was invented: layout, spacing and interaction patterns come from the shadcn-svelte
component sources and a classic broadsheet hierarchy (masthead → lead → columns → wire).

## Live sources

All are free, key-less, and documented on
[public-apis/public-apis](https://github.com/public-apis/public-apis):

| Source | Used for | Endpoint |
| --- | --- | --- |
| The Guardian Open Platform (RSS via rss2json) | World, politics, business, technology, science, sport, culture, environment desks | `api.rss2json.com/v1/api.json?rss_url=theguardian.com/…/rss` |
| GDELT DOC 2.0 | the live wire, ticker and search (65 languages) | `api.gdeltproject.org/api/v2/doc/doc` |
| Spaceflight News API v4 | science & space column | `api.spaceflightnewsapi.net/v4/articles/` |
| Hacker News (Algolia) | technology discussion, points and comment counts | `hn.algolia.com/api/v1/search?tags=front_page` |
| open.er-api.com | USD reference rates strip | `open.er-api.com/v6/latest/USD` |

Each module is isolated with `Promise.allSettled`, so one failing provider renders an inline
notice instead of breaking the page. Responses are cached in memory + `sessionStorage` (3–30
minutes depending on the feed).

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
  lib/news/                API clients, section metadata, formatting helpers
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

* Headlines, summaries, images and timestamps belong to their publishers; Ubuntu News shows
  attribution and links out to the original article.
* GDELT can return non-English or machine-translated titles; search results are filtered to
  Latin-script headlines to keep the English reading room consistent.
* The Guardian RSS thumbnails are re-requested at 1200 px so they hold up in the lead slot.
