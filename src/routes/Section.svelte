<script>
  import NewsHeader from "$lib/components/news/NewsHeader.svelte";
  import NewsFooter from "$lib/components/news/NewsFooter.svelte";
  import LiveTicker from "$lib/components/news/LiveTicker.svelte";
  import SectionHeading from "$lib/components/news/SectionHeading.svelte";
  import StoryCard from "$lib/components/news/StoryCard.svelte";
  import StorySkeleton from "$lib/components/news/StorySkeleton.svelte";
  import FeedNotice from "$lib/components/news/FeedNotice.svelte";
  import LiveStatus from "$lib/components/news/LiveStatus.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { createSectionFeed } from "$lib/stores/feeds.svelte.js";
  import { hydrateImages } from "$lib/stores/images.svelte.js";
  import { SECTIONS } from "$lib/news/sections.js";
  import Seo from "$lib/components/news/Seo.svelte";
  import { describeRoute } from "$lib/seo.js";

  let { slug = "world" } = $props();

  const section = $derived(SECTIONS.find((item) => item.slug === slug) ?? { slug, label: slug, blurb: "" });
  const meta = $derived(describeRoute(`/section/${slug}`, { section: section.label }));
  // `App` re-mounts this component per route, so the slug is intentionally captured once.
  // svelte-ignore state_referenced_locally
  const { state: feedState, reload } = createSectionFeed(slug);

  const data = $derived(feedState.data);
  const articles = $derived(data?.articles ?? []);
  const discussion = $derived(data?.discussion ?? []);
  const lead = $derived(articles[0] ?? null);
  const rest = $derived(articles.slice(1));

  $effect(() => {
    if (articles.length) hydrateImages(articles, { limit: 22, topN: 2 });
  });
</script>

<Seo path={`/section/${slug}`} title={meta.title} description={meta.description} />

<NewsHeader />
<LiveTicker articles={articles} label="{section.label} live" />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-[80rem] px-4 sm:px-6">
  <div class="hairline flex flex-col gap-3 border-b py-6 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <p class="text-[11px] font-semibold tracking-[0.18em] text-brand uppercase">Section</p>
      <h1 class="cn-font-heading mt-1 text-4xl font-semibold tracking-tight">{section.label}</h1>
      <p class="mt-1 max-w-[52ch] text-sm text-muted-foreground">{section.blurb}</p>
    </div>
    <div class="flex items-center gap-3">
      <LiveStatus updatedAt={feedState.updatedAt} loading={feedState.loading} />
      <Button variant="outline" size="sm" onclick={() => reload()}>Refresh</Button>
    </div>
  </div>

  {#if feedState.loading && !lead}
    <div class="grid gap-8 py-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <StorySkeleton variant="lead" />
      <StorySkeleton rows={5} />
    </div>
  {:else if lead}
    <div class="grid gap-10 py-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div class="min-w-0">
        <StoryCard {lead} variant="lead" />
        <div class="mt-8 grid gap-6 sm:grid-cols-2">
          {#each rest.slice(0, 4) as article (article.id)}
            <StoryCard {article} variant="standard" />
          {/each}
        </div>
        <div class="hairline mt-8 divide-y border-t">
          {#each rest.slice(4) as article (article.id)}
            <StoryCard {article} variant="list" />
          {/each}
        </div>
      </div>

      <aside class="min-w-0 lg:border-l lg:pl-8">
        {#if discussion.length}
          <SectionHeading title="In discussion" eyebrow="Community" />
          <div class="mt-3 divide-y">
            {#each discussion.slice(0, 8) as article (article.id)}
              <article class="group py-3">
                <a href="#/article/{article.id}" class="block">
                  <h3 class="text-[0.92rem] leading-snug group-hover:underline">{article.title}</h3>
                </a>
                <p class="mt-0.5 text-[11px] text-muted-foreground">
                  {article.points} points · {article.comments} comments
                </p>
              </article>
            {/each}
          </div>
        {/if}

        <div class="hairline mt-6 border-t pt-4">
          <SectionHeading title="Sections" />
          <ul class="mt-3 space-y-1.5 text-sm">
            {#each SECTIONS.filter((item) => item.slug !== slug) as item (item.slug)}
              <li>
                <a href="#/section/{item.slug}" class="text-muted-foreground hover:text-brand">
                  {item.label}
                </a>
              </li>
            {/each}
          </ul>
        </div>

        {#if data?.failures}
          <div class="mt-6">
            <FeedNotice
              compact
              message="{data.failures} of {data.sources} desks did not respond — showing the rest."
              onRetry={reload}
            />
          </div>
        {/if}
      </aside>
    </div>
  {:else}
    <div class="py-10">
      <FeedNotice
        tone={feedState.error ? "error" : "info"}
        message={feedState.error
          ? "This desk could not be reached — the feeds did not respond. Retry to try again."
          : `${section.label} has no new stories in the last two days.`}
        onRetry={reload}
      />
    </div>
  {/if}
</main>

<NewsFooter />
