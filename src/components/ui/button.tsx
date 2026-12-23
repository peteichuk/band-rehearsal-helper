import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

// --- Sizing formula (the one rule every size below follows) -------------
// Every size targets a round total height T. A button always reserves a 1px
// border on each side (`border border-transparent` below, so filled variants
// don't shift size relative to `outline`), and its content is always 20px —
// either text-sm's own line-height, or an icon explicitly matched to it
// (size-5, see the base `svg` rule), so a label and an icon-only button of
// the same size are always identical heights, never off by a few px because
// one happened to inherit a different ambient font size. That leaves one
// unknown, the padding, solved from content(20) + 2*padding + border(2) = T:
//   xs: T=32 -> padding 5    sm: T=36 -> padding 7
//   default: T=48 -> padding 13 (the `--target` token)
//   lg: T=52 -> padding 15, but icon-lg has a bigger (24px) icon, so
//   padding 13 — still solved from the same equation, just a different
//   content. xs and sm are below the 44 px touch minimum: use them only in
//   dense desktop rows, never for a stage control.
// The padding values are each a couple px off the nearest clean Tailwind
// step, which is why they're written as arbitrary values (py-[9px], not
// py-2) — that's intentional, not a workaround; it's what the equation above
// actually requires. Horizontal padding (px-*) is unconstrained by this and
// free to vary per size for a label's breathing room.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-xl border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/80',
        outline:
          'border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
        ghost:
          'hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground',
        destructive:
          'bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40',
        link: 'text-brand-ink underline-offset-4 hover:underline',
      },
      size: {
        default:
          'gap-1.5 py-[13px] px-4 has-data-[icon=inline-end]:pe-3 has-data-[icon=inline-start]:ps-3',
        xs: 'gap-1 rounded-[min(var(--radius-md),10px)] py-[5px] px-2.5 in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2',
        sm: 'gap-1 rounded-[min(var(--radius-md),12px)] py-[7px] px-3 in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2',
        lg: 'gap-1.5 py-[15px] px-5 has-data-[icon=inline-end]:pe-4 has-data-[icon=inline-start]:ps-4',
        icon: 'p-[13px]',
        'icon-xs':
          'p-[5px] rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg',
        'icon-sm':
          'p-[7px] rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg',
        'icon-lg': "p-[13px] [&_svg:not([class*='size-'])]:size-6",
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
