<script>
  import NewsHeader from "$lib/components/news/NewsHeader.svelte";
  import NewsFooter from "$lib/components/news/NewsFooter.svelte";
  import VideoCard from "$lib/components/news/VideoCard.svelte";
  import StorySkeleton from "$lib/components/news/StorySkeleton.svelte";
  import FeedNotice from "$lib/components/news/FeedNotice.svelte";
  import LiveStatus from "$lib/components/news/LiveStatus.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { createVideoFeed } from "$lib/stores/feeds.svelte.js";
  import Seo from "$lib/components/news/Seo.svelte";
  import { describeRoute } from "$lib/seo.js";

  const { state: feedState, reload } = createVideoFeed();
  const meta = describeRoute("/video");

  let provider = $state("all");

  const videos = $derived(/** @type {any[]} */ (feedState.data ?? []));
  const providers = $derived([...new Set(videos.map((video) => video.provider))]);
  const shown = $derived(provider === "all" ? videos : videos.filter((video) => video.provider === provider));
  const featured = $derived(shown[0] ?? null);
  const rest = $derived(shown.slice(1));
</script>

<Seo path="/video" title={meta.title} description={meta.description} />

<NewsHeader />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-[80rem] px-4 sm:px-6">
  <div class="hairline flex flex-col gap-4 border-b py-6 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <p class="text-[11px] font-semibold tracking-[0.18em] text-brand uppercase">Watch</p>
      <h1 class="cn-font-heading mt-1 text-4xl font-semibold tracking-tight">The video desk</h1>
      <p class="mt-1 max-w-[58ch] text-sm text-muted-foreground">
        Spaceflight, science and world footage streamed directly from open media archives. Every
        clip carries its producer and licence.
      </p>
    </div>
    <div class="flex items-center gap-3">
      <LiveStatus updatedAt={feedState.updatedAt} loading={feedState.loading} label="Library" />
      <Button variant="outline" size="sm" onclick={() => reload()}>Refresh</Button>
    </div>
  </div>

  {#if providers.length > 1}
    <div class="no-scrollbar flex gap-1.5 overflow-x-auto py-4">
      {#each ["all", ...providers] as item (item)}
        <button
          type="button"
          onclick={() => (provider = item)}
          class="shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors {provider === item
            ? 'border-foreground bg-foreground text-background'
            : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground'}"
        >
          {item === "all" ? "All sources" : item}
        </button>
      {/each}
    </div>
  {/if}

  {#if feedState.loading && !videos.length}
    <div class="grid gap-8 py-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <StorySkeleton variant="lead" />
      <div class="grid gap-6 sm:grid-cols-2">
        <StorySkeleton />
        <StorySkeleton />
      </div>
    </div>
  {:else if featured}
    <section class="grid gap-8 py-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div class="min-w-0">
        <VideoCard video={featured} />
      </div>
      <div class="min-w-0 lg:border-l lg:pl-8">
        <div class="divide-y">
          {#each rest.slice(0, 4) as video (video.id)}
            <div class="py-4 first:pt-0">
              <VideoCard {video} />
            </div>
          {/each}
        </div>
      </div>
    </section>

    {#if rest.length > 4}
      <section class="hairline grid gap-6 border-t py-8 sm:grid-cols-2 lg:grid-cols-4">
        {#each rest.slice(4) as video (video.id)}
          <VideoCard {video} />
        {/each}
      </section>
    {/if}
  {:else}
    <div class="py-10">
      <FeedNotice message={feedState.error || "No video is available right now."} onRetry={reload} />
    </div>
  {/if}

  <p class="hairline border-t py-6 text-xs text-muted-foreground">
    Video plays straight from the producer's own servers — nothing is re-hosted. Clips are shown
    from open archives under their published licences.
  </p>
</main>

<NewsFooter />
