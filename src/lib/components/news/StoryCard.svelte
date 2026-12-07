<script>
  import { timeAgo } from "$lib/news/format.js";
  import { sectionLabel } from "$lib/news/sections.js";
  import StoryImage from "./StoryImage.svelte";

  let {
    article,
    /** @type {"lead" | "standard" | "compact" | "list"} */ variant = "standard",
    showSummary = true,
    index = 0,
  } = $props();

  const kicker = $derived(sectionLabel(article.section));
  const stamp = $derived(timeAgo(article.publishedAt));
</script>

{#if variant === "lead"}
  <article class="group">
    <a href="#/article/{article.id}" class="block">
      <StoryImage
        src={article.image}
        alt={article.title}
        source={article.source}
        ratio="wide"
        priority={true}
        class="rounded-sm"
      />
      <div class="mt-4">
        <p class="flex items-center gap-2 text-[11px] font-semibold tracking-[0.14em] uppercase">
          <span class="text-brand">{kicker}</span>
          <span class="text-muted-foreground/60">/</span>
          <span class="text-muted-foreground">{article.source}</span>
        </p>
        <h2
          class="cn-font-heading mt-2 text-3xl leading-[1.12] font-semibold tracking-tight text-balance md:text-[2.6rem]"
        >
          <span class="decoration-brand/40 underline-offset-4 group-hover:underline">{article.title}</span>
        </h2>
        {#if showSummary && article.summary}
          <p class="mt-3 max-w-[62ch] text-[0.95rem] leading-relaxed text-muted-foreground">
            {article.summary}
          </p>
        {/if}
        <p class="mt-3 text-xs text-muted-foreground">
          {stamp} ago{#if article.author} · {article.author}{/if}
        </p>
      </div>
    </a>
  </article>
{:else if variant === "list"}
  <article class="group flex gap-4 py-4">
    <div class="min-w-0 flex-1">
      <p class="text-[11px] font-semibold tracking-[0.14em] text-brand uppercase">{kicker}</p>
      <a href="#/article/{article.id}" class="mt-1 block">
        <h3
          class="cn-font-heading text-[1.05rem] leading-snug font-semibold text-balance decoration-brand/40 underline-offset-4 group-hover:underline"
        >
          {article.title}
        </h3>
      </a>
      <p class="mt-1.5 text-xs text-muted-foreground">
        {article.source} · {stamp} ago
      </p>
    </div>
    {#if article.image}
      <a href="#/article/{article.id}" class="w-24 shrink-0 md:w-28" tabindex="-1" aria-hidden="true">
        <StoryImage src={article.image} alt="" source={article.source} ratio="square" class="rounded-sm" />
      </a>
    {/if}
  </article>
{:else if variant === "compact"}
  <article class="group">
    <a href="#/article/{article.id}" class="block">
      <h3
        class="cn-font-heading text-[0.98rem] leading-snug font-medium text-balance decoration-brand/40 underline-offset-4 group-hover:underline"
      >
        {article.title}
      </h3>
      <p class="mt-1 text-xs text-muted-foreground">{article.source} · {stamp}</p>
    </a>
  </article>
{:else}
  <article class="group flex h-full flex-col">
    <a href="#/article/{article.id}" class="flex h-full flex-col">
      <StoryImage src={article.image} alt={article.title} source={article.source} ratio="wide" class="rounded-sm" />
      <div class="mt-3 flex flex-1 flex-col">
        <p class="text-[11px] font-semibold tracking-[0.14em] text-brand uppercase">{kicker}</p>
        <h3
          class="cn-font-heading mt-1.5 text-[1.12rem] leading-snug font-semibold text-balance decoration-brand/40 underline-offset-4 group-hover:underline"
        >
          {article.title}
        </h3>
        {#if showSummary && article.summary}
          <p class="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {article.summary}
          </p>
        {/if}
        <p class="mt-auto pt-2 text-xs text-muted-foreground">{article.source} · {stamp} ago</p>
      </div>
    </a>
  </article>
{/if}
