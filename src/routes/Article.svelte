<script>
  import { ArrowLeft, ArrowUpRight, Bookmark, Check, Clock, Play, Share2 } from "@lucide/svelte";
  import NewsHeader from "$lib/components/news/NewsHeader.svelte";
  import NewsFooter from "$lib/components/news/NewsFooter.svelte";
  import StoryImage from "$lib/components/news/StoryImage.svelte";
  import StoryCard from "$lib/components/news/StoryCard.svelte";
  import SectionHeading from "$lib/components/news/SectionHeading.svelte";
  import FeedNotice from "$lib/components/news/FeedNotice.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Separator } from "$lib/components/ui/separator/index.js";
  import { getArticle, cachedArticles } from "$lib/stores/feeds.svelte.js";
  import { creditFor, imageFor, hydrateImages } from "$lib/stores/images.svelte.js";
  import { playableSource } from "$lib/stores/feeds.svelte.js";
  import { formatDate, formatDateTime, timeAgo } from "$lib/news/format.js";
  import Seo from "$lib/components/news/Seo.svelte";
  import { sectionLabel } from "$lib/news/sections.js";

  let { id = "" } = $props();

  const article = $derived(getArticle(id));
  const related = $derived(
    article
      ? cachedArticles()
          .filter((item) => item.id !== article.id && item.section === article.section)
          .slice(0, 3)
      : [],
  );

  $effect(() => {
    if (article) hydrateImages([article], { limit: 1, topN: 1 });
  });

  const photoCredit = $derived(article ? creditFor(article) : null);

  // Only absolute https images are valid for link previews; relative paths and
  // signed CDN URLs fall back to the site card.
  const shareImage = $derived(
    (() => {
      const candidate = article ? imageFor(article) : "";
      return /^https:\/\//.test(candidate) ? candidate : undefined;
    })(),
  );

  const isVideo = $derived(article?.media === "video" || article?.kind === "video");
  let videoSrc = $state("");
  let videoFailed = $state(false);

  async function playVideo() {
    if (!article) return;
    const src = article.videoUrl || (await playableSource(article));
    if (!src) {
      videoFailed = true;
      return;
    }
    videoSrc = src;
  }

  let copied = $state(false);
  let bookmarked = $state(false);

  // Bookmarks are a local reading list, kept in this browser only.
  const BOOKMARK_KEY = "ubuntu-news:bookmarks";
  $effect(() => {
    if (!article) return;
    try {
      const list = JSON.parse(localStorage.getItem(BOOKMARK_KEY) ?? "[]");
      bookmarked = list.includes(article.id);
    } catch {
      bookmarked = false;
    }
  });

  function toggleBookmark() {
    if (!article) return;
    try {
      const list = /** @type {string[]} */ (JSON.parse(localStorage.getItem(BOOKMARK_KEY) ?? "[]"));
      const next = bookmarked ? list.filter((item) => item !== article.id) : [...list, article.id];
      localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
      bookmarked = !bookmarked;
    } catch {
      /* ignore */
    }
  }

  async function share() {
    if (!article) return;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: article.title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      /* user cancelled */
    }
  }
</script>

<Seo
  path={`/article/${id}`}
  type="article"
  title={article ? `${article.title} — Ubuntu News` : "Story — Ubuntu News"}
  description={article?.summary ||
    `${article?.title || "This story"} — live coverage gathered from open news indexes, with photography and video, linking straight to the original publisher.`}
  image={shareImage}
/>

<NewsHeader />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-[80rem] px-4 sm:px-6">
  <div class="py-4">
    <a
      href="#/"
      class="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-brand"
    >
      <ArrowLeft class="size-3.5" /> Back to the front page
    </a>
  </div>

  {#if !article}
    <div class="mx-auto max-w-[46rem] py-14 text-center">
      <p class="text-[11px] font-semibold tracking-[0.18em] text-brand uppercase">Story unavailable</p>
      <h1 class="cn-font-heading mt-2 text-3xl font-semibold">This story isn't in the reading list</h1>
      <p class="mx-auto mt-3 max-w-[46ch] text-sm text-muted-foreground">
        Ubuntu News links to publishers rather than storing their articles. Open the story from the
        front page or search the live wire to read it at the source.
      </p>
      <div class="mt-6 flex justify-center gap-2">
        <Button href="#/">Front page</Button>
        <Button variant="outline" href="#/latest">Latest headlines</Button>
      </div>
    </div>
  {:else}
    <article class="mx-auto max-w-[46rem] pb-10">
      <header>
        <div class="flex flex-wrap items-center gap-2">
          <Badge variant="brand">{sectionLabel(article.section) || "News"}</Badge>
          {#if article.language}
            <Badge variant="ghost">{article.language}</Badge>
          {/if}
        </div>

        <h1 class="cn-font-heading mt-4 text-[2.1rem] leading-[1.1] font-semibold tracking-tight text-balance sm:text-[2.7rem]">
          {article.title}
        </h1>

        {#if article.summary}
          <p class="mt-4 text-lg leading-relaxed text-muted-foreground text-pretty">{article.summary}</p>
        {/if}

        <div class="hairline mt-5 flex flex-wrap items-center justify-between gap-3 border-y py-3">
          <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span class="inline-flex items-center gap-1.5">
              <Clock class="size-3.5" />
              {formatDateTime(article.publishedAt)}
            </span>
            {#if article.author}
              <span>By {article.author}</span>
            {/if}
            <span>· {timeAgo(article.publishedAt)} ago</span>
          </div>
          <div class="flex items-center gap-1">
            <Button variant="ghost" size="sm" onclick={share} aria-label="Share this story">
              {#if copied}
                <Check class="size-3.5" /> Copied
              {:else}
                <Share2 class="size-3.5" /> Share
              {/if}
            </Button>
            <Button
              variant={bookmarked ? "secondary" : "ghost"}
              size="sm"
              onclick={toggleBookmark}
              aria-pressed={bookmarked}
            >
              <Bookmark class="size-3.5 {bookmarked ? 'fill-current' : ''}" />
              {bookmarked ? "Saved" : "Save"}
            </Button>
          </div>
        </div>
      </header>

      {#if isVideo}
        <figure class="mt-6">
          {#if videoSrc}
            <!-- svelte-ignore a11y_media_has_caption -->
            <video src={videoSrc} poster={article.image} controls playsinline class="aspect-video w-full rounded-sm bg-black"></video>
          {:else}
            <button type="button" class="relative block w-full overflow-hidden rounded-sm bg-black" onclick={playVideo}>
              <img src={article.image} alt={article.title} class="aspect-video w-full object-cover opacity-90" />
              <span class="absolute inset-0 flex items-center justify-center">
                <span class="flex size-14 items-center justify-center rounded-full bg-background/90">
                  <Play class="ml-1 size-6 fill-current" />
                </span>
              </span>
            </button>
          {/if}
          <figcaption class="mt-2 text-xs text-muted-foreground">
            Video: {article.author || article.source} · {article.language || "Open licence"}
            {#if videoFailed}<span class="text-destructive"> · playback unavailable</span>{/if}
          </figcaption>
        </figure>
      {:else if article.image}
        <figure class="mt-6">
          <StoryImage src={imageFor(article)} alt={article.title} ratio="wide" priority={true} class="rounded-sm" />
          <figcaption class="mt-2 text-xs text-muted-foreground">
            {#if photoCredit}
              Photo: {photoCredit.artist} · {photoCredit.license} · via
              <a href={photoCredit.page} target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 hover:text-brand">
                Wikimedia Commons
              </a>
            {:else}
              Illustration: Ubuntu News
            {/if}
          </figcaption>
        </figure>
      {/if}

      <div class="mt-8 rounded-xl border bg-muted/30 p-5">
        <p class="text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          Read the full story at the source
        </p>
        <p class="mt-2 text-sm leading-relaxed text-muted-foreground">
          Ubuntu News is a reading room: the reporting belongs to its original publisher. Open the
          full article to read it in context and support the newsroom that produced it.
        </p>
        <div class="mt-4 flex flex-wrap items-center gap-2">
          <Button href={article.url} target="_blank" rel="noopener noreferrer">
            Continue reading the full story
            <ArrowUpRight class="size-4" />
          </Button>
          {#if article.kind === "hn" && article.comments && article.url.includes("item?id=")}
            <Button
              variant="outline"
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              Join the {article.comments} comment discussion
            </Button>
          {/if}
        </div>
      </div>

      <Separator class="my-8" />

      <dl class="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
        <div>
          <dt class="text-[11px] tracking-wide text-muted-foreground uppercase">Published</dt>
          <dd class="mt-0.5 font-medium">{formatDate(article.publishedAt, { day: "numeric", month: "short" })}</dd>
        </div>
        <div>
          <dt class="text-[11px] tracking-wide text-muted-foreground uppercase">Wire</dt>
          <dd class="mt-0.5 font-medium">{article.kind === "hn" ? "Discussion" : "News index"}</dd>
        </div>
        <div>
          <dt class="text-[11px] tracking-wide text-muted-foreground uppercase">Section</dt>
          <dd class="mt-0.5 font-medium">{sectionLabel(article.section)}</dd>
        </div>
        <div>
          <dt class="text-[11px] tracking-wide text-muted-foreground uppercase">Language</dt>
          <dd class="mt-0.5 font-medium">{article.language || "English"}</dd>
        </div>
      </dl>
    </article>

    {#if related.length}
      <section class="hairline border-t py-8">
        <SectionHeading title="More from {sectionLabel(article.section) || 'the wire'}" />
        <div class="mt-4 grid gap-6 sm:grid-cols-3">
          {#each related as item (item.id)}
            <StoryCard article={item} variant="standard" showSummary={false} />
          {/each}
        </div>
      </section>
    {/if}
  {/if}
</main>

<NewsFooter />
