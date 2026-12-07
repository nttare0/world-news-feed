<script>
  import { timeAgo } from "$lib/news/format.js";

  let { updatedAt = 0, loading = false, label = "Live" } = $props();

  let now = $state(Date.now());
  $effect(() => {
    const timer = setInterval(() => (now = Date.now()), 30_000);
    return () => clearInterval(timer);
  });

  const stamp = $derived(updatedAt ? timeAgo(updatedAt, now) : "");
</script>

<span class="inline-flex items-center gap-2 text-xs font-medium tracking-wide uppercase">
  <span class="relative flex size-2">
    <span
      class="absolute inline-flex size-full rounded-full bg-brand {loading ? 'animate-ping' : ''} opacity-70"
    ></span>
    <span class="relative inline-flex size-2 rounded-full bg-brand"></span>
  </span>
  <span>{label}</span>
  {#if stamp}
    <span class="text-muted-foreground normal-case">updated {stamp} ago</span>
  {/if}
</span>
