<script>
  import { Menu, Moon, Search, Sun } from "@lucide/svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
  } from "$lib/components/ui/sheet/index.js";
  import { theme, toggleTheme } from "$lib/theme.svelte.js";
  import { navigate, router, ROUTES } from "$lib/router.svelte.js";
  import { SECTIONS } from "$lib/news/sections.js";
  import { formatDate } from "$lib/news/format.js";

  let { open = $bindable(false) } = $props();

  let query = $state("");
  let searchOpen = $state(false);

  const today = formatDate(Date.now(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const currentSection = $derived(router.route.path.startsWith("/section/") ? router.route.segments[1] : "");

  function submit(/** @type {SubmitEvent} */ event) {
    event.preventDefault();
    const value = query.trim();
    if (!value) return;
    searchOpen = false;
    open = false;
    navigate(`${ROUTES.search}?q=${encodeURIComponent(value)}`);
  }

  function go(/** @type {string} */ path) {
    open = false;
    navigate(path);
  }
</script>

<a
  href="#main"
  class="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-foreground focus:px-3 focus:py-1.5 focus:text-sm focus:text-background"
>
  Skip to main content
</a>

<header class="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
  <div class="mx-auto w-full max-w-[80rem] px-4 sm:px-6">
    <!-- Utility row -->
    <div class="hairline hidden items-center justify-between border-b py-1.5 text-[11px] md:flex">
      <p class="tracking-wide text-muted-foreground uppercase">{today}</p>
      <div class="flex items-center gap-4 text-muted-foreground">
        <span class="inline-flex items-center gap-1.5">
          <span class="size-1.5 rounded-full bg-brand"></span>
          Live world coverage
        </span>
        <a href="#/latest" class="transition-colors hover:text-foreground">Latest</a>
      </div>
    </div>

    <!-- Masthead -->
    <div class="flex items-center justify-between gap-4 py-3">
      <div class="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon-sm"
          class="md:hidden"
          aria-label="Open menu"
          onclick={() => (open = true)}
        >
          <Menu />
        </Button>
        <a href="#/" class="flex items-baseline gap-2" aria-label="Ubuntu News home">
          <span class="cn-font-heading text-[1.65rem] leading-none font-bold tracking-[-0.02em]">Ubuntu</span>
          <span class="text-[1.65rem] leading-none font-light tracking-[0.18em] text-brand uppercase">News</span>
        </a>
      </div>

      <nav class="hidden items-center gap-5 lg:flex" aria-label="Sections">
        <a
          href="#/sport"
          class="transition-colors hover:text-foreground"
        >
          Scores
        </a>
        <a
          href="#/video"
          class="py-1 text-[0.82rem] font-medium transition-colors hover:text-brand {router.route.path ===
          'video'
            ? 'text-brand'
            : 'text-foreground/80'}"
        >
          Video
        </a>
        {#each SECTIONS.slice(0, 6) as section (section.slug)}
          <a
            href="#/section/{section.slug}"
            aria-current={currentSection === section.slug ? "page" : undefined}
            class="relative py-1 text-[0.82rem] font-medium transition-colors hover:text-brand {currentSection ===
            section.slug
              ? 'text-brand'
              : 'text-foreground/80'}"
          >
            {section.label}
            {#if currentSection === section.slug}
              <span class="absolute inset-x-0 -bottom-0.5 h-px bg-brand"></span>
            {/if}
          </a>
        {/each}
      </nav>

      <div class="flex items-center gap-1">
        <form class="hidden items-center sm:flex" onsubmit={submit} role="search">
          <label class="sr-only" for="header-search">Search news</label>
          <div class="relative">
            <Search class="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="header-search"
              bind:value={query}
              placeholder="Search the wire"
              class="h-8 w-44 rounded-full pl-8 text-[0.8rem] lg:w-56"
            />
          </div>
        </form>
        <Button
          variant="ghost"
          size="icon-sm"
          class="sm:hidden"
          aria-label="Search"
          onclick={() => (searchOpen = !searchOpen)}
        >
          <Search />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={theme.value === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          onclick={toggleTheme}
        >
          {#if theme.value === "dark"}
            <Sun />
          {:else}
            <Moon />
          {/if}
        </Button>
      </div>
    </div>

    {#if searchOpen}
      <form class="pb-3 sm:hidden" onsubmit={submit} role="search">
        <div class="relative">
          <Search class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input bind:value={query} placeholder="Search the wire" class="pl-9" autofocus />
          <button type="button" class="sr-only" onclick={() => (searchOpen = false)}>Close search</button>
        </div>
      </form>
    {/if}
  </div>

  <Sheet bind:open>
    <SheetContent side="right" class="w-[88vw] max-w-sm gap-0 p-0">
      <SheetHeader class="border-b">
        <SheetTitle>Ubuntu News</SheetTitle>
        <SheetDescription>Sections and live coverage</SheetDescription>
      </SheetHeader>
      <nav class="flex flex-col overflow-y-auto p-2" aria-label="Mobile sections">
        <button
          type="button"
          class="rounded-md px-3 py-2.5 text-left text-[0.95rem] font-medium hover:bg-muted"
          onclick={() => go("/")}
        >
          Front page
        </button>
        {#each SECTIONS as section (section.slug)}
          <button
            type="button"
            class="flex items-baseline justify-between gap-3 rounded-md px-3 py-2.5 text-left hover:bg-muted"
            onclick={() => go(ROUTES.section(section.slug))}
          >
            <span class="text-[0.95rem]">{section.label}</span>
            <span class="truncate text-[11px] text-muted-foreground">{section.blurb}</span>
          </button>
        {/each}
        <div class="hairline my-2 border-t"></div>
        <button
          type="button"
          class="rounded-md px-3 py-2.5 text-left text-[0.95rem] font-medium hover:bg-muted"
          onclick={() => go(ROUTES.latest)}
        >
          Latest headlines
        </button>
        <button
          type="button"
          class="rounded-md px-3 py-2.5 text-left text-[0.95rem] font-medium hover:bg-muted"
          onclick={() => go("/video")}
        >
          Video desk
        </button>
        <button
          type="button"
          class="rounded-md px-3 py-2.5 text-left text-[0.95rem] hover:bg-muted"
          onclick={() => go(ROUTES.search)}
        >
          Search the wire
        </button>
        <button
          type="button"
          class="rounded-md px-3 py-2.5 text-left text-[0.95rem] hover:bg-muted"
          onclick={() => go("/about")}
        >
          How it works
        </button>
      </nav>
    </SheetContent>
  </Sheet>
</header>
