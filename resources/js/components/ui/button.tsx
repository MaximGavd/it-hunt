import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// design-rules.md §2.2/§3.1/§3.2: hovers are color-change only (no transform, no
// box-shadow change), cursor-pointer mandatory, transition-default = 200ms ease-in-out,
// radius proportional to height (Q1: 32px→7, 36px→8, 40px→9, 56px→12).
const buttonVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors duration-200 ease-in-out disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
        // Solid brand red, lighter-red hover at full opacity — never a gradient,
        // never a hover shadow (design-rules §3.2, Q8/Q9).
        cta:
          "bg-[var(--brand-red)] font-semibold text-[var(--brand-foreground)] shadow-xs " +
          "hover:bg-[var(--brand-red-hover)] " +
          "focus-visible:ring-[3px] focus-visible:ring-[color-mix(in_oklch,var(--brand-red)_50%,transparent)]",
        destructive:
          "bg-destructive text-white shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
        outline:
          "border border-input bg-background shadow-xs hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 rounded-[var(--radius-button-md)] px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 rounded-[var(--radius-button-sm)] px-3 has-[>svg]:px-2.5",
        lg: "h-10 rounded-[var(--radius-button-lg)] px-6 has-[>svg]:px-4",
        xl: "h-14 rounded-[var(--radius-button-xl)] px-8 text-[19px] font-semibold has-[>svg]:px-6",
        icon: "size-9 rounded-[var(--radius-button-md)]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
