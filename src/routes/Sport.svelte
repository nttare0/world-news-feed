<script>
  import NewsHeader from "$lib/components/news/NewsHeader.svelte";
  import NewsFooter from "$lib/components/news/NewsFooter.svelte";
  import SectionHeading from "$lib/components/news/SectionHeading.svelte";
  import StoryCard from "$lib/components/news/StoryCard.svelte";
  import StorySkeleton from "$lib/components/news/StorySkeleton.svelte";
  import FeedNotice from "$lib/components/news/FeedNotice.svelte";
  import LiveStatus from "$lib/components/news/LiveStatus.svelte";
  import Seo from "$lib/components/news/Seo.svelte";
  import MatchCard from "$lib/components/sport/MatchCard.svelte";
  import FixturesBoard from "$lib/components/sport/FixturesBoard.svelte";
  import LeagueTable from "$lib/components/sport/LeagueTable.svelte";
  import LatencyPanel from "$lib/components/sport/LatencyPanel.svelte";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import { COMPETITIONS, competition } from "$lib/sport/api.js";
  import {
    createLatency,
    createScoreboard,
    createSportNews,
    createTable,
    saveCompetition,
    savedCompetition,
  } from "$lib/stores/sport.svelte.js";
  import { navigate } from "$lib/router.svelte.js";
  import { describeRoute } from "$lib/seo.js";

  let { slug } = $props();

  // The route is the source of truth once one is present; otherwise reopen the
  // competition the reader last looked at. `App` remounts this page per route,
  // so capturing the slug once is deliberate.
  // svelte-ignore state_referenced_locally
  const routeSlug = slug;
  const initial =
    routeSlug && competition(routeSlug).slug === routeSlug ? routeSlug : savedCompetition();
  const active = $derived(competition(slug || initial));
  const meta = $derived(describeRoute("/sport", { competition: active.name }));

  // svelte-ignore state_referenced_locally
  const scoreboard = createScoreboard(initial);
  // svelte-ignore state_referenced_locally
  const table = createTable(initial);
  // svelte-ignore state_referenced_locally
  const news = createSportNews(initial);
  const latency = createLatency(3);

  const board = $derived(scoreboard.state.data);
  const tableData = $derived(table.state.data);
  const league = $derived(board?.league ?? null);
  const articles = $derived(news.state.data?.articles ?? []);

  const totals = $derived({
    live: board?.live.length ?? 0,
    upcoming: board?.upcoming.length ?? 0,
    results: board?.results.length ?? 0,
    teams: tableData?.tables?.[0]?.rows.length ?? 0,
  });

  /** @param {string} next */
  function choose(next) {
    if (next === active.slug) return;
    saveCompetition(next);
    navigate(`/sport/${next}`);
  }

  function reloadAll() {
    scoreboard.reload();
    table.reload();
    news.reload();
  }

  const grouped = $derived(
    COMPETITIONS.reduce((acc, item) => {
      const key = item.sport === "basketball" ? "Basketball" : "Football";
      (acc[key] ??= []).push(item);
      return acc;
    }, /** @type {Record<string, typeof COMPETITIONS>} */ ({})),
  );
</script>

<Seo path="/sport" title={meta.title} description={meta.description} />

<NewsHeader />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-[80rem] px-4 sm:px-6">
  <div class="hairline flex flex-col gap-3 border-b py-6 sm:flex-row sm:items-end sm:justify-between">
    <div class="min-w-0">
      <p class="text-[11px] font-semibold tracking-[0.18em] text-brand uppercase">Scores &amp; fixtures</p>
      <h1 class="cn-font-heading mt-1 flex items-center gap-3 text-4xl font-semibold tracking-tight">
        Sport
        {#if totals.live}
          <Badge variant="brand">{totals.live} live</Badge>
        {/if}
      </h1>
      <p class="mt-1 max-w-[56ch] text-sm text-muted-foreground">
        Fixtures, live scores, results, league tables and match detail — pulled straight from the
        providers, refreshed as they update.
      </p>
    </div>
    <div class="flex items-center gap-3">
      <LiveStatus updatedAt={scoreboard.state.updatedAt} loading={scoreboard.state.loading} />
      <Button variant="outline" size="sm" onclick={reloadAll}>Refresh</Button>
    </div>
  </div>

  <!-- Competition picker -->
  <div class="hairline flex flex-col gap-2 border-b py-4">
    {#each Object.entries(grouped) as [sport, items] (sport)}
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="w-full text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase sm:w-20">
          {sport}
        </span>
        {#each items as item (item.slug)}
          <button
            type="button"
            onclick={() => choose(item.slug)}
            aria-current={item.slug === active.slug ? "page" : undefined}
            class="flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors {item.slug ===
            active.slug
              ? 'border-foreground bg-foreground text-background'
              : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground'}"
          >
            {#if item.logo}
              <img src={item.logo} alt="" class="size-3.5 object-contain" loading="lazy" decoding="async" />
            {/if}
            {item.short}
          </button>
        {/each}
      </div>
    {/each}
  </div>

  <!-- Scoreline summary -->
  <dl class="hairline grid grid-cols-2 gap-4 border-b py-4 sm:grid-cols-4">
    {#each [
      { label: "Live now", value: totals.live },
      { label: "Upcoming", value: totals.upcoming },
      { label: "Results", value: totals.results },
      { label: "Teams in table", value: totals.teams },
    ] as stat (stat.label)}
      <div>
        <dt class="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">{stat.label}</dt>
        <dd class="cn-font-heading mt-1 text-2xl font-semibold tabular-nums">{stat.value}</dd>
      </div>
    {/each}
  </dl>

  <div class="grid gap-10 py-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
    <!-- Fixtures and results -->
    <section class="min-w-0">
      <div class="mb-3 flex items-center justify-between gap-3">
        <h2 class="cn-font-heading text-xl font-semibold">{active.name}</h2>
        {#if league?.season}
          <span class="shrink-0 text-xs text-muted-foreground">{league.season}</span>
        {/if}
      </div>

      {#if scoreboard.state.error && !board}
        <FeedNotice message={scoreboard.state.error} onRetry={scoreboard.reload} />
      {:else}
        <FixturesBoard
          {board}
          loading={scoreboard.state.loading}
          error={scoreboard.state.error}
          onRetry={scoreboard.reload}
        />
      {/if}
    </section>

    <!-- Table + coverage -->
    <aside class="min-w-0 lg:border-l lg:pl-8">
      <SectionHeading title="Standings" eyebrow={active.short} />
      <div class="mt-3">
        <LeagueTable
          table={tableData}
          loading={table.state.loading}
          error={table.state.error}
          onRetry={table.reload}
        />
      </div>

      {#if board?.all?.length}
        <div class="mt-8">
          <SectionHeading title="Next up" eyebrow="Kick-off, your time" />
          <div class="hairline mt-2 border-t">
            {#each board.upcoming.slice(0, 4) as match (match.id)}
              <MatchCard {match} variant="compact" />
            {/each}
          </div>
        </div>
      {/if}
    </aside>
  </div>

  <!-- Competition news -->
  <section class="hairline border-t py-8">
    <SectionHeading title="Sport coverage" eyebrow="Latest" />
    {#if news.state.loading && !articles.length}
      <div class="mt-4 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {#each Array.from({ length: 3 }) as _, index (index)}
          <StorySkeleton rows={1} />
        {/each}
      </div>
    {:else if articles.length}
      <div class="mt-4 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {#each articles.slice(0, 6) as article (article.id)}
          <StoryCard {article} variant="standard" showSummary={true} />
        {/each}
      </div>
    {:else}
      <div class="mt-4">
        <FeedNotice
          tone={news.state.error ? "error" : "info"}
          message={news.state.error
            ? "Coverage for this competition could not be reached."
            : "No coverage has been published for this competition today."}
          onRetry={news.reload}
        />
      </div>
    {/if}
  </section>

  <!-- How the data moves -->
  <section class="hairline border-t py-8">
    <SectionHeading title="Where this comes from" eyebrow="Two providers" />
    <div class="mt-3 grid gap-6 text-sm sm:grid-cols-2">
      <div>
        <p class="text-muted-foreground">
          Scores, fixtures, tables, match detail and coverage are read live from a public sports
          data service that allows direct browser requests, so no proxy sits in the path.
        </p>
      </div>
      <div>
        <p class="text-muted-foreground">
          German league fixtures and tables are cross-checked against a second, independent open
          data source — the two agree line for line, which is why the comparison is shown rather
          than hidden.
        </p>
      </div>
    </div>
  </section>

  <LatencyPanel
    latency={latency.state.data}
    loading={latency.state.loading}
    error={latency.state.error}
    onRetry={latency.reload}
  />
</main>

<NewsFooter />
