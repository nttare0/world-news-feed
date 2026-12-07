<script>
  import { Play } from "@lucide/svelte";
  import { playableSource } from "$lib/stores/feeds.svelte.js";

  let { video } = $props();

  let playing = $state(false);
  let resolving = $state(false);
  let src = $state("");
  let failed = $state(false);
  /** @type {HTMLVideoElement | null} */ let el = $state(null);

  const duration = $derived(formatDuration(video.duration));

  /** @param {number} seconds */
  function formatDuration(seconds = 0) {
    if (!seconds) return "";
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  async function play() {
    if (playing) return;
    resolving = true;
    const source = await playableSource(video);
    resolving = false;
    if (!source) {
      failed = true;
      return;
    }
    src = source;
    playing = true;
    requestAnimationFrame(() => el?.play().catch(() => {}));
  }
</script>

<article class="group flex flex-col">
  <div class="relative overflow-hidden rounded-sm bg-black">
    {#if playing && src}
      <!-- svelte-ignore a11y_media_has_caption -->
      <video
        bind:this={el}
        {src}
        poster={video.thumb}
        controls
        playsinline
        preload="metadata"
        class="aspect-video w-full bg-black"
        onerror={() => {
          playing = false;
          failed = true;
        }}
      ></video>
    {:else}
      <button
        type="button"
        class="relative block w-full text-left"
        onclick={play}
        aria-label="Play video: {video.title}"
      >
        <img
          src={video.thumb}
          alt=""
          loading="lazy"
          decoding="async"
          class="aspect-video w-full object-cover opacity-95 transition duration-500 group-hover:scale-[1.02] group-hover:opacity-100"
        />
        <span class="absolute inset-0 bg-gradient-to-t from-black/55 via-black/5 to-transparent"></span>
        <span
          class="absolute top-1/2 left-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 text-foreground shadow-md transition-transform group-hover:scale-105"
        >
          {#if resolving}
            <span class="size-4 animate-spin rounded-full border-2 border-foreground/30 border-t-foreground"></span>
          {:else}
            <Play class="ml-0.5 size-5 fill-current" />
          {/if}
        </span>
        {#if duration}
          <span class="absolute right-2 bottom-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-white">
            {duration}
          </span>
        {/if}
      </button>
    {/if}
  </div>

  <div class="mt-3">
    <p class="text-[11px] font-semibold tracking-[0.14em] text-brand uppercase">
      {video.provider} video
    </p>
    <h3 class="cn-font-heading mt-1 line-clamp-2 text-[1.02rem] leading-snug font-semibold">
      {video.title}
    </h3>
    {#if video.description}
      <p class="mt-1 line-clamp-2 text-sm text-muted-foreground">{video.description}</p>
    {/if}
    <p class="mt-1 text-xs text-muted-foreground">
      {video.credit} · {video.license}
      {#if failed}
        <span class="text-destructive"> · playback unavailable</span>
      {/if}
    </p>
  </div>
</article>
