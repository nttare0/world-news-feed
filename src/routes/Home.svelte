<script>
  import NewsHeader from "$lib/components/news/NewsHeader.svelte";
  import NewsFooter from "$lib/components/news/NewsFooter.svelte";
  import LiveTicker from "$lib/components/news/LiveTicker.svelte";
  import MarketStrip from "$lib/components/news/MarketStrip.svelte";
  import SectionHeading from "$lib/components/news/SectionHeading.svelte";
  import StoryCard from "$lib/components/news/StoryCard.svelte";
  import StorySkeleton from "$lib/components/news/StorySkeleton.svelte";
  import FeedNotice from "$lib/components/news/FeedNotice.svelte";
  import LiveStatus from "$lib/components/news/LiveStatus.svelte";
  import VideoRail from "$lib/components/news/VideoRail.svelte";
  import Seo from "$lib/components/news/Seo.svelte";
  import { describeRoute } from "$lib/seo.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { createHomeFeed } from "$lib/stores/feeds.svelte.js";
  import { hydrateImages } from "$lib/stores/images.svelte.js";
  import { timeAgo } from "$lib/news/format.js";
  import { sectionLabel } from "$lib/news/sections.js";

  const { state: feedState, reload } = createHomeFeed();
  const meta = describeRoute("/");

  const feed = $derived(feedState.data);
  const world = $derived(feed?.world.articles ?? []);
  const wire = $derived(feed?.wire.articles ?? []);
  const space = $derived(feed?.space.articles ?? []);
  const hackerNews = $derived(feed?.hackerNews.articles ?? []);
  const politics = $derived(feed?.politics.articles ?? []);
  const business = $derived(feed?.business.articles ?? []);
  const technology = $derived(feed?.technology.articles ?? []);

  const lead = $derived(world[0] ?? wire[0] ?? null);
  const secondary = $derived(world.slice(1, 5));
  const earlyWire = $derived(
    wire.filter((/** @type {any} */ article) => article.url !== lead?.url).slice(0, 7),
  );
  const worldMore = $derived(
    world.slice(5).filter((/** @type {any} */ article) => article.url !== lead?.url),
  );
  // A desk's own error is the honest signal: the page-level one almost never
  // fires because every desk is fetched independently.
  const leadFailed = $derived(Boolean(feed?.world.error && feed?.wire.error));
  const wireFailed = $derived(Boolean(feed?.wire.error));
  const politicsFailed = $derived(Boolean(feed?.politics.error));
  const businessFailed = $derived(Boolean(feed?.business.error));
  const scienceFailed = $derived(Boolean(feed?.science.error && feed?.space.error));

  const videos = $derived(feed?.videos?.videos ?? []);
  const devto = $derived(feed?.devto.articles ?? []);
  const markets = $derived(feed?.markets ?? null);

  // Ask the media API for pictures for every headline on the page, lead first.
  $effect(() => {
    if (!feed) return;
    hydrateImages(
      [...world, ...wire, ...politics, ...business, ...technology, ...space],
      { limit: 30, topN: 3 },
    );
  });
</script>

<Seo path="/" title={meta.title} description={meta.description} />

<NewsHeader />
<LiveTicker articles={wire.length ? wire : world} />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-[80rem] px-4 sm:px-6">
  <div class="pt-2 pb-1">
    <MarketStrip {markets} />
  </div>

  <!-- Front page lead -->
  <section class="grid gap-8 py-6 lg:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)] lg:gap-10">
    <div class="min-w-0">
      <div class="mb-4 flex items-center justify-between">
        <p class="text-[11px] font-semibold tracking-[0.18em] text-muted-foreground uppercase">
          Front page
        </p>
        <LiveStatus updatedAt={feedState.updatedAt} loading={feedState.loading} />
      </div>

      {#if feedState.loading && !lead}
        <StorySkeleton variant="lead" />
      {:else if lead}
        <StoryCard article={lead} variant="lead" />
      {:else}
        <FeedNotice
          tone={leadFailed ? "error" : "info"}
          message={leadFailed
            ? "The live feeds could not be reached from this network."
            : "No lead story is available in this view yet."}
          onRetry={reload}
        />
      {/if}
    </div>

    <aside class="min-w-0 border-t pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
      <SectionHeading title="The latest wire" eyebrow="Last 24 hours" href="#/latest" linkLabel="Full wire" />
      <div class="divide-y">
        {#if earlyWire.length}
          {#each earlyWire as article (article.id)}
            <StoryCard {article} variant="list" />
          {/each}
        {:else if feedState.loading}
          <div class="py-5"><StorySkeleton rows={4} /></div>
        {:else}
          <p class="py-6 text-sm text-muted-foreground">
            {wireFailed
              ? "The wire desks did not respond."
              : "The global index is quiet — the desks below are still live."}
          </p>
        {/if}
      </div>
    </aside>
  </section>

  {#if secondary.length}
    <section class="hairline grid gap-6 border-t py-6 sm:grid-cols-2 lg:grid-cols-4">
      {#each secondary as article (article.id)}
        <StoryCard {article} variant="standard" showSummary={true} />
      {/each}
    </section>
  {/if}

  <!-- Politics + Business -->
  <div class="hairline grid gap-10 border-t py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
    <section class="min-w-0">
      <SectionHeading title="Politics" href="#/section/politics" />
      {#if politics.length}
        <div class="mt-4 grid gap-6 sm:grid-cols-2">
          {#each politics.slice(0, 2) as article (article.id)}
            <StoryCard {article} variant="standard" showSummary={false} />
          {/each}
        </div>
        <div class="mt-4 divide-y">
          {#each politics.slice(2, 6) as article (article.id)}
            <StoryCard {article} variant="list" />
          {/each}
        </div>
      {:else if feedState.loading}
        <div class="mt-5"><StorySkeleton rows={3} /></div>
      {:else}
        <div class="mt-4">
          <FeedNotice
            compact
            tone={politicsFailed ? "error" : "info"}
            message={politicsFailed
              ? "The politics desk could not be reached."
              : "No politics stories in the last two days."}
            onRetry={reload}
          />
        </div>
      {/if}
    </section>

    <section class="min-w-0">
      <SectionHeading title="Business & markets" href="#/section/business" />
      {#if business.length}
        <div class="mt-4 divide-y">
          {#each business.slice(0, 6) as article (article.id)}
            <StoryCard {article} variant="list" />
          {/each}
        </div>
      {:else if feedState.loading}
        <div class="mt-5"><StorySkeleton rows={3} /></div>
      {:else}
        <div class="mt-4">
          <FeedNotice
            compact
            tone={businessFailed ? "error" : "info"}
            message={businessFailed
              ? "The business desk could not be reached."
              : "No business stories in the last two days."}
            onRetry={reload}
          />
        </div>
      {/if}
    </section>
  </div>

  <!-- Technology + Science -->
  <div class="hairline grid gap-10 border-t py-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
    <section class="min-w-0">
      <SectionHeading title="Technology" eyebrow="Discussion" href="#/section/technology" />
      <div class="mt-4 divide-y">
        {#each hackerNews.slice(0, 6) as article (article.id)}
          <article class="group flex items-start gap-3 py-3">
            <span class="mt-0.5 w-6 shrink-0 text-right font-mono text-xs text-muted-foreground">
              {article.points}
            </span>
            <div class="min-w-0">
              <a href="#/article/{article.id}" class="block">
                <h3
                  class="cn-font-heading text-[1rem] leading-snug font-medium decoration-brand/40 underline-offset-4 group-hover:underline"
                >
                  {article.title}
                </h3>
              </a>
              <p class="mt-0.5 text-xs text-muted-foreground">
                {article.comments} comments · {timeAgo(article.publishedAt)} ago
              </p>
            </div>
          </article>
        {/each}
      </div>
      {#if devto.length}
        <div class="mt-6 grid gap-6 border-t pt-6 sm:grid-cols-2">
          {#each devto.slice(0, 2) as article (article.id)}
            <StoryCard {article} variant="standard" showSummary={false} />
          {/each}
        </div>
      {:else if technology.length}
        <div class="mt-6 grid gap-6 border-t pt-6 sm:grid-cols-2">
          {#each technology.slice(0, 2) as article (article.id)}
            <StoryCard {article} variant="compact" />
          {/each}
        </div>
      {/if}
    </section>

    <section class="min-w-0">
      <SectionHeading title="Science & space" eyebrow="Research" href="#/section/science" />
      {#if space.length}
        <div class="mt-4">
          <StoryCard article={space[0]} variant="standard" showSummary={false} />
          <div class="mt-4 divide-y">
            {#each space.slice(1, 5) as article (article.id)}
              <StoryCard {article} variant="list" />
            {/each}
          </div>
        </div>
      {:else if feedState.loading}
        <div class="mt-5"><StorySkeleton rows={3} /></div>
      {:else}
        <div class="mt-4">
          <FeedNotice
            compact
            tone={scienceFailed ? "error" : "info"}
            message={scienceFailed
              ? "The science desk could not be reached."
              : "No science stories in the last two days."}
            onRetry={reload}
          />
        </div>
      {/if}
    </section>
  </div>

  <VideoRail
    videos={videos}
    loading={feedState.loading}
    error={feed?.videos?.error ?? ""}
    onRetry={reload}
    title="Video desk"
  />

  <!-- More world + the wire -->
  <section class="hairline grid gap-10 border-t py-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
    <div class="min-w-0">
      <SectionHeading title="More from the world" href="#/section/world" />
      <div class="mt-4 flex flex-col">
        {#each worldMore.slice(0, 6) as article (article.id)}
          <StoryCard {article} variant="list" />
        {/each}
      </div>
    </div>
    <aside class="min-w-0">
      <SectionHeading title="Across the wire" eyebrow="Global press" />
      <ol class="mt-4 space-y-3">
        {#each wire.slice(0, 10) as article, index (article.id)}
          <li class="flex gap-3">
            <span class="mt-0.5 w-5 shrink-0 font-mono text-xs text-muted-foreground">{index + 1}</span>
            <div class="min-w-0">
              <a href="#/article/{article.id}" class="group block">
                <p
                  class="text-[0.9rem] leading-snug decoration-brand/40 underline-offset-4 group-hover:underline"
                >
                  {article.title}
                </p>
              </a>
              <p class="mt-0.5 text-[11px] text-muted-foreground uppercase">
                {sectionLabel(article.section)} · {timeAgo(article.publishedAt)}
              </p>
            </div>
          </li>
        {/each}
      </ol>
    </aside>
  </section>

  <!-- Transparency / sources -->
  <section class="hairline mt-4 grid gap-8 border-t py-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
    <div>
      <h2 class="cn-font-heading text-2xl font-semibold tracking-tight">How this front page is built</h2>
      <p class="mt-3 max-w-[62ch] text-sm leading-relaxed text-muted-foreground">
        Ubuntu News is a live reading room, not a newsroom. Headlines are gathered continuously from
        open news indexes and community sources, and photographs are supplied by an open media
        library. Nothing is generated or paraphrased, nothing is republished in full, and every
        story links straight to where it was published.
      </p>
      <div class="mt-5 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" href="#/about">How it works</Button>
        <Button variant="ghost" size="sm" onclick={() => reload()}>Refresh feeds</Button>
      </div>
    </div>
    <dl class="grid grid-cols-2 gap-4 self-start text-sm">
      <div class="rounded-lg border p-3">
        <dt class="text-xs tracking-wide text-muted-foreground uppercase">Wire stories</dt>
        <dd class="cn-font-heading mt-1 text-2xl font-semibold">{wire.length}</dd>
      </div>
      <div class="rounded-lg border p-3">
        <dt class="text-xs tracking-wide text-muted-foreground uppercase">World desk</dt>
        <dd class="cn-font-heading mt-1 text-2xl font-semibold">{world.length}</dd>
      </div>
      <div class="rounded-lg border p-3">
        <dt class="text-xs tracking-wide text-muted-foreground uppercase">Science</dt>
        <dd class="cn-font-heading mt-1 text-2xl font-semibold">{space.length}</dd>
      </div>
      <div class="rounded-lg border p-3">
        <dt class="text-xs tracking-wide text-muted-foreground uppercase">Updated</dt>
        <dd class="mt-1.5 text-sm font-medium">{feedState.updatedAt ? timeAgo(feedState.updatedAt) + " ago" : "—"}</dd>
      </div>
    </dl>
  </section>
</main>

<NewsFooter />
