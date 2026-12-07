<script>
  import { RefreshCw } from "@lucide/svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { applyUpdate, pendingUpdate } from "$lib/pwa.svelte.js";
</script>

{#if pendingUpdate.value}
  <div
    class="fixed inset-x-3 bottom-3 z-50 mx-auto flex w-fit max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-full border bg-background/95 py-1.5 pr-1.5 pl-4 text-sm shadow-lg backdrop-blur"
    role="status"
  >
    <span class="text-muted-foreground">A newer edition is ready.</span>
    <Button size="sm" class="rounded-full" onclick={applyUpdate}>
      <RefreshCw class="size-3.5" />
      Reload
    </Button>
  </div>
{/if}
