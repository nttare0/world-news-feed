<script>
  import { cn } from "$lib/utils.js";

  let { ref = $bindable(null), class: className, children, ...restProps } = $props();
</script>

<div
  bind:this={ref}
  data-slot="card-header"
  class={cn("cn-card-header", className)}
  {...restProps}
>
  {@render children?.()}
</div>
