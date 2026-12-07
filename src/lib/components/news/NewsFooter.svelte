<script>
  import { SECTIONS } from "$lib/news/sections.js";

  const sources = [
    { label: "The Guardian Open Platform", href: "https://open-platform.theguardian.com/" },
    { label: "GDELT Project", href: "https://www.gdeltproject.org/" },
    { label: "Spaceflight News API", href: "https://spaceflightnewsapi.net/" },
    { label: "Hacker News (Algolia)", href: "https://hn.algolia.com/api" },
    { label: "open.er-api.com", href: "https://www.exchangerate-api.com/" },
  ];

  const year = new Date().getFullYear();
</script>

<footer class="mt-16 border-t bg-muted/40">
  <div class="mx-auto w-full max-w-[80rem] px-4 py-12 sm:px-6">
    <div class="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
      <div>
        <a href="#/" class="flex items-baseline gap-1.5">
          <span class="cn-font-heading text-xl font-bold">Ubuntu</span>
          <span class="text-xl font-light tracking-[0.18em] text-brand uppercase">News</span>
        </a>
        <p class="mt-3 max-w-[34ch] text-sm leading-relaxed text-muted-foreground">
          An independent reading room for the world's news. Headlines are aggregated live from
          trusted publishers; every story links to its original source.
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
          <li><a href="#/search" class="text-muted-foreground transition-colors hover:text-brand">Search the wire</a></li>
          <li><a href="#/about" class="text-muted-foreground transition-colors hover:text-brand">How it works</a></li>
          <li>
            <a href="#/about#sources" class="text-muted-foreground transition-colors hover:text-brand">Sources &amp; credits</a>
          </li>
        </ul>
      </div>

      <div>
        <h3 class="text-[11px] font-semibold tracking-[0.16em] uppercase">Live data</h3>
        <ul class="mt-3 space-y-1.5 text-sm">
          {#each sources as source (source.label)}
            <li>
              <a
                href={source.href}
                target="_blank"
                rel="noopener noreferrer"
                class="text-muted-foreground transition-colors hover:text-brand"
              >
                {source.label}
              </a>
            </li>
          {/each}
        </ul>
      </div>
    </div>

    <div class="hairline mt-10 flex flex-col gap-2 border-t pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <p>© {year} Ubuntu News. Headlines belong to their respective publishers.</p>
      <p>Built with Svelte 5 · shadcn-svelte components · live public APIs</p>
    </div>
  </div>
</footer>
