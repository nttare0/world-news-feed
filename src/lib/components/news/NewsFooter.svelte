<script>
  import { Download } from "@lucide/svelte";
  import { SECTIONS } from "$lib/news/sections.js";
  import { install } from "$lib/pwa.svelte.js";

  const year = new Date().getFullYear();
</script>

<footer class="mt-16 border-t bg-muted/40">
  <div class="mx-auto w-full max-w-[80rem] px-4 py-12 sm:px-6">
    <div class="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr]">
      <div>
        <a href="#/" class="flex items-baseline gap-1.5">
          <span class="cn-font-heading text-xl font-bold">Ubuntu</span>
          <span class="text-xl font-light tracking-[0.18em] text-brand uppercase">News</span>
        </a>
        <p class="mt-3 max-w-[38ch] text-sm leading-relaxed text-muted-foreground">
          An independent reading room for the world's news. Headlines and photographs are gathered
          live from open data sources, and every story links to where it was published.
        </p>
      </div>

      <div>
        <h3 class="text-[11px] font-semibold tracking-[0.16em] uppercase">Sections</h3>
        <ul class="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          {#each SECTIONS as section (section.slug)}
            <li>
              <a href="#/section/{section.slug}" class="text-muted-foreground transition-colors hover:text-brand">
                {section.label}
              </a>
            </li>
          {/each}
        </ul>
      </div>

      <div>
        <h3 class="text-[11px] font-semibold tracking-[0.16em] uppercase">The paper</h3>
        <ul class="mt-3 space-y-1.5 text-sm">
          <li><a href="#/latest" class="text-muted-foreground transition-colors hover:text-brand">Latest</a></li>
          <li><a href="#/video" class="text-muted-foreground transition-colors hover:text-brand">Video desk</a></li>
          <li><a href="#/search" class="text-muted-foreground transition-colors hover:text-brand">Search the wire</a></li>
          <li><a href="#/about" class="text-muted-foreground transition-colors hover:text-brand">How it works</a></li>
          <li><a href="#/status" class="text-muted-foreground transition-colors hover:text-brand">Source status</a></li>
        </ul>
      </div>
    </div>

    <!-- A quiet pointer from every page; the About page carries the full card. -->
    {#if install.state === "ready"}
      <div class="mt-8 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
        <Download class="size-3.5 text-brand" />
        <span>Use Ubuntu News like an app — it opens offline.</span>
        <a href="#/about" class="font-medium text-foreground underline-offset-2 hover:text-brand hover:underline">
          How to install
        </a>
      </div>
    {/if}

    <div class="hairline mt-10 flex flex-col gap-2 border-t pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <p>© {year} Ubuntu News. Headlines and photographs belong to their original creators.</p>
      <p>Live news index, open photography, no accounts.</p>
    </div>
  </div>
</footer>
