<script>
  import { Activity, CheckCircle2, CircleSlash, Clock, RotateCw, TriangleAlert } from "@lucide/svelte";
  import NewsHeader from "$lib/components/news/NewsHeader.svelte";
  import NewsFooter from "$lib/components/news/NewsFooter.svelte";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import Seo from "$lib/components/news/Seo.svelte";
  import { describeRoute } from "$lib/seo.js";
  import { FEEDS, SECTION_FEEDS } from "$lib/news/api.js";
  import { BRIDGES, bridgeHealth, parseFeed } from "$lib/news/rss.js";

  const meta = describeRoute("/status");

  /** @typedef {{ label: string, kind: string, ms: number, ok: boolean, detail: string, bytes: number }} Row */

  let rows = $state(/** @type {Row[]} */ ([]));
  let running = $state(true);
  let startedAt = $state(0);

  const health = $derived(bridgeHealth());

  async function timed(/** @type {string} */ label, /** @type {string} */ url, /** @type {string} */ kind) {
    const started = performance.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: kind === "json" ? "application/json" : "text/xml, */*" },
        mode: "cors",
        credentials: "omit",
      });
      const text = await response.text();
      clearTimeout(timer);
      const ms = performance.now() - started;

      let ok = response.ok;
      let detail = `${(text.length / 1024).toFixed(0)} kB`;
      if (ok && kind === "feed") {
        const items = parseFeed(text);
        ok = items.length > 0;
        detail = `${items.length} items`;
      } else if (ok && kind === "json") {
        try {
          const payload = JSON.parse(text);
          const count =
            payload?.articles?.length ??
            payload?.hits?.length ??
            payload?.results?.length ??
            payload?.videos?.length ??
            (Array.isArray(payload) ? payload.length : 0);
          detail = `${count} records`;
        } catch {
          ok = false;
          detail = "not json";
        }
      } else if (!ok) {
        detail = `HTTP ${response.status}`;
      }
      return { label, kind, ms, ok, detail, bytes: text.length };
    } catch (error) {
      return {
        label,
        kind,
        ms: performance.now() - started,
        ok: false,
        detail: error instanceof Error ? error.message : "failed",
        bytes: 0,
      };
    }
  }

  async function run() {
    running = true;
    startedAt = Date.now();
    rows = [];

    // Every desk plus the home-page sources, measured the way the app uses them.
    const checks = /** @type {Array<[string, string, string]>} */ ([]);
    const seen = new Set();
    for (const key of Object.keys(FEEDS)) {
      const feed = FEEDS[/** @type {keyof typeof FEEDS} */ (key)];
      if (seen.has(feed.url)) continue;
      seen.add(feed.url);
      checks.push([`${feed.source} · ${key}`, `${BRIDGES[0].build(feed.url)}`, "feed"]);
    }
    checks.push(["Hacker News", "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=8", "json"]);
    checks.push(["DEV.to", "https://dev.to/api/articles?per_page=8&top=2", "json"]);
    checks.push(["Spaceflight News", "https://api.spaceflightnewsapi.net/v4/articles/?limit=9", "json"]);
    checks.push(["Exchange rates", "https://open.er-api.com/v6/latest/USD", "json"]);
    checks.push(["NASA video search", "https://images-api.nasa.gov/search?media_type=video&q=earth&page_size=5", "json"]);
    checks.push([
      "Wikimedia Commons video",
      "https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=filetype%3Avideo%20news&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url%7Csize&iiurlwidth=1280",
      "json",
    ]);

    // Bounded concurrency, so the diagnostics page does not become the outage.
    const queue = [...checks];
    const workers = Array.from({ length: 5 }, async () => {
      for (;;) {
        const next = queue.shift();
        if (!next) return;
        const row = await timed(next[0], next[1], next[2]);
        rows = [...rows, row];
      }
    });
    await Promise.all(workers);
    rows = [...rows].sort((a, b) => b.ms - a.ms);
    running = false;
  }

  $effect(() => {
    run();
  });

  const failed = $derived(rows.filter((row) => !row.ok));
  const slowest = $derived(rows[0]?.ms ?? 0);
  const median = $derived.by(() => {
    if (!rows.length) return 0;
    const sorted = [...rows].map((row) => row.ms).sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)];
  });

  /** @param {number} ms */
  function tone(ms) {
    if (ms < 600) return "brand";
    if (ms < 1500) return "outline";
    return "default";
  }
</script>

<Seo path="/status" title={meta.title} description={meta.description} />

<NewsHeader />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-[80rem] px-4 sm:px-6">
  <div class="mx-auto max-w-[62rem] py-10">
    <div class="hairline flex flex-wrap items-end justify-between gap-4 border-b pb-5">
      <div>
        <p class="text-[11px] font-semibold tracking-[0.18em] text-brand uppercase">Diagnostics</p>
        <h1 class="cn-font-heading mt-1 text-4xl font-semibold tracking-tight">Where the data comes from</h1>
        <p class="mt-2 max-w-[58ch] text-sm text-muted-foreground">
          Every source this site reads, measured from this browser just now. If a section looks empty,
          this page says whether the desk is quiet or the connection to it is broken.
        </p>
      </div>
      <Button variant="outline" size="sm" onclick={run} disabled={running}>
        <RotateCw class="size-3.5 {running ? 'animate-spin' : ''}" />
        Re-measure
      </Button>
    </div>

    <div class="mt-6 grid gap-3 sm:grid-cols-4">
      {#each [
        { label: "Sources checked", value: String(rows.length), icon: Activity },
        { label: "Failing", value: String(failed.length), icon: failed.length ? TriangleAlert : CheckCircle2 },
        { label: "Median", value: `${Math.round(median)} ms`, icon: Clock },
        { label: "Slowest", value: `${Math.round(slowest)} ms`, icon: Clock },
      ] as stat (stat.label)}
        <div class="rounded-xl border p-4">
          <div class="flex items-center gap-1.5 text-[11px] tracking-wide text-muted-foreground uppercase">
            <stat.icon class="size-3.5" />
            {stat.label}
          </div>
          <p class="mt-1.5 text-2xl font-semibold tabular-nums">{stat.value}</p>
        </div>
      {/each}
    </div>

    <h2 class="cn-font-heading mt-10 text-xl font-semibold">Feed bridges</h2>
    <p class="mt-1 max-w-[58ch] text-sm text-muted-foreground">
      Publisher feeds have no CORS headers, so every one of them is read through a bridge. Three are
      configured; a bridge that fails twice is benched for a minute so it stops slowing everything else
      down.
    </p>
    <ul class="mt-3 grid gap-2 sm:grid-cols-3">
      {#each health as bridge (bridge.id)}
        <li class="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
          <span class="font-medium">{bridge.id}</span>
          {#if bridge.benched}
            <Badge variant="default" class="gap-1"><CircleSlash class="size-3" /> benched</Badge>
          {:else if bridge.ok}
            <Badge variant="brand" class="gap-1"><CheckCircle2 class="size-3" /> {bridge.ok} ok</Badge>
          {:else}
            <Badge variant="outline">idle</Badge>
          {/if}
        </li>
      {/each}
    </ul>

    <h2 class="cn-font-heading mt-10 text-xl font-semibold">Sources</h2>
    {#if running && !rows.length}
      <p class="mt-3 text-sm text-muted-foreground">Measuring…</p>
    {:else}
      <div class="mt-3 overflow-x-auto">
        <table class="w-full min-w-[36rem] border-collapse text-sm">
          <caption class="sr-only">Response time and record count by source</caption>
          <thead>
            <tr class="hairline border-b text-[11px] text-muted-foreground uppercase">
              <th scope="col" class="py-2 text-left font-medium">Source</th>
              <th scope="col" class="px-2 py-2 text-right font-medium">Time</th>
              <th scope="col" class="px-2 py-2 text-right font-medium">Result</th>
              <th scope="col" class="py-2 pl-2 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {#each rows as row (row.label)}
              <tr class="hairline border-b last:border-b-0">
                <td class="py-2 pr-2">
                  <span class="font-medium">{row.label.split(" · ")[0]}</span>
                  {#if row.label.includes(" · ")}
                    <span class="text-xs text-muted-foreground">{row.label.split(" · ")[1]}</span>
                  {/if}
                </td>
                <td class="px-2 py-2 text-right tabular-nums">{Math.round(row.ms)} ms</td>
                <td class="px-2 py-2 text-right text-xs text-muted-foreground">{row.detail}</td>
                <td class="py-2 pl-2 text-right">
                  <Badge variant={row.ok ? tone(row.ms) : "default"}>
                    {row.ok ? (row.ms < 600 ? "fast" : row.ms < 1500 ? "ok" : "slow") : "failed"}
                  </Badge>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}

    <h2 class="cn-font-heading mt-10 text-xl font-semibold">Which desks feed which section</h2>
    <ul class="mt-3 space-y-1.5 text-sm">
      {#each Object.entries(SECTION_FEEDS) as [slug, keys] (slug)}
        <li class="flex flex-wrap items-baseline gap-2">
          <span class="w-28 font-medium capitalize">{slug}</span>
          <span class="text-muted-foreground">{keys.join(", ")}</span>
        </li>
      {/each}
    </ul>

    <p class="mt-8 text-xs text-muted-foreground">
      Measurements include TLS setup on a cold connection and this reader's own network. A first visit
      is always slower than the second.
    </p>
  </div>
</main>

<NewsFooter />
