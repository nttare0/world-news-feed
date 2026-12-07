<script>
  import FeedNotice from "$lib/components/news/FeedNotice.svelte";
  import StorySkeleton from "$lib/components/news/StorySkeleton.svelte";

  let { table, loading, error, onRetry } = $props();

  const tables = $derived(table?.tables ?? []);
</script>

{#if loading && !table}
  <StorySkeleton rows={5} />
{:else if error && !table}
  <FeedNotice message={error} {onRetry} />
{:else if tables.length}
  <div class="space-y-8">
    {#each tables as group, index (group.title + index)}
      <div>
        {#if tables.length > 1}
          <h3 class="mb-2 text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            {group.title}
          </h3>
        {/if}
        <div class="overflow-x-auto">
          <table class="w-full min-w-[32rem] border-collapse text-sm">
            <caption class="sr-only">{group.title} standings</caption>
            <thead>
              <tr class="hairline border-b text-[11px] text-muted-foreground uppercase">
                <th scope="col" class="py-2 pr-2 text-left font-medium">#</th>
                <th scope="col" class="py-2 pr-2 text-left font-medium">Team</th>
                {#each group.columns as column (column)}
                  <th scope="col" class="px-1.5 py-2 text-right font-medium tabular-nums">{column}</th>
                {/each}
                {#if group.rows[0]?.cells && tooltip(group)}
                  <th scope="col" class="pl-1.5 py-2 text-right font-medium tabular-nums">Pts</th>
                {/if}
              </tr>
            </thead>
            <tbody>
              {#each group.rows as row (row.team.id + row.rank)}
                <tr class="hairline border-b last:border-b-0">
                  <td class="py-2 pr-2 tabular-nums text-muted-foreground">
                    {#if row.noteColor}
                      <span
                        class="mr-1.5 inline-block size-1.5 rounded-full align-middle"
                        style="background:{row.noteColor}"
                        title={row.note}
                      ></span>
                    {/if}
                    {row.rank}
                  </td>
                  <td class="py-2 pr-2">
                    <span class="flex min-w-0 items-center gap-2">
                      {#if row.team.logo}
                        <img
                          src={row.team.logo}
                          alt=""
                          class="size-4 shrink-0 object-contain"
                          loading="lazy"
                          decoding="async"
                        />
                      {/if}
                      <span class="truncate font-medium">{row.team.short || row.team.name}</span>
                    </span>
                  </td>
                  {#each row.cells as cell, cellIndex (cellIndex)}
                    <td class="px-1.5 py-2 text-right tabular-nums text-muted-foreground">{cell}</td>
                  {/each}
                  {#if group.rows[0]?.cells && tooltip(group)}
                    <td class="pl-1.5 py-2 text-right font-semibold tabular-nums">{row.points || row.cells.at(-1)}</td>
                  {/if}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </div>
    {/each}

    {#if table?.note}
      <p class="text-xs text-muted-foreground">{table.note}</p>
    {/if}

    {#if table?.secondary}
      <details class="hairline rounded-md border p-3">
        <summary class="cursor-pointer text-xs font-medium text-muted-foreground">
          Compare with a second provider ({table.secondary.rows.length} teams)
        </summary>
        <div class="mt-3 overflow-x-auto">
          <table class="w-full min-w-[28rem] border-collapse text-xs">
            <thead>
              <tr class="text-[10px] text-muted-foreground uppercase">
                <th scope="col" class="py-1 text-left font-medium">#</th>
                <th scope="col" class="py-1 text-left font-medium">Team</th>
                {#each table.secondary.columns as column (column)}
                  <th scope="col" class="px-1.5 py-1 text-right font-medium tabular-nums">{column}</th>
                {/each}
              </tr>
            </thead>
            <tbody>
              {#each table.secondary.rows as row (row.team.id)}
                <tr>
                  <td class="py-1 text-muted-foreground tabular-nums">{row.rank}</td>
                  <td class="py-1 truncate">{row.team.short || row.team.name}</td>
                  {#each row.cells as cell, index (index)}
                    <td class="px-1.5 py-1 text-right text-muted-foreground tabular-nums">{cell}</td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </details>
    {/if}
  </div>
{:else}
  <FeedNotice tone="info" message="No table is published for this competition yet." {onRetry} />
{/if}

<script module>
  /**
   * Some sports have no points column, so the extra column is only rendered
   * when it would mean something.
   * @param {{ columns: string[], rows: any[] }} group
   */
  function tooltip(group) {
    return group.columns.includes("GP");
  }
</script>
