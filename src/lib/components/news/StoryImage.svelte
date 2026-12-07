<script>
  import { hashCode } from "$lib/news/format.js";

  let {
    src = "",
    alt = "",
    /** @type {"wide" | "square" | "tall"} */ ratio = "wide",
    class: className = "",
    priority = false,
  } = $props();

  let failed = $state(false);
  let loaded = $state(false);

  $effect(() => {
    // A new source (e.g. a photo resolved by the media API) resets state.
    src;
    failed = false;
    loaded = false;
  });

  const aspect = {
    wide: "aspect-[16/10]",
    square: "aspect-square",
    tall: "aspect-[3/4]",
  };

  // Deterministic placeholder gradient for stories the photo API can't match.
  const hue = $derived(hashCode(alt || "news") % 360);
</script>

<div class="relative overflow-hidden bg-muted {aspect[ratio]} {className}">
  {#if src && !failed}
    <img
      {src}
      {alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchpriority={priority ? "high" : "auto"}
      class="size-full object-cover transition-[opacity,transform] duration-500 ease-out {loaded
        ? 'opacity-100'
        : 'opacity-0'} group-hover:scale-[1.02]"
      onload={() => (loaded = true)}
      onerror={() => (failed = true)}
    />
    {#if !loaded}
      <div class="absolute inset-0 bg-muted" aria-hidden="true"></div>
    {/if}
  {:else}
    <div
      class="flex size-full items-end p-3"
      style="background-image: linear-gradient(135deg, oklch(0.94 0.035 {hue}), oklch(0.86 0.05 {hue}))"
      aria-hidden="true"
    >
      <span class="font-mono text-[10px] tracking-[0.18em] text-foreground/35 uppercase">Ubuntu News</span>
    </div>
  {/if}
</div>
