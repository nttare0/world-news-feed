<script>
  import { ArrowLeft, ArrowUpRight, Bookmark, Check, Clock, Share2 } from "@lucide/svelte";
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
  import { formatDateTime, timeAgo } from "$lib/news/format.js";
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

<svelte:head>
  <title>{article ? `${article.title} — Ubuntu News` : "Story — Ubuntu News"}</title>
  {#if article}
    <meta name="description" content={article.summary || article.title} />
    <meta property="og:title" content={article.title} />
    <meta property="og:description" content={article.summary || article.title} />
    {#if article.image}
      <meta property="og:image" content={article.image} />
    {/if}
  {/if}
</svelte:head>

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
          <Badge variant="outline">{article.source}</Badge>
          {#if article.country}
            <Badge variant="ghost">{article.country}</Badge>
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
            <span>Published by {article.source}</span>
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

      {#if article.image}
        <figure class="mt-6">
          <StoryImage src={article.image} alt={article.title} source={article.source} ratio="wide" priority={true} class="rounded-sm" />
          <figcaption class="mt-2 text-xs text-muted-foreground">
            Image courtesy of {article.source}. Ubuntu News links to the original article.
          </figcaption>
        </figure>
      {/if}

      <div class="mt-8 rounded-xl border bg-muted/30 p-5">
        <p class="text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          Read the full story at the source
        </p>
        <p class="mt-2 text-sm leading-relaxed text-muted-foreground">
          Ubuntu News is an aggregator: the reporting belongs to {article.source}. Continue on{" "}
          {article.domain} to read the complete article, see the photographer's credit and support
          the newsroom that produced it.
        </p>
        <div class="mt-4 flex flex-wrap items-center gap-2">
          <Button href={article.url} target="_blank" rel="noopener noreferrer">
            Continue reading on {article.source}
            <ArrowUpRight class="size-4" />
          </Button>
          {#if article.kind === "hn" && article.comments}
            <Button
              variant="outline"
              href="https://news.ycombinator.com/item?id={article.url.split('id=')[1] ?? ''}"
              target="_blank"
              rel="noopener noreferrer"
            >
              {article.comments} comments on HN
            </Button>
          {/if}
        </div>
      </div>

      <Separator class="my-8" />

      <dl class="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
        <div>
          <dt class="text-[11px] tracking-wide text-muted-foreground uppercase">Publisher</dt>
          <dd class="mt-0.5 font-medium">{article.source}</dd>
        </div>
        <div>
          <dt class="text-[11px] tracking-wide text-muted-foreground uppercase">Domain</dt>
          <dd class="mt-0.5 truncate font-medium">{article.domain || "—"}</dd>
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
