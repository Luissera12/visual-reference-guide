import { Fragment, useState } from "react";
import { Bell, Users, SlidersHorizontal, Clock3 } from "lucide-react";
import { Link, routes } from "../wasp/alertRouter";
import {
  listAlertPage,
  listMembers,
  updateAlertStatus,
  assignAlert,
  useAction,
  useQuery,
} from "../wasp/alertOperations";
import { AlertSettings } from "./AlertSettings";
import { AccessDeniedPage } from "../client/components/AccessDeniedPage";
import { PageFrame, PageLoading, PageNoTenant } from "../client/components/layout/PageFrame";
import { PageHeader } from "../client/components/layout/PageHeader";
import { EmptyState } from "../client/components/patterns/EmptyState";
import { FilterChip } from "../client/components/patterns/FilterChip";
import { QueryBoundary } from "../client/components/patterns/QueryBoundary";
import { Alert, AlertDescription } from "../client/components/ui/alert";
import { Badge } from "../client/components/ui/badge";
import { Button } from "../client/components/ui/button";
import { Label } from "../client/components/ui/label";
import { Skeleton } from "../client/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../client/components/ui/select";
import { cn } from "../client/utils";
import { useActiveTenant } from "../tenant/TenantProvider";

const TYPE_LABEL: Record<string, string> = {
  SALE_REVIEW: "Sinal de venda",
  COMPLAINT: "Reclamação",
  ANALYSIS_FAILED: "Falha da análise",
  CHANNEL_DISCONNECTED: "Canal desconectado",
  RESPONSE_OVERDUE: "Espera acima do prazo",
  OPPORTUNITY_IDLE: "Oportunidade sem acompanhamento",
  CONTACT_WINDOW: "Janela de 24 horas",
  ATTACHMENT_FAILED: "Falha de anexo",
  STAGE_SILENCE: "Tempo de silêncio na etapa",
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: "Pendente",
  IN_PROGRESS: "Em andamento",
  RESOLVED: "Resolvido",
};

const FILTERS = [
  { id: "ALL", label: "Todos" },
  { id: "PENDING", label: "Pendentes" },
  { id: "IN_PROGRESS", label: "Em andamento" },
  { id: "RESOLVED", label: "Resolvidos" },
] as const;

const whenFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function AlertsPage() {
  const { activeTenant, isLoading, hasPermission } = useActiveTenant();
  const canRead = Boolean(activeTenant && hasPermission("alert:read"));
  const canManage = Boolean(activeTenant && hasPermission("alert:manage"));
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("PENDING");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [assigneeByAlert, setAssigneeByAlert] = useState<Record<string, string>>({});
  const query = useQuery(
    listAlertPage,
    canRead && activeTenant
      ? {
          tenantId: activeTenant.id,
          page,
          status: filter,
          type: typeFilter,
          assignee: assigneeFilter,
        }
      : undefined,
    { enabled: canRead },
  );
  const members = useQuery(
    listMembers,
    canManage && activeTenant && hasPermission("seller:read")
      ? { tenantId: activeTenant.id }
      : undefined,
    { enabled: Boolean(canManage && activeTenant && hasPermission("seller:read")) },
  );
  const update = useAction(updateAlertStatus);
  const assign = useAction(assignAlert);

  if (isLoading) return <PageLoading />;
  if (!activeTenant) return <PageNoTenant />;
  if (!hasPermission("alert:read")) return <AccessDeniedPage />;

  const candidates = (members.data ?? []).filter((member) => !member.deactivated && member.userId);
  const pageData = query.data;
  const rows = pageData?.items ?? [];

  async function run(alertId: string, task: () => Promise<unknown>, done: string) {
    setPendingId(alertId);
    setActionError(null);
    setNotice(null);
    try {
      await task();
      setNotice(done);
      await query.refetch();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Não foi possível atualizar o alerta.",
      );
    } finally {
      setPendingId(null);
    }
  }

  return (
    <PageFrame>
      <PageHeader title="Alertas" />
      {canManage && <AlertSettings tenantId={activeTenant.id} />}
      <section
        className="bg-card border-border grid gap-4 rounded-xl border p-4 shadow-elev-1"
        aria-label="Filtros de alertas"
      >
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <SlidersHorizontal className="text-primary size-4" aria-hidden="true" />
          Filtrar alertas
        </h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por tipo">
          <FilterChip
            className="min-h-8 rounded-lg border border-border px-3"
            pressed={typeFilter === "ALL"}
            onClick={() => {
              setTypeFilter("ALL");
              setPage(1);
            }}
          >
            Tipos
          </FilterChip>
          {Object.entries(TYPE_LABEL).map(([id, label]) => (
            <FilterChip
              className="min-h-8 rounded-lg border border-border px-3"
              key={id}
              pressed={typeFilter === id}
              onClick={() => {
                setTypeFilter(id);
                setPage(1);
              }}
            >
              {label}
            </FilterChip>
          ))}
        </div>
        <div className="grid gap-4 border-t border-border pt-3 lg:grid-cols-[minmax(12rem,20rem)_1fr] lg:items-end">
          <div className="grid gap-2">
            <Label htmlFor="alert-assignee-filter">Responsável</Label>
            <Select
              value={assigneeFilter}
              onValueChange={(value) => {
                setAssigneeFilter(value);
                setPage(1);
              }}
            >
              <SelectTrigger id="alert-assignee-filter" className="w-full">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Todos</SelectItem>
                <SelectItem value="UNASSIGNED">Sem responsável</SelectItem>
                {candidates.map((member) => (
                  <SelectItem key={member.userId} value={member.userId ?? ""}>
                    {member.email ?? "Sem e-mail"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <p className="text-sm font-medium">Situação</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
              {FILTERS.map((item) => (
                <FilterChip
                  className="min-h-8 rounded-lg border border-border px-3"
                  key={item.id}
                  pressed={filter === item.id}
                  onClick={() => {
                    setFilter(item.id);
                    setPage(1);
                  }}
                >
                  {item.label}
                </FilterChip>
              ))}
            </div>
          </div>
        </div>
      </section>
      {notice && (
        <p
          className="bg-secondary-container text-on-secondary-container rounded-lg px-3 py-2 text-sm"
          aria-live="polite"
        >
          {notice}
        </p>
      )}
      {actionError && (
        <Alert variant="destructive">
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}
      <QueryBoundary
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        loadingFallback={<Skeleton className="h-40" />}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <p className="text-sm font-semibold">
            {pageData ? (pageData.total === 1 ? "1 alerta" : `${pageData.total} alertas`) : ""}
          </p>
          <p className="text-muted-foreground text-xs">
            Página {pageData?.page ?? 1} de {pageData?.pageCount ?? 1}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={(pageData?.page ?? 1) <= 1}
              onClick={() => setPage(Math.max(1, (pageData?.page ?? 1) - 1))}
            >
              Anterior
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={(pageData?.page ?? 1) >= (pageData?.pageCount ?? 1)}
              onClick={() => setPage((pageData?.page ?? 1) + 1)}
            >
              Próxima
            </Button>
          </div>
        </div>
        {rows.length === 0 && (
          <div className="bg-card border-border rounded-xl border p-5">
            <EmptyState icon={Bell} title="Nenhum alerta neste recorte." />
          </div>
        )}
        {rows.length > 0 && (
          <>
            <ul className="bg-card border-border divide-border divide-y overflow-hidden rounded-xl border">
              {rows.map((alert, index) => {
                const previous = rows[index - 1];
                const showGroup = !previous || previous.assigneeUserId !== alert.assigneeUserId;
                const elapsed =
                  alert.elapsedMs == null
                    ? null
                    : `${Math.max(1, Math.round(alert.elapsedMs / 60_000))} min contados`;
                return (
                  <Fragment key={alert.id}>
                    {showGroup && (
                      <li className="bg-surface-low text-muted-foreground flex items-center gap-2 px-4 py-2.5 text-xs font-semibold">
                        <Users className="size-3.5 text-primary" aria-hidden="true" />
                        {alert.assigneeLabel ?? "Sem responsável"}
                      </li>
                    )}
                    <li
                      className={cn(
                        "flex flex-col gap-4 border-l-2 px-4 py-4 transition-colors hover:bg-surface-low/50 xl:flex-row xl:items-start xl:justify-between",
                        alert.status === "RESOLVED"
                          ? "border-l-on-secondary-container"
                          : alert.status === "IN_PROGRESS"
                            ? "border-l-primary"
                            : "border-l-tertiary",
                      )}
                    >
                      <div className="grid min-w-0 flex-1 grid-cols-[auto_minmax(0,1fr)] gap-3">
                        <span className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                          <Bell className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <h2 className="break-words text-base font-semibold">
                            {alert.contactName || alert.title}
                          </h2>
                          {alert.contactName ? (
                            <p className="text-muted-foreground mt-1 break-words text-sm">
                              {alert.title}
                            </p>
                          ) : null}
                          <p className="mt-2.5 flex flex-wrap items-center gap-2">
                            <Badge variant="outline">{TYPE_LABEL[alert.type] ?? alert.type}</Badge>
                            <Badge
                              variant={
                                alert.status === "RESOLVED"
                                  ? "success"
                                  : alert.status === "IN_PROGRESS"
                                    ? "secondary"
                                    : "warning"
                              }
                            >
                              {STATUS_LABEL[alert.status] ?? alert.status}
                            </Badge>
                            <span className="text-muted-foreground text-xs">
                              {alert.assigneeLabel ?? "Sem responsável"}
                              {" · "}
                              {whenFormat.format(new Date(alert.createdAt))}
                            </span>
                            {alert.paused && <Badge variant="secondary">SLA pausado</Badge>}
                            {elapsed && (
                              <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                                <Clock3 className="size-3" aria-hidden="true" />
                                {elapsed}
                                {alert.deadlineMinutes != null
                                  ? ` · prazo ${alert.deadlineMinutes} min`
                                  : ""}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      {canManage && (
                        <div className="flex min-w-0 flex-col gap-3 xl:w-72 xl:shrink-0">
                          <div className="flex flex-wrap gap-2">
                            {alert.status !== "IN_PROGRESS" && alert.status !== "RESOLVED" && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={pendingId === alert.id}
                                onClick={() =>
                                  run(
                                    alert.id,
                                    () =>
                                      update({
                                        tenantId: activeTenant.id,
                                        alertId: alert.id,
                                        status: "IN_PROGRESS",
                                      }),
                                    "Alerta em andamento.",
                                  )
                                }
                              >
                                Em andamento
                              </Button>
                            )}
                            {alert.type === "SALE_REVIEW" && (
                              <Button type="button" size="sm" variant="outline" asChild>
                                <Link
                                  to={`${routes.ReviewsRoute.to}?sessao=${encodeURIComponent(alert.entityId)}`}
                                >
                                  Revisar
                                </Link>
                              </Button>
                            )}
                            {alert.status !== "RESOLVED" && (
                              <Button
                                type="button"
                                size="sm"
                                variant="default"
                                disabled={pendingId === alert.id}
                                onClick={() =>
                                  run(
                                    alert.id,
                                    () =>
                                      update({
                                        tenantId: activeTenant.id,
                                        alertId: alert.id,
                                        status: "RESOLVED",
                                      }),
                                    "Alerta resolvido.",
                                  )
                                }
                              >
                                Resolver
                              </Button>
                            )}
                          </div>
                          {candidates.length > 0 && alert.status !== "RESOLVED" && (
                            <form
                              className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-end gap-2"
                              onSubmit={(event) => {
                                event.preventDefault();
                                const assigneeUserId = assigneeByAlert[alert.id];
                                if (!assigneeUserId) {
                                  setActionError("Escolha um responsável desta empresa.");
                                  return;
                                }
                                void run(
                                  alert.id,
                                  () =>
                                    assign({
                                      tenantId: activeTenant.id,
                                      alertId: alert.id,
                                      assigneeUserId,
                                    }),
                                  "Responsável atribuído.",
                                );
                              }}
                            >
                              <div className="grid min-w-0 gap-1">
                                <Label htmlFor={`assignee-${alert.id}`}>Atribuir a</Label>
                                <Select
                                  {...(assigneeByAlert[alert.id]
                                    ? { value: assigneeByAlert[alert.id] }
                                    : {})}
                                  onValueChange={(value) => {
                                    setAssigneeByAlert((current) => ({
                                      ...current,
                                      [alert.id]: value,
                                    }));
                                    setActionError(null);
                                  }}
                                >
                                  <SelectTrigger id={`assignee-${alert.id}`} className="w-full">
                                    <SelectValue placeholder="Escolher" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {candidates.map((member) => (
                                      <SelectItem key={member.userId} value={member.userId ?? ""}>
                                        {member.email ?? "Sem e-mail"}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <Button
                                type="submit"
                                size="sm"
                                variant="outline"
                                className="w-fit"
                                disabled={pendingId === alert.id || !assigneeByAlert[alert.id]}
                              >
                                Atribuir
                              </Button>
                            </form>
                          )}
                        </div>
                      )}
                    </li>
                  </Fragment>
                );
              })}
            </ul>
          </>
        )}
      </QueryBoundary>
    </PageFrame>
  );
}
