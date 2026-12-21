import { useState } from "react";
import { ArrowUpRight, Check, Clock3, FileText, RefreshCw, X } from "lucide-react";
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
          <div className="grid items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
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
                  className="analysis-card group flex h-full flex-col gap-0 overflow-hidden border border-border bg-card p-0 dark:bg-card"
                >
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-5 pt-4">
                    <Badge
                      variant={statusVariant(run.status)}
                      className="analysis-status h-6 w-fit max-w-full gap-1.5 border-current/10 px-2 text-[11px] font-medium tracking-normal"
                    >
                      {run.status === "SUCCEEDED" ? <Check aria-hidden="true" className="size-3" strokeWidth={2.5} /> : run.status === "FAILED" ? <X aria-hidden="true" className="size-3" /> : <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />}
                      {statusLabel(run.status)}
                    </Badge>
                    <time
                      dateTime={new Date(run.createdAt).toISOString()}
                      className="flex shrink-0 items-center gap-1.5 text-[11px] tabular-nums text-muted-foreground"
                    >
                      <Clock3 aria-hidden="true" className="size-3 opacity-70" />
                      {when}
                    </time>
                  </div>
                  <div className="min-w-0 flex-1 px-5 pb-4 pt-4">
                    <p className="mb-1.5 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">Resumo da análise</p>
                    <p className="min-h-20 break-words text-[13px] leading-[1.65] text-pretty text-foreground">
                      {output?.summary ?? run.notEvaluableReason ?? "Sem resumo."}
                    </p>
                  </div>
                  <dl className="mx-5 mb-3 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-3 rounded-lg border border-primary/10 bg-primary/5 px-3 py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <dd className="relative size-12 shrink-0 text-primary">
                        <svg aria-hidden="true" viewBox="0 0 48 48" className="size-full -rotate-90" fill="none">
                          <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="3" className="opacity-15" />
                          {output?.overallScore != null ? <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="125.664" strokeDashoffset={125.664 * (1 - Math.max(0, Math.min(10, output.overallScore)) / 10)} /> : null}
                        </svg>
                        <span className="absolute inset-0 flex items-center justify-center text-base font-semibold tabular-nums">{output?.overallScore ?? <span aria-label="Nota desconhecida">—</span>}</span>
                      </dd>
                      <div className="min-w-0">
                        <dt className="text-[11px] font-medium text-muted-foreground">Nota</dt>
                        {output?.overallScore == null ? <span className="mt-0.5 text-[11px] text-muted-foreground">desconhecida</span> : null}
                      </div>
                    </div>
                    {output?.confidence != null ? (
                      <div className="min-w-0 border-l border-primary/15 pl-3">
                        <dt className="text-[11px] font-medium text-muted-foreground">Confiança</dt>
                        <dd className="mt-0.5 text-sm font-semibold text-foreground tabular-nums">
                          {output.confidence}
                          <div aria-hidden="true" className="mt-2 h-1 overflow-hidden rounded-full bg-primary/15">
                            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(0, Math.min(1, output.confidence)) * 100}%` }} />
                          </div>
                        </dd>
                      </div>
                    ) : null}
                  </dl>
                  <dl className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-5 pb-4 text-[11px]">
                    <div className="flex items-center gap-1.5 rounded-md border border-border/70 bg-muted/40 px-2 py-1">
                      <FileText aria-hidden="true" className="size-3 text-muted-foreground" />
                      <dd className="font-semibold text-foreground tabular-nums">{run.evidenceMessageIds.length}</dd>
                      <dt className="text-muted-foreground">Evidências</dt>
                    </div>
                    <div className="min-w-0 text-muted-foreground">
                      <dt className="sr-only">Custo da execução</dt>
                      <dd className="break-words tabular-nums">
                        {run.usage
                          ? costLabel(run.usage.costAmount, run.usage.costKnown)
                          : "sem uso registrado"}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/20 px-5 py-3">
                    <Button
                      asChild
                      variant="default"
                      size="sm"
                      className="analysis-monitor gap-2 rounded-md bg-primary px-3 text-primary-foreground shadow-none hover:bg-primary/90 focus-visible:ring-primary active:scale-[0.98]"
                    >
                      <Link to={routes.MonitorRoute.to}>Abrir no Monitor <ArrowUpRight aria-hidden="true" className="size-3.5 transition-transform motion-reduce:transition-none group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></Link>
                    </Button>
                    {hasPermission("analysis:manage") ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="gap-1.5 px-2 text-muted-foreground hover:bg-primary/8 hover:text-primary focus-visible:ring-primary active:scale-[0.98]"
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
                        <RefreshCw aria-hidden="true" className={`size-3.5 ${pendingSessionId === run.serviceSessionId ? "animate-spin motion-reduce:animate-none" : ""}`} />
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
