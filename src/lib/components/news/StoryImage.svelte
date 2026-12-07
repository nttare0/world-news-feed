<script>
  import { hashCode } from "$lib/news/format.js";

  let {
    src = "",
    alt = "",
    source = "",
    /** @type {"wide" | "square" | "tall"} */ ratio = "wide",
    class: className = "",
    priority = false,
  } = $props();

  let failed = $state(false);
  let loaded = $state(false);

  const aspect = {
    wide: "aspect-[16/10]",
    square: "aspect-square",
    tall: "aspect-[3/4]",
  };

  // Deterministic editorial placeholder when a publisher ships no image.
  const seed = $derived(hashCode(source || alt || "news"));
  const hue = $derived(seed % 360);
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
  {:else}
    <div
      class="flex size-full items-center justify-center bg-[oklch(0.93_0.02_var(--hue))]"
      style="--hue: {hue}"
      aria-hidden="true"
    >
      <span class="px-4 text-center font-serif text-sm tracking-wide text-foreground/45">
        {source || "Ubuntu News"}
      </span>
    </div>
  {/if}
</div>
