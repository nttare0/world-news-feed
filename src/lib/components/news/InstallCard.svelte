<script>
  import { Check, Download, Share, Smartphone, X } from "@lucide/svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import {
    dismissInstall,
    install,
    isIos,
    promptInstall,
    wasDismissed,
  } from "$lib/pwa.svelte.js";

  let { compact = false } = $props();

  // iOS never fires `beforeinstallprompt`, so it gets written instructions
  // instead of a button that would do nothing.
  let ios = $state(isIos());
  let hidden = $state(wasDismissed());

  const state = $derived(install.state);

  async function installNow() {
    await promptInstall();
  }
</script>

{#if !hidden && state !== "installed" && state !== "unsupported"}
  <section
    class="relative rounded-xl border bg-background p-5"
    aria-labelledby={compact ? undefined : "install-heading"}
    aria-label={compact ? "Install this app" : undefined}
  >
    <button
      type="button"
      class="absolute top-3 right-3 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      onclick={() => {
        hidden = true;
        dismissInstall();
      }}
      aria-label="Dismiss install suggestion"
    >
      <X class="size-4" />
    </button>

    <div class="flex items-start gap-3">
      <span class="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
        {#if ios}
          <Smartphone class="size-4" />
        {:else}
          <Download class="size-4" />
        {/if}
      </span>

      <div class="min-w-0">
        {#if compact}
          <h2 class="cn-font-heading text-base font-semibold">Keep it on your home screen</h2>
        {:else}
          <h2 id="install-heading" class="cn-font-heading text-lg font-semibold">
            Install Ubuntu News
          </h2>
        {/if}

        <p class="mt-1 max-w-[56ch] text-sm leading-relaxed text-muted-foreground">
          Works like an app: its own window, no address bar, and it opens with no connection. Headlines
          and scores are still fetched live, so they need a network to stay current — the shell and
          your fonts are stored offline.
        </p>

        {#if ios}
          <ol class="mt-3 space-y-1.5 text-sm text-muted-foreground">
            <li class="flex items-start gap-2">
              <span class="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-foreground">1</span>
              Tap <Share class="size-3.5" aria-hidden="true" />
              <span class="sr-only">Share</span>
              in Safari's toolbar.
            </li>
            <li class="flex items-start gap-2">
              <span class="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-foreground">2</span>
              Scroll down and choose <span class="font-medium text-foreground">Add to Home Screen</span>.
            </li>
            <li class="flex items-start gap-2">
              <span class="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-foreground">3</span>
              Open it from the home screen — it runs in its own window.
            </li>
          </ol>
        {:else if state === "ready"}
          <div class="mt-3 flex flex-wrap items-center gap-2">
            <Button size="sm" onclick={installNow}>
              <Download class="size-3.5" />
              Install
            </Button>
            <span class="text-xs text-muted-foreground">About 700 KB, downloaded once.</span>
          </div>
        {:else}
          <p class="mt-3 text-sm text-muted-foreground">
            Your browser can add this to your home screen or app list from its menu — look for
            <span class="font-medium text-foreground">Install</span> or
            <span class="font-medium text-foreground">Add to Home Screen</span>.
          </p>
        {/if}

        <ul class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <li class="flex items-center gap-1"><Check class="size-3 text-brand" /> Opens offline</li>
          <li class="flex items-center gap-1"><Check class="size-3 text-brand" /> No permissions</li>
          <li class="flex items-center gap-1"><Check class="size-3 text-brand" /> Uninstalls like any app</li>
        </ul>
      </div>
    </div>
  </section>
{/if}
