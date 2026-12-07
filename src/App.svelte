<script>
  import { router } from "$lib/router.svelte.js";
  import Home from "./routes/Home.svelte";
  import Section from "./routes/Section.svelte";
  import Article from "./routes/Article.svelte";
  import Latest from "./routes/Latest.svelte";
  import Search from "./routes/Search.svelte";
  import About from "./routes/About.svelte";
  import Video from "./routes/Video.svelte";
  import Sport from "./routes/Sport.svelte";
  import Match from "./routes/Match.svelte";
  import Status from "./routes/Status.svelte";
  import NotFound from "./routes/NotFound.svelte";
  import UpdateBanner from "$lib/components/news/UpdateBanner.svelte";

  const route = $derived(router.route);
  const page = $derived(resolve(route));

  /** @param {import("$lib/router.svelte.js").Route} current */
  function resolve(current) {
    const [first, second] = current.segments;
    if (!first) return { name: "home", key: "home" };
    if (first === "section" && second) return { name: "section", key: `section:${second}`, slug: second };
    if (first === "article" && second) return { name: "article", key: `article:${second}`, id: second };
    if (first === "latest") return { name: "latest", key: "latest" };
    if (first === "video") return { name: "video", key: "video" };
    if (first === "sport" && second === "match" && current.segments[2])
      return {
        name: "match",
        key: `match:${current.params.get("competition") ?? "premier-league"}:${current.segments[2]}`,
        competition: current.params.get("competition") ?? "premier-league",
        eventId: current.segments[2],
      };
    if (first === "sport") return { name: "sport", key: `sport:${second ?? ""}`, slug: second ?? "" };
    if (first === "search") return { name: "search", key: `search:${current.params.get("q") ?? ""}`, query: current.params.get("q") ?? "" };
    if (first === "about") return { name: "about", key: "about" };
    if (first === "status") return { name: "status", key: "status" };
    return { name: "notfound", key: "notfound" };
  }
</script>

{#key page.key}
  {#if page.name === "home"}
    <Home />
  {:else if page.name === "section"}
    <Section slug={page.slug} />
  {:else if page.name === "article"}
    <Article id={page.id} />
  {:else if page.name === "latest"}
    <Latest />
  {:else if page.name === "search"}
    <Search query={page.query} />
  {:else if page.name === "video"}
    <Video />
  {:else if page.name === "sport"}
    <Sport slug={page.slug} />
  {:else if page.name === "match"}
    <Match competition={page.competition} eventId={page.eventId} />
  {:else if page.name === "about"}
    <About />
  {:else if page.name === "status"}
    <Status />
  {:else}
    <NotFound />
  {/if}
{/key}

<UpdateBanner />
