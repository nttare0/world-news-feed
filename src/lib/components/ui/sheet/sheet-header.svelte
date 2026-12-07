<script>
  import { cn } from "$lib/utils.js";

  let { ref = $bindable(null), class: className, children, ...restProps } = $props();
</script>

<div
  bind:this={ref}
  data-slot="sheet-header"
  class={cn("cn-sheet-header", className)}
  {...restProps}
>
  {@render children?.()}
</div>
