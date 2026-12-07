<script>
  import { MapPin, Radio, Trophy } from "@lucide/svelte";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { formatTime, formatDay } from "$lib/sport/format.js";

  let {
    match,
    /** "compact" hides the venue line; "full" shows everything published. */
    variant = "standard",
    showDate = true,
  } = $props();

  const started = $derived(match.state !== "pre");
  const decided = $derived(Boolean(match.home.score) || Boolean(match.away.score));
  const homeWon = $derived(match.home.winner || (decided && Number(match.home.score) > Number(match.away.score)));
  const awayWon = $derived(match.away.winner || (decided && Number(match.away.score) > Number(match.away.score)));
</script>

<a
  href="#/sport/match/{match.id}?competition={match.leagueSlug || 'premier-league'}"
  class="hairline group grid grid-cols-[1fr_auto] items-center gap-3 border-b py-3 transition-colors last:border-b-0 hover:bg-muted/40"
  aria-label="{match.home.name} against {match.away.name} — open match centre"
>
  <div class="min-w-0">
    {#if showDate}
      <p class="mb-1 text-[11px] tracking-wide text-muted-foreground uppercase">
        {formatDay(match.startsAt)}{#if match.state === "pre"} · {formatTime(match.startsAt)}{/if}
      </p>
    {/if}

    <div class="flex flex-col gap-1">
      {#each [{ team: match.home, won: homeWon }, { team: match.away, won: awayWon }] as side (side.team.id + side.team.name)}
        <div class="flex min-w-0 items-center gap-2">
          {#if side.team.logo}
            <img
              src={side.team.logo}
              alt=""
              class="size-4 shrink-0 object-contain"
              loading="lazy"
              decoding="async"
            />
          {/if}
          <span class="truncate text-sm {side.won ? 'font-semibold' : 'font-medium'} group-hover:underline">
            {side.team.name}
          </span>
        </div>
      {/each}
    </div>

    {#if variant !== "compact" && (match.venue || match.city)}
      <p class="mt-1 flex items-center gap-1 truncate text-[11px] text-muted-foreground">
        <MapPin class="size-3 shrink-0" />
        {[match.venue, match.city].filter(Boolean).join(", ")}
      </p>
    {/if}
  </div>

  <div class="flex shrink-0 flex-col items-end gap-1">
    {#if match.live}
      <Badge variant="brand" class="gap-1">
        <Radio class="size-3" />
        {match.status}
      </Badge>
    {:else if match.completed}
      <Badge variant="outline">Full time</Badge>
    {:else if /postpon|cancel|abandon/i.test(match.statusName)}
      <Badge variant="secondary">{match.status}</Badge>
    {:else}
      <Badge variant="secondary">{formatTime(match.startsAt)}</Badge>
    {/if}

    {#if decided || started}
      <p class="flex items-center gap-1.5 tabular-nums">
        <span class="text-lg font-semibold {homeWon ? '' : 'text-muted-foreground'}">{match.home.score || 0}</span>
        <span class="text-xs text-muted-foreground">–</span>
        <span class="text-lg font-semibold {awayWon ? '' : 'text-muted-foreground'}">{match.away.score || 0}</span>
      </p>
    {/if}

    {#if match.home.form && variant === "full"}
      <p class="text-[10px] tracking-wider text-muted-foreground uppercase">Form {match.home.form}</p>
    {/if}
  </div>
</a>
