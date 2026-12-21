import type { ReactNode } from "react";

import { cn } from "../../utils";
import { EmptyState } from "../patterns/EmptyState";
import { Skeleton } from "../ui/skeleton";

export function PageFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex w-full flex-col gap-4 px-4 py-4 sm:px-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PageLoading() {
  return (
    <PageFrame>
      <div aria-busy="true" aria-live="polite" className="flex flex-col gap-4">
        <span className="sr-only">Carregando…</span>
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-4 w-80 max-w-full" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      </div>
    </PageFrame>
  );
}

export function PageNoTenant() {
  return (
    <PageFrame>
      <EmptyState
        title="Sem empresa ativa"
        description="Você ainda não participa de nenhuma empresa."
      />
    </PageFrame>
  );
}
