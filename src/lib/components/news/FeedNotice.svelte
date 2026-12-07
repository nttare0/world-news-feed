<script>
  import { AlertCircle, RotateCw } from "@lucide/svelte";
  import { Button } from "$lib/components/ui/button/index.js";

  let {
    message = "This feed is temporarily unavailable.",
    /** @type {(() => void) | null} */ onRetry = null,
    compact = false,
  } = $props();
</script>

<div
  class="hairline flex items-center gap-3 rounded-md border bg-muted/40 text-sm {compact
    ? 'px-3 py-2'
    : 'px-4 py-3'}"
  role="status"
>
  <AlertCircle class="size-4 shrink-0 text-muted-foreground" />
  <p class="min-w-0 flex-1 text-muted-foreground">{message}</p>
  {#if onRetry}
    <Button variant="outline" size="sm" onclick={() => onRetry?.()}>
      <RotateCw class="size-3" />
      Retry
    </Button>
  {/if}
</div>
