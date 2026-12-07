<script>
  let { variant = "standard", rows = 1 } = $props();
</script>

{#if variant === "lead"}
  <div class="space-y-4" aria-hidden="true">
    <div class="cn-skeleton aspect-[16/10] w-full rounded-sm"></div>
    <div class="cn-skeleton h-3 w-28"></div>
    <div class="cn-skeleton h-9 w-11/12"></div>
    <div class="cn-skeleton h-9 w-3/4"></div>
    <div class="cn-skeleton h-4 w-full"></div>
    <div class="cn-skeleton h-4 w-2/3"></div>
  </div>
{:else}
  <div class="grid gap-6" aria-hidden="true">
    {#each Array.from({ length: rows }) as _, index (index)}
      <div class="space-y-2">
        <div class="cn-skeleton h-3 w-20"></div>
        <div class="cn-skeleton h-5 w-11/12"></div>
        <div class="cn-skeleton h-5 w-2/3"></div>
        <div class="cn-skeleton h-3 w-32"></div>
      </div>
    {/each}
  </div>
{/if}
