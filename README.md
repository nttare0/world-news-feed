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
| Content | 12 fake articles in `localStorage` | Live headlines from **10+ publishers** across every section |
| Imagery | Bundled stock photos | Feed images used as published; gaps filled from Commons + Openverse, credited |
| Video | none | NASA media library + Wikimedia Commons, played straight from source |
| Routing | React Router | Dependency-free hash router (`src/lib/router.svelte.js`) |
| Fonts | system default | Inter (UI) + Newsreader (editorial headings), self-hosted via Fontsource |

No UI was invented: layout, spacing and interaction patterns come from the shadcn-svelte
component sources and a classic broadsheet hierarchy (masthead → lead → columns → wire).

## Live data

All endpoints are free, key-less and CORS-enabled, and all are documented on
[public-apis/public-apis](https://github.com/public-apis/public-apis).

### Headlines — every desk has several publishers

| Desk | Publishers |
| --- | --- |
| World | BBC, Guardian, NPR, Al Jazeera, DW |
| Politics | BBC, Guardian, NPR, Al Jazeera |
| Business | BBC, Guardian, NPR, DW |
| Technology | BBC, Guardian, NPR, Al Jazeera, Hacker News, DEV Community |
| Science | BBC, Guardian, NPR, DW, Spaceflight News |
| Sport | BBC, Guardian, ESPN |
| Culture | BBC, Guardian, NPR, France 24 |
| Environment | Guardian, BBC, NPR, DW |

Results are merged round-robin (`interleave()`), de-duplicated by URL **and**
headline (`dedupe()`), then sorted by publication time. Four publishers per desk
means two can be down and the page still reads as a full page.

#### Why the feeds are read as XML, not through a JSON bridge

Browser pages cannot read publisher RSS directly — the feeds carry no CORS
headers. The site reads them through `proxy.cors.dev` (key-less, GET, ~600
requests/minute) and parses the **real XML** with `DOMParser`, so namespaced
`media:content`, `content:encoded` images and `dc:date` are read as published.

The previous setup used the rss2json JSON bridge only. Its free tier returns
**10 items** and throttles to **120 requests/minute per IP**; a section page
loads several feeds at once, so the pages tripped the limit and were rendered as
if nothing had been published — "No stories were returned for this section."
rss2json is now only a fallback behind the XML path.

`scripts/feed-check.js` (`npm run test:feeds`) locks this down offline: RSS 2.0,
RDF, Atom and namespaced images must parse, signed Guardian URLs must be left
alone, and no GDELT query may ever contain a quoted OR group.

#### The news index is a supplement, never a section's only source

GDELT DOC 2.0 rejects quoted OR groups (`"a OR b OR c"`) and quotes inside
parentheses, and answers bursts with `429`. It is therefore only asked for extra
wire copy after the publishers have already filled the desk, and a failure
degrades to nothing instead of to an error.

#### An empty desk and a broken feed are not the same thing

A failed request and a genuinely quiet section used to share one message. They
are now separate: the failure state is `role="alert"` with a retry, the quiet
state is informational. The section sidebar also reports how many desks did not
answer (`{data.failures} of {data.sources} desks did not respond`) while still
showing everything that did.

### Video

| Source | What it gives |
| --- | --- |
| NASA Images & Video library | MP4s + posters, resolved lazily from each asset manifest on play |
| Wikimedia Commons video | WebM/Ogv files with poster frames and licences |

### Photography

| Source | Role |
| --- | --- |
| Feed image (as published) | Preferred — used byte-for-byte |
| Wikimedia Commons | First library search, `Artist` + licence in `extmetadata` |
| Openverse | Backup library aggregating Flickr, Wikimedia and others |

> **Why the feed image is never rewritten:** Guardian image URLs are signed
> (`?…&s=<signature>`). Changing any parameter — including `width=` — invalidates
> the signature and the CDN answers 403, which blanked story cards. Signed URLs
> are now detected (`isUsableImage()`) and used untouched; anything without a
> usable picture gets a licensed library photo instead.

Library searches are grouped **per section** (one request per desk, not per
story) with a headline-specific search for the first stories on a page, cached
for 24 hours, and each photo is reused at most once per session.

### Reference

Daily USD rates from `open.er-api.com` for the strip above the fold.

## Search and link previews

`index.html` carries the default head tags; each page renders
`<Seo … />` (`src/lib/components/news/Seo.svelte`), which emits exactly one
canonical set of tags — `og:site_name`, `og:type`, `og:title`,
`og:description`, `og:url`, `og:image` (+ width/height/alt/locale),
`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`,
`<link rel="canonical">` and `<link rel="icon">`.

* Copy for every route lives in `src/lib/seo.js` (`describeRoute()`), with
  length clamping so titles stay 15–60 chars, descriptions 50–160 and
  og:description ≤ 200.
* `public/og-image.png` is a 1200×630 card (~100 KB, well under the 300 KB
  WhatsApp budget). Regenerate it with `bash scripts/make-og-image.sh`.
* Article pages use the story's photo for `og:image` only when it is an
  absolute `https://` URL; otherwise they fall back to the site card.

```bash
npm run seo-check   # asserts one tag per property, absolute og:image, canonical,
                    # and title/description lengths across all 8 routes
```

## Project layout

```
src/
  app.css                  Tailwind v4 theme + shadcn-svelte "nova" component styles
  main.js                  mount + theme/router bootstrap
  App.svelte               route switch (keyed per route)
  routes/                  Home, Section, Article, Latest, Video, Search, About, NotFound
  lib/components/ui/       ported shadcn-svelte components (button, badge, card, input,
                           separator, skeleton, sheet) — plain JS
  lib/components/news/     editorial components (masthead, ticker, cards, images, states)
  lib/news/                API clients (headlines, video, images), metadata, formatting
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
npm run seo-check      # verify head/meta tags for every route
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
