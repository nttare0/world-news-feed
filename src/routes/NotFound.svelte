<script>
  import NewsHeader from "$lib/components/news/NewsHeader.svelte";
  import NewsFooter from "$lib/components/news/NewsFooter.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import Seo from "$lib/components/news/Seo.svelte";
  import { describeRoute } from "$lib/seo.js";
</script>

<Seo
  path="/404"
  title="Page not found — Ubuntu News"
  description="That page has been spiked. The front page and the latest headlines are both current."
/>

<NewsHeader />

<main id="main" tabindex="-1" class="mx-auto w-full max-w-[80rem] px-4 sm:px-6">
  <div class="mx-auto max-w-[42rem] py-20 text-center">
    <p class="font-mono text-sm tracking-[0.2em] text-brand">404</p>
    <h1 class="cn-font-heading mt-2 text-4xl font-semibold tracking-tight">That page has been spiked.</h1>
    <p class="mx-auto mt-3 max-w-[48ch] text-sm text-muted-foreground">
      The link may be out of date. The front page and the latest headlines are both current.
    </p>
    <div class="mt-6 flex justify-center gap-2">
      <Button href="#/">Front page</Button>
      <Button variant="outline" href="#/latest">Latest headlines</Button>
    </div>
  </div>
</main>

<NewsFooter />
