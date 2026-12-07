<script>
  import { SITE, clampText } from "$lib/seo.js";

  let {
    /** @type {string} */ title = SITE.title,
    /** @type {string} */ description = SITE.description,
    /** @type {string} */ image = SITE.image,
    /** @type {string} */ path = "/",
    /** @type {string} */ type = "website",
  } = $props();

  const canonical = $derived(path === "/" ? SITE.url : `${SITE.url}#${path}`);
  // Article pages may pass `undefined` when a story has no shareable photo.
  const shareImage = $derived(image || SITE.image);
  const safeTitle = $derived(clampText(title, 90));
  const safeDescription = $derived(clampText(description, 200));
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={clampText(description, 160)} />
  <link rel="canonical" href={canonical} />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />

  <meta property="og:site_name" content={SITE.name} />
  <meta property="og:type" content={type} />
  <meta property="og:title" content={safeTitle} />
  <meta property="og:description" content={safeDescription} />
  <meta property="og:url" content={canonical} />
  <meta property="og:image" content={shareImage} />
  <meta property="og:image:width" content={String(SITE.imageWidth)} />
  <meta property="og:image:height" content={String(SITE.imageHeight)} />
  <meta property="og:image:alt" content="Ubuntu News — live world news, photography and video" />
  <meta property="og:locale" content="en_GB" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={safeTitle} />
  <meta name="twitter:description" content={safeDescription} />
  <meta name="twitter:image" content={shareImage} />
</svelte:head>
