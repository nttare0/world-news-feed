<script>
  import { Dialog as SheetPrimitive } from "bits-ui";

  let { ref = $bindable(null), ...restProps } = $props();
</script>

<SheetPrimitive.Portal bind:ref {...restProps} />
