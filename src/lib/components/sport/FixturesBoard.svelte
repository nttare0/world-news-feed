<script>
  import { Radio, Trophy } from "@lucide/svelte";
  import MatchCard from "./MatchCard.svelte";
  import FeedNotice from "$lib/components/news/FeedNotice.svelte";
  import StorySkeleton from "$lib/components/news/StorySkeleton.svelte";
  import { groupByDay } from "$lib/sport/format.js";

  let { board, loading, error, onRetry } = $props();

  const live = $derived(board?.live ?? []);
  const upcoming = $derived(board?.upcoming ?? []);
  const results = $derived(board?.results ?? []);
  const upcomingDays = $derived(groupByDay(upcoming));
</script>

{#if loading && !board}
  <StorySkeleton rows={4} />
{:else if error && !board}
  <FeedNotice message={error} {onRetry} />
{:else}
  <div class="space-y-6">
    {#if live.length}
      <section>
        <div class="mb-2 flex items-center gap-2">
          <Radio class="size-4 text-brand" />
          <h3 class="text-[11px] font-semibold tracking-[0.16em] text-brand uppercase">Live now</h3>
        </div>
        <div class="hairline border-t">
          {#each live as match (match.id)}
            <MatchCard {match} showDate={false} />
          {/each}
        </div>
      </section>
    {/if}

    <section>
      <h3 class="mb-2 text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
        Upcoming fixtures
      </h3>
      {#if upcomingDays.length}
        <div class="space-y-4">
          {#each upcomingDays as day (day.key)}
            <div>
              <p class="mb-1 text-xs font-medium">{day.label}</p>
              <div class="hairline border-t">
                {#each day.matches as match (match.id)}
                  <MatchCard {match} showDate={false} />
                {/each}
              </div>
            </div>
          {/each}
        </div>
      {:else}
        <p class="py-4 text-sm text-muted-foreground">
          No fixtures are scheduled in the next few days.
        </p>
      {/if}
    </section>

    {#if results.length}
      <section>
        <div class="mb-2 flex items-center gap-2">
          <Trophy class="size-4 text-muted-foreground" />
          <h3 class="text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Recent results
          </h3>
        </div>
        <div class="hairline border-t">
          {#each results.slice(0, 8) as match (match.id)}
            <MatchCard {match} />
          {/each}
        </div>
      </section>
    {/if}

    {#if board?.problems}
      <FeedNotice
        compact
        message="{board.problems} fixture request(s) did not answer — showing the rest."
        {onRetry}
      />
    {/if}
  </div>
{/if}
