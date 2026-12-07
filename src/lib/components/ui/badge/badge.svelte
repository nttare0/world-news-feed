<script module>
  import { tv } from "tailwind-variants";

  export const badgeVariants = tv({
    base: "cn-badge group/badge",
    variants: {
      variant: {
        default: "cn-badge-variant-default",
        secondary: "cn-badge-variant-secondary",
        outline: "cn-badge-variant-outline",
        brand: "cn-badge-variant-brand",
        ghost: "cn-badge-variant-ghost",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  });
</script>

<script>
  import { cn } from "$lib/utils.js";

  let {
    ref = $bindable(null),
    href,
    class: className,
    variant = "default",
    children,
    ...restProps
  } = $props();
</script>

<svelte:element
  this={href ? "a" : "span"}
  bind:this={ref}
  data-slot="badge"
  {href}
  class={cn(badgeVariants({ variant }), className)}
  {...restProps}
>
  {@render children?.()}
</svelte:element>
