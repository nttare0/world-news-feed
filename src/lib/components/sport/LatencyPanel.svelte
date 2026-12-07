<script>
  import { Activity, Gauge, RefreshCw } from "@lucide/svelte";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import FeedNotice from "$lib/components/news/FeedNotice.svelte";
  import { formatBytes, formatMs } from "$lib/sport/format.js";

  let { latency, loading, error, onRetry, samples = 3 } = $props();

  const rows = $derived(latency?.rows ?? []);
  const overall = $derived(latency?.overall ?? null);

  /** @param {string} tone */
  function badgeVariant(tone) {
    if (tone === "good") return "brand";
    if (tone === "bad") return "default";
    return "outline";
  }
</script>

<section class="hairline mt-10 rounded-lg border p-4 sm:p-5" aria-labelledby="latency-heading">
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div class="min-w-0">
      <h2 id="latency-heading" class="flex items-center gap-2 text-sm font-semibold">
        <Activity class="size-4 text-brand" />
        API latency
      </h2>
      <p class="mt-1 max-w-[60ch] text-xs text-muted-foreground">
        Round trip measured from this browser to each provider: request start to the moment the
        response body has been read. {samples} samples per endpoint, taken just now.
      </p>
    </div>
    <div class="flex items-center gap-2">
      {#if overall}
        <Badge variant={badgeVariant(latency.grade.tone)} class="gap-1">
          <Gauge class="size-3" />
          {latency.grade.label} · {formatMs(overall.median)} median
        </Badge>
      {/if}
      <Button variant="outline" size="sm" onclick={() => onRetry?.()} disabled={loading}>
        <RefreshCw class="size-3 {loading ? 'animate-spin' : ''}" />
        Re-measure
      </Button>
    </div>
  </div>

  {#if error && !latency}
    <div class="mt-4"><FeedNotice message={error} {onRetry} /></div>
  {:else}
    <div class="mt-4 overflow-x-auto">
      <table class="w-full min-w-[34rem] border-collapse text-sm">
        <caption class="sr-only">Response time by endpoint</caption>
        <thead>
          <tr class="hairline border-b text-[11px] text-muted-foreground uppercase">
            <th scope="col" class="py-2 text-left font-medium">Endpoint</th>
            <th scope="col" class="px-2 py-2 text-right font-medium tabular-nums">Median</th>
            <th scope="col" class="px-2 py-2 text-right font-medium tabular-nums">p95</th>
            <th scope="col" class="px-2 py-2 text-right font-medium tabular-nums">Min</th>
            <th scope="col" class="px-2 py-2 text-right font-medium tabular-nums">Max</th>
            <th scope="col" class="px-2 py-2 text-right font-medium tabular-nums">Payload</th>
            <th scope="col" class="py-2 pl-2 text-right font-medium">Rating</th>
          </tr>
        </thead>
        <tbody>
          {#each rows as row (row.label)}
            <tr class="hairline border-b last:border-b-0">
              <td class="py-2 font-medium">{row.label}</td>
              {#if row.stats}
                <td class="px-2 py-2 text-right font-semibold tabular-nums">{formatMs(row.stats.median)}</td>
                <td class="px-2 py-2 text-right text-muted-foreground tabular-nums">{formatMs(row.stats.p95)}</td>
                <td class="px-2 py-2 text-right text-muted-foreground tabular-nums">{formatMs(row.stats.min)}</td>
                <td class="px-2 py-2 text-right text-muted-foreground tabular-nums">{formatMs(row.stats.max)}</td>
                <td class="px-2 py-2 text-right text-muted-foreground tabular-nums">{formatBytes(row.bytes)}</td>
                <td class="py-2 pl-2 text-right">
                  <Badge variant={badgeVariant(row.grade.tone)}>{row.grade.label}</Badge>
                </td>
              {:else}
                <td colspan="6" class="px-2 py-2 text-xs text-muted-foreground">
                  Did not answer — {row.errors} of {samples} samples failed{row.lastError
                    ? ` (${row.lastError})`
                    : ""}
                </td>
              {/if}
            </tr>
          {/each}
          {#if loading && !rows.length}
            <tr>
              <td colspan="7" class="py-6 text-center text-xs text-muted-foreground">Measuring…</td>
            </tr>
          {/if}
        </tbody>
      </table>
    </div>

    <p class="mt-3 text-[11px] text-muted-foreground">
      Ratings: under 250 ms excellent, under 600 ms good, under 1.2 s acceptable, above that slow.
      Timings include TLS setup on a cold connection and the reader's own network, so they will be
      higher than a server-side benchmark — they describe what this page actually waits for.
    </p>
  {/if}
</section>
