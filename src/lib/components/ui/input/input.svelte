<script>
  import { cn } from "$lib/utils.js";

  let {
    ref = $bindable(null),
    value = $bindable(),
    type = "text",
    class: className,
    "data-slot": dataSlot = "input",
    ...restProps
  } = $props();
</script>

<input
  bind:this={ref}
  data-slot={dataSlot}
  class={cn(
    "cn-input w-full min-w-0 outline-none placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
    className,
  )}
  {type}
  bind:value
  {...restProps}
/>
