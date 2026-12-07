<script>
  import NewsHeader from "$lib/components/news/NewsHeader.svelte";
  import NewsFooter from "$lib/components/news/NewsFooter.svelte";
  import LiveTicker from "$lib/components/news/LiveTicker.svelte";
  import StoryCard from "$lib/components/news/StoryCard.svelte";
  import StorySkeleton from "$lib/components/news/StorySkeleton.svelte";
  import FeedNotice from "$lib/components/news/FeedNotice.svelte";
  import LiveStatus from "$lib/components/news/LiveStatus.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { createLatestFeed } from "$lib/stores/feeds.svelte.js";
  import { hydrateImages } from "$lib/stores/images.svelte.js";
  import { SECTIONS } from "$lib/news/sections.js";
  import Seo from "$lib/components/news/Seo.svelte";
  import { describeRoute } from "$lib/seo.js";

  const { state: feedState, reload } = createLatestFeed();
  const meta = describeRoute("/latest");

  let filter = $state("all");
  let visible = $state(12);

  const data = $derived(feedState.data);
  const all = $derived(data?.articles ?? []);
  const filtered = $derived(
    filter === "all" ? all : all.filter((/** @type {any} */ article) => article.section === filter),
  );
  const shown = $derived(filtered.slice(0, visible));

  $effect(() => {
    if (shown.length) hydrateImages(shown, { limit: 18, topN: 0 });
  });

  const filters = $derived([
    { slug: "all", label: "All" },
    ...SECTIONS.filter((section) => all.some((/** @type {any} */ article) => article.section === section.slug)),
  ]);
</script>

<Seo path="/latest" title={meta.title} description={meta.description} />

<NewsHeader />
<LiveTicker articles={all} />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-[80rem] px-4 sm:px-6">
  <div class="hairline flex flex-col gap-4 border-b py-6 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <p class="text-[11px] font-semibold tracking-[0.18em] text-brand uppercase">Chronological</p>
      <h1 class="cn-font-heading mt-1 text-4xl font-semibold tracking-tight">Latest headlines</h1>
      <p class="mt-1 max-w-[56ch] text-sm text-muted-foreground">
        Every desk on this site in one column, newest first — refreshed as the wire updates.
      </p>
    </div>
    <div class="flex items-center gap-3">
      <LiveStatus updatedAt={feedState.updatedAt} loading={feedState.loading} />
      <Button variant="outline" size="sm" onclick={() => reload()}>Refresh</Button>
    </div>
  </div>

  <div class="no-scrollbar flex gap-1.5 overflow-x-auto py-4">
    {#each filters as item (item.slug)}
      <button
        type="button"
        onclick={() => {
          filter = item.slug;
          visible = 12;
        }}
        class="shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors {filter === item.slug
          ? 'border-foreground bg-foreground text-background'
          : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground'}"
      >
        {item.label}
      </button>
    {/each}
  </div>

  {#if feedState.loading && !all.length}
    <div class="grid gap-8 py-6 sm:grid-cols-2 lg:grid-cols-3">
      {#each Array.from({ length: 6 }) as _, index (index)}
        <StorySkeleton rows={1} />
      {/each}
    </div>
  {:else if shown.length}
    {#if data?.failures}
      <div class="pt-4">
        <FeedNotice
          compact
          message="{data.failures} of {data.total} desks did not respond — showing the rest."
          onRetry={reload}
        />
      </div>
    {/if}
    <div class="grid gap-8 py-6 sm:grid-cols-2 lg:grid-cols-3">
      {#each shown as article (article.id)}
        <StoryCard {article} variant="standard" />
      {/each}
    </div>
    {#if visible < filtered.length}
      <div class="flex justify-center py-4">
        <Button variant="outline" size="lg" onclick={() => (visible += 9)}>
          Load more stories
        </Button>
      </div>
    {/if}
  {:else}
    <div class="py-10">
      <FeedNotice
        tone={feedState.error ? "error" : "info"}
        message={feedState.error
          ? "The news feeds could not be reached. Check your connection and retry."
          : "No stories have been published in this view yet."}
        onRetry={reload}
      />
    </div>
  {/if}
</main>

<NewsFooter />
