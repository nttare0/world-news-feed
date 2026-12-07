<script>
  import { formatDate } from "$lib/news/format.js";

  let { markets = null } = $props();

  const rates = $derived(markets?.rates ?? []);
</script>

<div class="hairline flex flex-wrap items-center gap-x-6 gap-y-1 border-y py-1.5 text-xs">
  <span class="font-medium tracking-wide uppercase">Reference rates</span>
  <span class="text-muted-foreground">1 USD =</span>
  {#if rates.length}
    {#each rates as rate (rate.code)}
      <span class="tabular-nums">
        <span class="text-muted-foreground">{rate.code}</span>
        <span class="ml-1 font-medium">{rate.rate.toFixed(rate.rate > 20 ? 2 : 3)}</span>
      </span>
    {/each}
    {#if markets?.updatedAt}
      <span class="ml-auto text-muted-foreground">
        {formatDate(markets.updatedAt, { day: "numeric", month: "short" })} · daily reference
      </span>
    {/if}
  {:else}
    <span class="text-muted-foreground">Rates unavailable — retrying shortly</span>
  {/if}
</div>
