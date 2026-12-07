<script>
  import { ArrowRight } from "@lucide/svelte";
  import VideoCard from "./VideoCard.svelte";
  import StorySkeleton from "./StorySkeleton.svelte";
  import FeedNotice from "./FeedNotice.svelte";
  import { Button } from "$lib/components/ui/button/index.js";

  let {
    videos = [],
    loading = false,
    error = "",
    onRetry = null,
    /** @type {string} */ title = "Video desk",
    limit = 4,
  } = $props();
</script>

<section class="hairline border-t py-8">
  <div class="flex items-baseline justify-between gap-4 border-b pb-2">
    <div class="flex items-baseline gap-3">
      <h2 class="cn-font-heading text-xl font-semibold tracking-tight">{title}</h2>
      <span class="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
        Watch
      </span>
    </div>
    <a href="#/video" class="text-xs font-medium text-muted-foreground transition-colors hover:text-brand">
      All video <ArrowRight class="inline size-3" />
    </a>
  </div>

  {#if videos.length}
    <div class="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {#each videos.slice(0, limit) as video (video.id)}
        <VideoCard {video} />
      {/each}
    </div>
  {:else if loading}
    <div class="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {#each Array.from({ length: 2 }) as _, index (index)}
        <StorySkeleton rows={1} />
      {/each}
    </div>
  {:else}
    <div class="mt-4">
      <FeedNotice compact message={error || "Video sources are unavailable right now."} {onRetry} />
    </div>
  {/if}

  <div class="mt-5">
    <Button variant="outline" size="sm" href="#/video">Open the video desk</Button>
  </div>
</section>
