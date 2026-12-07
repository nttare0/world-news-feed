<script>
  import { timeAgo } from "$lib/news/format.js";
  import { sectionLabel } from "$lib/news/sections.js";

  let { articles = [], label = "Live wire" } = $props();

  const items = $derived(articles.slice(0, 10));
</script>

{#if items.length}
  <div class="relative overflow-hidden border-b bg-foreground text-background">
    <div class="mx-auto flex w-full max-w-[80rem] items-stretch">
      <div class="relative z-10 flex shrink-0 items-center gap-2 bg-brand px-3 py-2 text-brand-foreground">
        <span class="size-1.5 animate-pulse rounded-full bg-brand-foreground"></span>
        <span class="text-[11px] font-semibold tracking-[0.16em] uppercase">{label}</span>
      </div>
      <div class="group relative flex-1 overflow-hidden">
        <div class="marquee flex w-max items-center gap-8 py-2 pr-8 will-change-transform">
          {#each [...items, ...items] as article, index (article.id + index)}
            <a
              href="#/article/{article.id}"
              class="flex shrink-0 items-center gap-2 text-[0.8rem] whitespace-nowrap hover:underline"
            >
              <span class="text-[11px] uppercase opacity-55">{sectionLabel(article.section)}</span>
              <span class="max-w-[42ch] truncate">{article.title}</span>
              <span class="text-[11px] opacity-55">{timeAgo(article.publishedAt)}</span>
            </a>
          {/each}
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .marquee {
    animation: ubuntu-marquee 70s linear infinite;
  }

  .group:hover .marquee {
    animation-play-state: paused;
  }

  @keyframes ubuntu-marquee {
    from {
      transform: translateX(0);
    }
    to {
      transform: translateX(-50%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .marquee {
      animation: none;
    }
  }
</style>
