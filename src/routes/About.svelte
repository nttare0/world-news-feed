<script>
  import NewsHeader from "$lib/components/news/NewsHeader.svelte";
  import NewsFooter from "$lib/components/news/NewsFooter.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Separator } from "$lib/components/ui/separator/index.js";
  import Seo from "$lib/components/news/Seo.svelte";
  import InstallCard from "$lib/components/news/InstallCard.svelte";
  import { describeRoute } from "$lib/seo.js";

  const meta = describeRoute("/about");

  const stack = [
    {
      name: "Svelte 5",
      detail: "Components use runes ($state, $derived, $effect) and plain JavaScript.",
      href: "https://svelte.dev",
    },
    {
      name: "shadcn-svelte",
      detail:
        "Button, Badge, Card, Input, Sheet, Separator and Skeleton live in src/lib/components/ui and are owned by this repository.",
      href: "https://shadcn-svelte.com",
    },
    {
      name: "Bits UI",
      detail: "Accessible primitives (dialog, separator) behind those components.",
      href: "https://bits-ui.com",
    },
    {
      name: "Tailwind CSS v4",
      detail:
        "Design tokens live in src/app.css as oklch variables — warm paper with a single oxblood accent.",
      href: "https://tailwindcss.com",
    },
    {
      name: "Lucide icons",
      detail: "Every icon is an inline SVG component — no icon fonts.",
      href: "https://lucide.dev",
    },
  ];

  const dataTypes = [
    {
      title: "Headlines",
      body: "Gathered continuously from open news indexes and community aggregators. Titles, summaries, timestamps and author lines come from the original feed and are never rewritten.",
    },
    {
      title: "Photographs",
      body: "Sourced from an open media library under freely reusable licences. Each picture is credited with its photographer and licence under the image, and links to its source file.",
    },
    {
      title: "Reference figures",
      body: "Daily currency reference rates for the strip above the fold. Indicative only, not a trading quote.",
    },
  ];
</script>

<Seo path="/about" title={meta.title} description={meta.description} />

<NewsHeader />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-[80rem] px-4 sm:px-6">
  <div class="mx-auto max-w-[60rem] py-10">
    <p class="text-[11px] font-semibold tracking-[0.18em] text-brand uppercase">About</p>
    <h1 class="cn-font-heading mt-1 text-4xl font-semibold tracking-tight">A reading room, not a newsroom.</h1>
    <p class="mt-4 max-w-[62ch] text-[0.95rem] leading-relaxed text-muted-foreground">
      Ubuntu News collects headlines and photographs from open data sources and presents them on one
      calm front page. We don't write, rewrite or host the journalism. Every story keeps a link back
      to where it was published, and every photograph keeps its creator's credit.
    </p>

    <div class="mt-8 grid gap-4 sm:grid-cols-3">
      {#each [{ title: "No registration", body: "No accounts, no tracking pixels, no newsletter wall." }, { title: "No generated text", body: "Headlines and summaries come from the publisher's own feed." }, { title: "Full attribution", body: "Author, section, publication time and photo credit stay visible." }] as item (item.title)}
        <div class="rounded-xl border p-4">
          <h2 class="cn-font-heading text-base font-semibold">{item.title}</h2>
          <p class="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
        </div>
      {/each}
    </div>

    <h2 class="cn-font-heading mt-12 text-2xl font-semibold tracking-tight">Where the data comes from</h2>
    <ul class="mt-4 grid gap-3 sm:grid-cols-3">
      {#each dataTypes as item (item.title)}
        <li class="rounded-xl border p-4">
          <h3 class="cn-font-heading text-base font-semibold">{item.title}</h3>
          <p class="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
        </li>
      {/each}
    </ul>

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

    <InstallCard />

    <div class="mt-4 rounded-xl border p-5">
      <h2 class="cn-font-heading text-lg font-semibold">Content and copyright</h2>
      <p class="mt-2 text-sm leading-relaxed text-muted-foreground">
        Headlines, summaries and photographs belong to their original publishers and photographers.
        Ubuntu News shows only what each source publishes for syndication, links out to the full
        article, and credits every photograph. If you are a rights holder and want a story or image
        removed, the source link beside it identifies the original — removal requests are honoured
        promptly.
      </p>
    </div>

    <div class="mt-10 flex flex-wrap gap-2">
      <Button href="#/">Back to the front page</Button>
      <Button variant="outline" href="#/latest">Latest headlines</Button>
    </div>
  </div>
</main>

<NewsFooter />
