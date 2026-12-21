import { useState } from "react";
import { Link } from "../wasp/router";
import {
  getAnalysisCoverage,
  listAnalyses,
  requestReanalysis,
  useAction,
  useQuery,
} from "../wasp/operations";
import { routes } from "../wasp/router";
import { AccessDeniedPage } from "../client/components/AccessDeniedPage";
import { PageFrame, PageLoading, PageNoTenant } from "../client/components/layout/PageFrame";
import { PageHeader } from "../client/components/layout/PageHeader";
import { EmptyState } from "../client/components/patterns/EmptyState";
import { QueryBoundary } from "../client/components/patterns/QueryBoundary";
import { SectionCard } from "../client/components/patterns/SectionCard";
import { Alert, AlertDescription } from "../client/components/ui/alert";
import { Badge } from "../client/components/ui/badge";
import { Button } from "../client/components/ui/button";
import { Skeleton } from "../client/components/ui/skeleton";
import { useActiveTenant } from "../tenant/TenantProvider";

function costLabel(costAmount: string | null, costKnown: boolean): string {
  if (!costKnown || costAmount === null) return "custo desconhecido";
  return `custo ${costAmount}`;
}

function statusVariant(status: string): "success" | "destructive" | "secondary" | "outline" {
  if (status === "SUCCEEDED") return "success";
  if (status === "FAILED") return "destructive";
  if (status === "RUNNING") return "secondary";
  return "outline";
}

function statusLabel(status: string): string {
  switch (status) {
    case "SUCCEEDED": return "Concluída";
    case "FAILED": return "Falhou";
    case "RUNNING": return "Em andamento";
    case "SKIPPED": return "Ignorada";
    case "PENDING": return "Pendente";
    case "QUEUED": return "Na fila";
    case "CANCELLED":
    case "CANCELED": return "Cancelada";
    default: return status;
  }
}

export function AnalysesPage() {
  const { activeTenant, isLoading, hasPermission } = useActiveTenant();
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pendingSessionId, setPendingSessionId] = useState<string | null>(null);
  const canRead = Boolean(activeTenant && hasPermission("analysis:read"));
  const args = canRead && activeTenant ? { tenantId: activeTenant.id } : undefined;
  const list = useQuery(listAnalyses, args, { enabled: canRead });
  const coverage = useQuery(getAnalysisCoverage, args, { enabled: canRead });
  const reanalyze = useAction(requestReanalysis);

  if (isLoading) return <PageLoading />;
  if (!activeTenant) return <PageNoTenant />;
  if (!hasPermission("analysis:read")) return <AccessDeniedPage />;
  const tenantId = activeTenant.id;
  const rows = list.data ?? [];

  return (
    <PageFrame className="gap-6">
      <PageHeader
        title="Análises"
        className="border-b border-border pb-5 [&_h1]:text-2xl [&_h1]:leading-tight [&_p]:mt-2"
        description={
          coverage.data
            ? `${coverage.data.total} análises nesta empresa.`
            : "Fila e resultados desta empresa."
        }
      />
      {coverage.data?.trialBlocked ? (
        <Alert variant="destructive">
          <AlertDescription>
            O período de teste encerrou e não é renovado automaticamente.
            {coverage.data.pendingSessions > 0
              ? ` ${coverage.data.pendingSessions} sessões continuam pendentes e não foram descartadas.`
              : " Nenhuma sessão pendente foi descartada por esse motivo."}
          </AlertDescription>
        </Alert>
      ) : null}
      <QueryBoundary
        isLoading={list.isLoading || coverage.isLoading}
        error={list.error || coverage.error}
        onRetry={() => {
          void list.refetch();
          void coverage.refetch();
        }}
        loadingFallback={<Skeleton className="h-48" />}
      >
        {rows.length === 0 ? (
          <EmptyState title="Nenhuma análise nesta empresa." />
        ) : (
          <div className="grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
            {rows.map((run) => {
              const output = run.output as {
                summary?: string;
                overallScore?: number | null;
                confidence?: number | null;
              } | null;
              const when = new Intl.DateTimeFormat("pt-BR", {
                timeZone: "America/Sao_Paulo",
                day: "2-digit",
                month: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              }).format(new Date(run.createdAt));
              return (
                <SectionCard
                  key={run.id}
                  className="flex h-full flex-col gap-5 border border-border/70 p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <Badge
                      variant={statusVariant(run.status)}
                      className="h-6 max-w-full px-2.5 text-xs tracking-normal"
                    >
                      {statusLabel(run.status)}
                    </Badge>
                    <time
                      dateTime={new Date(run.createdAt).toISOString()}
                      className="text-muted-foreground text-xs tabular-nums"
                    >
                      {when}
                    </time>
                  </div>
                  <p className="min-w-0 flex-1 break-words text-sm leading-6 text-pretty text-foreground">
                    {output?.summary ?? run.notEvaluableReason ?? "Sem resumo."}
                  </p>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border/70 pt-4">
                    <div className="min-w-0">
                      <dt className="text-muted-foreground text-xs">Nota</dt>
                      <dd className="mt-1 break-words text-base font-semibold tabular-nums">
                        {output?.overallScore ?? "desconhecida"}
                      </dd>
                    </div>
                    {output?.confidence != null ? (
                      <div className="min-w-0">
                        <dt className="text-muted-foreground text-xs">Confiança</dt>
                        <dd className="mt-1 text-base font-semibold tabular-nums">
                          {output.confidence}
                        </dd>
                      </div>
                    ) : null}
                    <div className="min-w-0">
                      <dt className="text-muted-foreground text-xs">Evidências</dt>
                      <dd className="mt-1 text-sm font-medium tabular-nums">
                        {run.evidenceMessageIds.length}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-muted-foreground text-xs">Custo da execução</dt>
                      <dd className="mt-1 break-words text-sm font-medium tabular-nums">
                        {run.usage
                          ? costLabel(run.usage.costAmount, run.usage.costKnown)
                          : "sem uso registrado"}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-auto flex flex-wrap gap-2 border-t border-border/70 pt-4">
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="border-primary/30 text-primary hover:bg-primary/10 hover:text-primary"
                    >
                      <Link to={routes.MonitorRoute.to}>Abrir no Monitor</Link>
                    </Button>
                    {hasPermission("analysis:manage") ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={pendingSessionId === run.serviceSessionId}
                        onClick={async () => {
                          if (pendingSessionId) return;
                          setPendingSessionId(run.serviceSessionId);
                          setError(null);
                          setNotice(null);
                          try {
                            await reanalyze({
                              tenantId,
                              serviceSessionId: run.serviceSessionId,
                            });
                            setNotice("Reanálise solicitada.");
                            await list.refetch();
                            await coverage.refetch();
                          } catch (caught) {
                            setError(
                              caught instanceof Error
                                ? caught.message
                                : "Falha ao solicitar reanálise.",
                            );
                          } finally {
                            setPendingSessionId(null);
                          }
                        }}
                      >
                        Reanalisar
                      </Button>
                    ) : null}
                  </div>
                </SectionCard>
              );
            })}
          </div>
        )}
      </QueryBoundary>
      {notice && <p role="status" className="text-sm text-foreground">{notice}</p>}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </PageFrame>
  );
}
