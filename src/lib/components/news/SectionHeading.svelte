<script>
  let {
    title,
    href = "",
    linkLabel = "All stories",
    /** @type {string} */ eyebrow = "",
    /** @type {import("svelte").Snippet} */ children = undefined,
  } = $props();
</script>

<div class="hairline flex items-baseline justify-between gap-4 border-b pb-2">
  <div class="flex items-baseline gap-3">
    <h2 class="cn-font-heading text-xl font-semibold tracking-tight">{title}</h2>
    {#if eyebrow}
      <span class="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">{eyebrow}</span>
    {/if}
  </div>
  {#if href}
    <a
      {href}
      class="shrink-0 text-xs font-medium text-muted-foreground transition-colors hover:text-brand"
    >
      {linkLabel} <span aria-hidden="true">→</span>
    </a>
  {:else if children}
    {@render children()}
  {/if}
</div>
