import type { ReactNode } from "react";

import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";

export function QueryBoundary({
  isLoading,
  error,
  onRetry,
  loadingFallback,
  children,
}: {
  isLoading: boolean;
  error?: unknown;
  onRetry?: () => void;
  loadingFallback: ReactNode;
  children: ReactNode;
}) {
  if (isLoading) {
    return (
      <div aria-live="polite" aria-busy="true">
        <span className="sr-only">Carregando…</span>
        {loadingFallback}
      </div>
    );
  }

  if (error) {
    const raw = error instanceof Error ? error.message : "";
    const message = raw.startsWith("Request timed out")
      ? "A consulta demorou demais."
      : raw || "Não foi possível carregar os dados.";
    return (
      <Alert variant="destructive">
        <AlertDescription>
          {message} Tente de novo em instantes.
        </AlertDescription>
        {onRetry ? (
          <Button type="button" variant="outline" className="mt-3" onClick={onRetry}>
            Tentar novamente
          </Button>
        ) : null}
      </Alert>
    );
  }

  return <>{children}</>;
}
