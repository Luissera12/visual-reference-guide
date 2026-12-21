import type { ReactNode } from "react";

import { cn } from "../../utils";

export function SectionCard({
  title,
  description,
  children,
  footer,
  className,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 rounded-xl bg-[#f4f7fb] p-4 dark:bg-[#1c2b40]", className)}>
      {title || description ? (
        <div className="mb-3">
          {title ? (
            <h2 className="font-display text-[15px] font-semibold tracking-tight">{title}</h2>
          ) : null}
          {description ? (
            <p className="text-muted-foreground mt-1 text-sm text-pretty">{description}</p>
          ) : null}
        </div>
      ) : null}
      {children}
      {footer ? <div className="mt-3">{footer}</div> : null}
    </section>
  );
}
