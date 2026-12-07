<script>
  import NewsHeader from "$lib/components/news/NewsHeader.svelte";
  import NewsFooter from "$lib/components/news/NewsFooter.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Separator } from "$lib/components/ui/separator/index.js";

  const stack = [
    { name: "Svelte 5", detail: "Components use runes ($state, $derived, $effect) and plain JavaScript.", href: "https://svelte.dev" },
    { name: "shadcn-svelte", detail: "Button, Badge, Card, Input, Sheet, Separator and Skeleton are copied into src/lib/components/ui and owned by this repo.", href: "https://shadcn-svelte.com" },
    { name: "Bits UI", detail: "Accessible primitives (dialog, separator) that power the shadcn-svelte components.", href: "https://bits-ui.com" },
    { name: "Tailwind CSS v4", detail: "Design tokens live in src/app.css as oklch variables; the newsroom palette is warm paper with an oxblood accent.", href: "https://tailwindcss.com" },
    { name: "Lucide icons", detail: "Every icon is an inline SVG component — no icon fonts.", href: "https://lucide.dev" },
  ];

  const sources = [
    {
      name: "The Guardian Open Platform",
      url: "https://open-platform.theguardian.com/",
      detail: "World, politics, business, technology and science desks, read via the Guardian's public RSS through the rss2json CORS bridge.",
    },
    {
      name: "GDELT DOC 2.0",
      url: "https://api.gdeltproject.org/api/v2/doc/doc",
      detail: "A live index of global coverage in 65 languages, used for the wire, ticker and search.",
    },
    {
      name: "Spaceflight News API v4",
      url: "https://api.spaceflightnewsapi.net/v4/",
      detail: "Spaceflight and science reporting from NASA, ESA and independent outlets.",
    },
    {
      name: "Hacker News (Algolia)",
      url: "https://hn.algolia.com/api",
      detail: "Technology discussion — points and comment counts are shown verbatim.",
    },
    {
      name: "open.er-api.com",
      url: "https://www.exchangerate-api.com/",
      detail: "Daily USD reference rates shown in the masthead strip.",
    },
  ];
</script>

<svelte:head>
  <title>How Ubuntu News works</title>
</svelte:head>

<NewsHeader />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-[80rem] px-4 sm:px-6">
  <div class="mx-auto max-w-[60rem] py-10">
    <p class="text-[11px] font-semibold tracking-[0.18em] text-brand uppercase">About</p>
    <h1 class="cn-font-heading mt-1 text-4xl font-semibold tracking-tight">A reading room, not a newsroom.</h1>
    <p class="mt-4 max-w-[62ch] text-[0.95rem] leading-relaxed text-muted-foreground">
      Ubuntu News collects headlines from public, documented APIs and presents them on one calm
      front page. We don't write, rewrite or host the journalism. Every story keeps a link back to
      the publisher, and the publisher gets the traffic and the credit.
    </p>

    <div class="mt-8 grid gap-4 sm:grid-cols-3">
      {#each [{ title: "No registration", body: "No accounts, no tracking pixels, no newsletter wall." }, { title: "No generated text", body: "Headlines and summaries come from the publisher's own feed." }, { title: "Full attribution", body: "Source, domain, author and publication time stay visible." }] as item (item.title)}
        <div class="rounded-xl border p-4">
          <h2 class="cn-font-heading text-base font-semibold">{item.title}</h2>
          <p class="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
        </div>
      {/each}
    </div>

    <h2 class="cn-font-heading mt-12 text-2xl font-semibold tracking-tight">Built with</h2>
    <ul class="mt-4 divide-y">
      {#each stack as item (item.name)}
        <li class="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between">
          <a href={item.href} target="_blank" rel="noopener noreferrer" class="font-medium hover:text-brand">{item.name}</a>
          <p class="max-w-[52ch] text-sm text-muted-foreground sm:text-right">{item.detail}</p>
        </li>
      {/each}
    </ul>

    <Separator class="my-10" />

    <h2 id="sources" class="cn-font-heading text-2xl font-semibold tracking-tight">Live sources</h2>
    <p class="mt-1 text-sm text-muted-foreground">
      Every feed below is free and key-less. If one fails, the page degrades to the feeds that
      loaded rather than going blank.
    </p>
    <ul class="mt-4 grid gap-3 sm:grid-cols-2">
      {#each sources as source (source.name)}
        <li class="rounded-xl border p-4">
          <a href={source.url} target="_blank" rel="noopener noreferrer" class="font-medium hover:text-brand">
            {source.name}
          </a>
          <p class="mt-1 text-sm leading-relaxed text-muted-foreground">{source.detail}</p>
        </li>
      {/each}
    </ul>

    <div class="mt-10 flex flex-wrap gap-2">
      <Button href="#/">Back to the front page</Button>
      <Button variant="outline" href="#/latest">Latest headlines</Button>
    </div>
  </div>
</main>

<NewsFooter />
