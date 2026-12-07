<script>
  import { Search as SearchIcon } from "@lucide/svelte";
  import NewsHeader from "$lib/components/news/NewsHeader.svelte";
  import NewsFooter from "$lib/components/news/NewsFooter.svelte";
  import StoryCard from "$lib/components/news/StoryCard.svelte";
  import StorySkeleton from "$lib/components/news/StorySkeleton.svelte";
  import FeedNotice from "$lib/components/news/FeedNotice.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { createSearch } from "$lib/stores/feeds.svelte.js";
  import { hydrateImages } from "$lib/stores/images.svelte.js";
  import { navigate } from "$lib/router.svelte.js";
  import { SECTIONS } from "$lib/news/sections.js";
  import Seo from "$lib/components/news/Seo.svelte";
  import { describeRoute } from "$lib/seo.js";

  let { query = "" } = $props();

  // `App` re-mounts this component per query, so the query is intentionally captured once.
  // svelte-ignore state_referenced_locally
  const { state: feedState, reload } = createSearch(query);
  const meta = describeRoute("/search");
  const results = $derived(feedState.data?.articles ?? []);

  $effect(() => {
    if (results.length) hydrateImages(results, { limit: 12, topN: 2 });
  });

  // svelte-ignore state_referenced_locally
  let draft = $state(query);

  function submit(/** @type {SubmitEvent} */ event) {
    event.preventDefault();
    const value = draft.trim();
    if (!value) return;
    navigate(`/search?q=${encodeURIComponent(value)}`);
  }

  const suggestions = ["Kenya", "climate", "artificial intelligence", "elections", "space", "markets"];
</script>

<Seo
  path={query ? `/search?q=${encodeURIComponent(query)}` : "/search"}
  title={meta.title}
  description={meta.description}
/>

<NewsHeader />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-[80rem] px-4 sm:px-6">
  <div class="mx-auto max-w-[46rem] py-10">
    <p class="text-[11px] font-semibold tracking-[0.18em] text-brand uppercase">Search the wire</p>
    <h1 class="cn-font-heading mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">
      What's happening in the world?
    </h1>
    <p class="mt-2 text-sm text-muted-foreground">
      Queries run against a live global news index covering the last seven days in 65 languages,
      plus community discussion.
    </p>

    <form class="mt-5 flex gap-2" onsubmit={submit} role="search">
      <div class="relative flex-1">
        <SearchIcon class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input bind:value={draft} placeholder="Try “Kenya wildlife”, “rate cuts”, “semiconductors”" class="h-10 pl-9" />
      </div>
      <Button type="submit" size="lg">Search</Button>
    </form>

    <div class="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span class="text-muted-foreground">Try:</span>
      {#each suggestions as suggestion (suggestion)}
        <a
          href="#/search?q={encodeURIComponent(suggestion)}"
          class="rounded-full border px-2.5 py-0.5 text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
        >
          {suggestion}
        </a>
      {/each}
    </div>
  </div>

  {#if query}
    <div class="hairline border-t py-6">
      <div class="flex items-baseline justify-between gap-3">
        <h2 class="cn-font-heading text-xl font-semibold">
          {feedState.loading ? "Searching…" : `${results.length} ${results.length === 1 ? "story" : "stories"} for “${query}”`}
        </h2>
        <Button variant="ghost" size="sm" onclick={() => reload()}>Refresh</Button>
      </div>

      {#if feedState.loading}
        <div class="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {#each Array.from({ length: 3 }) as _, index (index)}
            <StorySkeleton rows={1} />
          {/each}
        </div>
      {:else if results.length}
        <div class="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {#each results as article (article.id)}
            <StoryCard {article} variant="standard" showSummary={false} />
          {/each}
        </div>
      {:else}
        <div class="mt-6 space-y-4">
          <FeedNotice
            message={feedState.error ||
              "Nothing matched that query. The index only covers recent coverage — try a broader phrase."}
            onRetry={reload}
          />
          <div class="flex flex-wrap gap-1.5">
            {#each SECTIONS.slice(0, 4) as section (section.slug)}
              <Button variant="outline" size="sm" href="#/section/{section.slug}">Browse {section.label}</Button>
            {/each}
          </div>
        </div>
      {/if}
    </div>
  {/if}
</main>

<NewsFooter />
