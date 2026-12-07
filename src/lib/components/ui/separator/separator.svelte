<script>
  import { Separator as SeparatorPrimitive } from "bits-ui";
  import { cn } from "$lib/utils.js";

  let {
    ref = $bindable(null),
    class: className,
    orientation = "horizontal",
    "data-slot": dataSlot = "separator",
    ...restProps
  } = $props();
</script>

<SeparatorPrimitive.Root
  bind:ref
  data-slot={dataSlot}
  {orientation}
  class={cn(
    "cn-separator shrink-0",
    orientation === "vertical" ? "cn-separator-vertical" : "cn-separator-horizontal",
    className,
  )}
  {...restProps}
/>
