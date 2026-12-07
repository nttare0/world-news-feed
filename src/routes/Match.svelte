<script>
  import { ArrowLeft, MapPin, Users } from "@lucide/svelte";
  import NewsHeader from "$lib/components/news/NewsHeader.svelte";
  import NewsFooter from "$lib/components/news/NewsFooter.svelte";
  import SectionHeading from "$lib/components/news/SectionHeading.svelte";
  import StorySkeleton from "$lib/components/news/StorySkeleton.svelte";
  import FeedNotice from "$lib/components/news/FeedNotice.svelte";
  import Seo from "$lib/components/news/Seo.svelte";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { competition } from "$lib/sport/api.js";
  import { createMatch } from "$lib/stores/sport.svelte.js";
  import { formatDay, formatTime } from "$lib/sport/format.js";
  import { describeRoute } from "$lib/seo.js";

  let { competition: slug = "premier-league", eventId = "" } = $props();

  const active = $derived(competition(slug));
  const meta = $derived(
    describeRoute("/sport/match", { competition: active.name, match: eventId }),
  );

  // svelte-ignore state_referenced_locally
  const detail = createMatch(slug, eventId);
  const data = $derived(detail.state.data);
  const match = $derived(data?.match ?? null);

  const result = $derived.by(() => {
    if (!match) return "";
    const home = Number(match.home.score);
    const away = Number(match.away.score);
    if (!match.completed) return "";
    if (home === away) return "Draw";
    return home > away ? `${match.home.name} won` : `${match.away.name} won`;
  });

  const formFor = (/** @type {string} */ teamId) =>
    data?.form?.find((/** @type {any} */ side) => side.id === teamId) ?? null;
</script>

<Seo path="/sport/match" title={meta.title} description={meta.description} />

<NewsHeader />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-[60rem] px-4 sm:px-6">
  <div class="py-4">
    <a
      href="#/sport/{active.slug}"
      class="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft class="size-3.5" />
      Back to {active.short}
    </a>
  </div>

  {#if detail.state.loading && !data}
    <StorySkeleton rows={6} />
  {:else if detail.state.error && !data}
    <div class="py-8"><FeedNotice message={detail.state.error} onRetry={detail.reload} /></div>
  {:else}
    <!-- Scoreline -->
    <header class="hairline border-b pb-6">
      <div class="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{active.short}</Badge>
        {#if match?.live}
          <Badge variant="brand">{match.status}</Badge>
        {:else if match?.completed}
          <Badge variant="secondary">Full time</Badge>
        {:else if match}
          <Badge variant="secondary">{match.status}</Badge>
        {/if}
        {#if result}
          <span class="text-xs text-muted-foreground">{result}</span>
        {/if}
      </div>

      {#if match}
        <div class="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div class="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
            {#if match.home.logo}
              <img src={match.home.logo} alt="" class="size-10 object-contain" decoding="async" />
            {/if}
            <div class="min-w-0">
              <p class="cn-font-heading text-lg font-semibold leading-tight">{match.home.name}</p>
              {#if match.home.record}
                <p class="text-[11px] text-muted-foreground tabular-nums">{match.home.record}</p>
              {/if}
            </div>
          </div>

          <div class="text-center">
            <p class="cn-font-heading text-3xl font-semibold tabular-nums">
              {match.home.score || 0}<span class="mx-1 text-muted-foreground">–</span>{match.away.score || 0}
            </p>
            <p class="mt-1 text-[11px] text-muted-foreground">
              {formatDay(match.startsAt)} · {formatTime(match.startsAt)}
            </p>
          </div>

          <div class="flex flex-col items-end gap-2 sm:flex-row-reverse sm:items-center sm:gap-3">
            {#if match.away.logo}
              <img src={match.away.logo} alt="" class="size-10 object-contain" decoding="async" />
            {/if}
            <div class="min-w-0 text-right sm:text-left">
              <p class="cn-font-heading text-lg font-semibold leading-tight">{match.away.name}</p>
              {#if match.away.record}
                <p class="text-[11px] text-muted-foreground tabular-nums">{match.away.record}</p>
              {/if}
            </div>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
          {#if data?.venue || match.venue}
            <span class="flex items-center gap-1"><MapPin class="size-3" />{data?.venue || match.venue}</span>
          {/if}
          {#if data?.attendance || match.attendance}
            <span class="flex items-center gap-1"><Users class="size-3" />{data?.attendance || match.attendance} attendance</span>
          {/if}
          {#if match.detail}
            <span>{match.detail}</span>
          {/if}
        </div>
      {/if}
    </header>

    <div class="grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <section class="min-w-0">
        <SectionHeading title="Goals" eyebrow="Timeline" />
        {#if data?.scorers?.length}
          <ol class="hairline mt-3 border-t">
            {#each data.scorers as goal (goal.player + goal.minute)}
              <li class="hairline flex items-center gap-3 border-b py-2 text-sm last:border-b-0">
                <span class="w-10 shrink-0 text-xs text-muted-foreground tabular-nums">{goal.minute}</span>
                <span class="min-w-0 flex-1 truncate">{goal.player}</span>
                {#if goal.penalty}<Badge variant="outline">pen</Badge>{/if}
                {#if goal.own}<Badge variant="outline">og</Badge>{/if}
                <span class="shrink-0 truncate text-xs text-muted-foreground">{goal.team}</span>
              </li>
            {/each}
          </ol>
        {:else}
          <p class="mt-3 text-sm text-muted-foreground">No goals were recorded for this match.</p>
        {/if}

        {#if data?.cards?.length}
          <div class="mt-8">
            <SectionHeading title="Cards" />
            <ul class="hairline mt-3 border-t">
              {#each data.cards as card (card.player + card.minute + card.kind)}
                <li class="hairline flex items-center gap-3 border-b py-2 text-sm last:border-b-0">
                  <span class="w-10 shrink-0 text-xs text-muted-foreground tabular-nums">{card.minute}</span>
                  <span
                    class="size-2.5 shrink-0 rounded-sm {card.kind === 'red' ? 'bg-brand' : 'bg-yellow-400'}"
                    aria-label={card.kind === "red" ? "Red card" : "Yellow card"}
                  ></span>
                  <span class="min-w-0 flex-1 truncate">{card.player}</span>
                  <span class="shrink-0 truncate text-xs text-muted-foreground">{card.team}</span>
                </li>
              {/each}
            </ul>
          </div>
        {/if}
      </section>

      <section class="min-w-0">
        <SectionHeading title="Match statistics" eyebrow="Both teams" />
        {#if data?.stats?.length}
          <div class="mt-3 space-y-2">
            {#each data.stats as stat (stat.label)}
              <div class="grid grid-cols-[3rem_1fr_3rem] items-center gap-2 text-xs">
                <span class="text-right font-medium tabular-nums">{stat.home}</span>
                <div>
                  <p class="mb-1 text-center text-[10px] tracking-wide text-muted-foreground uppercase">
                    {stat.label}
                  </p>
                  <div class="flex h-1 gap-0.5">
                    <div class="flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        class="h-full rounded-full bg-brand"
                        style="width:{share(stat.home, stat.away)}%"
                      ></div>
                    </div>
                    <div class="flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        class="ml-auto h-full rounded-full bg-foreground/40"
                        style="width:{100 - share(stat.home, stat.away)}%"
                      ></div>
                    </div>
                  </div>
                </div>
                <span class="font-medium tabular-nums">{stat.away}</span>
              </div>
            {/each}
          </div>
        {:else}
          <p class="mt-3 text-sm text-muted-foreground">
            No team statistics were published for this match.
          </p>
        {/if}

        {#if data?.leaders?.length}
          <div class="mt-8">
            <SectionHeading title="Leaders" />
            <ul class="hairline mt-3 divide-y border-t text-sm">
              {#each data.leaders as leader (leader.title)}
                <li class="flex items-center justify-between gap-3 py-2">
                  <span class="truncate text-muted-foreground">{leader.title}</span>
                  <span class="shrink-0 font-medium">{leader.player} · {leader.value}</span>
                </li>
              {/each}
            </ul>
          </div>
        {/if}
      </section>
    </div>

    <!-- Last five, both sides -->
    {#if data?.form?.some((/** @type {any} */ side) => side.games.length)}
      <section class="hairline border-t py-8">
        <SectionHeading title="Recent form" eyebrow="Last five" />
        <div class="mt-4 grid gap-8 sm:grid-cols-2">
          {#each data.form as side (side.id)}
            {#if side.games.length}
              <div>
                <p class="mb-2 flex items-center gap-2 text-sm font-medium">
                  {#if side.logo}
                    <img src={side.logo} alt="" class="size-4 object-contain" loading="lazy" decoding="async" />
                  {/if}
                  {side.name}
                </p>
                <ul class="hairline border-t">
                  {#each side.games as game (game.id)}
                    <li class="hairline flex items-center gap-2 border-b py-2 text-xs last:border-b-0">
                      <span
                        class="grid size-5 shrink-0 place-items-center rounded-sm text-[10px] font-semibold {game.result ===
                        'W'
                          ? 'bg-brand text-brand-foreground'
                          : game.result === 'D'
                            ? 'bg-muted text-foreground'
                            : 'bg-foreground/10 text-muted-foreground'}"
                      >{game.result}</span>
                      <span class="text-muted-foreground">{game.atVs}</span>
                      <span class="min-w-0 flex-1 truncate">{game.opponent}</span>
                      <span class="shrink-0 font-medium tabular-nums">{game.score}</span>
                    </li>
                  {/each}
                </ul>
              </div>
            {/if}
          {/each}
        </div>
      </section>
    {/if}
  {/if}
</main>

<NewsFooter />

<script module>
  /**
   * Convert two stat strings into a 0–100 share for the comparison bar.
   * Non-numeric labels (streaks, records) fall back to an even split.
   * @param {string} home
   * @param {string} away
   */
  function share(home, away) {
    const a = Number(home);
    const b = Number(away);
    if (!Number.isFinite(a) || !Number.isFinite(b) || a + b === 0) return 50;
    return Math.round((a / (a + b)) * 100);
  }
</script>
