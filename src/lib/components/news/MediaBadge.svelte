<script>
  import { Play } from "@lucide/svelte";

  let { media = "article", tags = [], readingTime = 0 } = $props();
</script>

{#if media === "video"}
  <span
    class="inline-flex items-center gap-1 rounded bg-foreground/85 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-background uppercase"
  >
    <Play class="size-2.5 fill-current" /> Video
  </span>
{:else if readingTime}
  <span class="text-[11px] text-muted-foreground">{readingTime} min read</span>
{:else if tags.length}
  <span class="text-[11px] text-muted-foreground">{tags[0]}</span>
{/if}
