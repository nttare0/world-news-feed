<script>
  import { cn } from "$lib/utils.js";

  let { ref = $bindable(null), class: className, children, ...restProps } = $props();
</script>

<div
  bind:this={ref}
  data-slot="sheet-footer"
  class={cn("cn-sheet-footer", className)}
  {...restProps}
>
  {@render children?.()}
</div>
