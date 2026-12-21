import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "../../utils";

const badgeVariants = cva(
  "inline-flex h-[22px] items-center rounded-full border px-2 text-[11px] font-semibold leading-none tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#818cf8] focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground",
        secondary: "border-transparent bg-surface-high text-foreground",
        destructive: "border-transparent bg-error-container text-on-error-container",
        outline: "border-border text-foreground",
        success: "border-transparent bg-secondary-container text-on-secondary-container",
        warning: "border-transparent bg-tertiary-fixed text-tertiary",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
