import {
  Hash,
  ListMinus,
  MessageSquareText,
  Plus,
  ShieldOff,
  Trash2,
  UserRound,
  UsersRound,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  addExclusion,
  listExclusions,
  removeExclusion,
  useAction,
  useQuery,
} from "../wasp/exclusionOperations";
import { AccessDeniedPage } from "../client/components/AccessDeniedPage";
import { PageFrame, PageLoading, PageNoTenant } from "../client/components/layout/PageFrame";
import { PageHeader } from "../client/components/layout/PageHeader";
import { EmptyState } from "../client/components/patterns/EmptyState";
import { QueryBoundary } from "../client/components/patterns/QueryBoundary";
import { SectionCard } from "../client/components/patterns/SectionCard";
import { Alert, AlertDescription } from "../client/components/ui/alert";
import { Badge } from "../client/components/ui/badge";
import { Button } from "../client/components/ui/button";
import { Input } from "../client/components/ui/input";
import { Label } from "../client/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../client/components/ui/select";
import { Skeleton } from "../client/components/ui/skeleton";
import { useActiveTenant } from "../tenant/TenantProvider";

export function ExclusionsPage() {
  const { activeTenant, isLoading, hasPermission } = useActiveTenant();
  const [originId, setOriginId] = useState("");
  const [kind, setKind] = useState<"CONTACT" | "GROUP">("CONTACT");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const canManage = hasPermission("exclusion:manage");
  const tenantId = activeTenant && hasPermission("exclusion:read") ? activeTenant.id : null;
  // Sem empresa a consulta não deve sair: o Wasp executa useQuery mesmo com
  // argumentos undefined e o servidor responde 400.
  const query = useQuery(listExclusions, tenantId ? { tenantId } : undefined, {
    enabled: tenantId !== null,
  });
  const add = useAction(addExclusion);
  const remove = useAction(removeExclusion);

  if (isLoading) return <PageLoading />;
  if (!activeTenant) return <PageNoTenant />;
  if (!hasPermission("exclusion:read")) return <AccessDeniedPage />;

  async function onAdd(event: FormEvent) {
    event.preventDefault();
    if (!activeTenant || saving) return;
    setSaving(true);
    setError(null);
    try {
      await add({ tenantId: activeTenant.id, originId: originId.trim(), kind, reason });
      setOriginId("");
      setReason("");
      await query.refetch();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Falha ao excluir.");
    } finally {
      setSaving(false);
    }
  }

  async function onRemove(ruleId: string) {
    if (!activeTenant || removingId) return;
    setRemovingId(ruleId);
    setError(null);
    try {
      await remove({ tenantId: activeTenant.id, ruleId });
      await query.refetch();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Falha ao remover.");
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <PageFrame className="mx-auto max-w-[1440px] gap-5 py-5 lg:px-6">
      <PageHeader
        title="Exclusões"
        description="Contatos e grupos que não entram na análise desta empresa."
      />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(18rem,21rem)_minmax(0,1fr)]">
        {canManage && (
          <SectionCard
            title="Nova exclusão"
            description="Cadastre o identificador que deve ficar fora das análises."
            className="analysis-card border-border/70 bg-card p-5"
          >
            <form className="mt-4 flex flex-col gap-3" onSubmit={onAdd}>
              <div className="border-border/70 bg-surface-low/60 rounded-lg border p-3">
                <Label htmlFor="origin" className="text-xs font-semibold">
                  ID de origem
                </Label>
                <div className="relative mt-2">
                  <Hash
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <Input
                    id="origin"
                    className="bg-card h-10 pl-9 font-mono text-[13px]"
                    value={originId}
                    onChange={(event) => setOriginId(event.target.value)}
                    required
                  />
                </div>
                <p className="text-muted-foreground mt-2 text-xs">
                  Identificador do contato ou grupo.
                </p>
              </div>
              <div className="border-border/70 bg-surface-low/60 rounded-lg border p-3">
                <Label htmlFor="kind" className="text-xs font-semibold">
                  Tipo
                </Label>
                <div className="relative mt-2">
                  <UsersRound
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <Select
                    value={kind}
                    onValueChange={(value) => setKind(value as "CONTACT" | "GROUP")}
                  >
                    <SelectTrigger id="kind" className="bg-card h-10 pl-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CONTACT">Contato</SelectItem>
                      <SelectItem value="GROUP">Grupo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="border-border/70 bg-surface-low/60 rounded-lg border p-3">
                <Label htmlFor="reason" className="text-xs font-semibold">
                  Motivo
                </Label>
                <div className="relative mt-2">
                  <MessageSquareText
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <Input
                    id="reason"
                    className="bg-card h-10 pl-9"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  />
                </div>
              </div>
              <Button
                type="submit"
                className="mt-1 h-10 w-full"
                disabled={saving || originId.trim().length === 0}
              >
                <Plus aria-hidden="true" />
                {saving ? "Salvando…" : "Adicionar exclusão"}
              </Button>
            </form>
          </SectionCard>
        )}
        <div className="flex min-w-0 flex-col gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <SectionCard className="analysis-card border-border/70 bg-card overflow-hidden p-0">
            <div className="border-border/70 flex items-center justify-between gap-4 border-b px-4 py-4 sm:px-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <ListMinus className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-[15px] font-semibold tracking-tight">
                    Regras cadastradas
                  </h2>
                  <p className="text-muted-foreground mt-0.5 text-xs">
                    Acompanhe as exclusões desta empresa.
                  </p>
                </div>
              </div>
              {(query.data ?? []).length > 0 ? (
                <Badge variant="secondary" className="shrink-0">
                  {(query.data ?? []).length}{" "}
                  {(query.data ?? []).length === 1 ? "registro" : "registros"}
                </Badge>
              ) : null}
            </div>
            <QueryBoundary
              isLoading={query.isLoading}
              error={query.error}
              onRetry={() => query.refetch()}
              loadingFallback={
                <div className="flex flex-col gap-3 p-5">
                  <Skeleton className="h-20" />
                  <Skeleton className="h-20" />
                </div>
              }
            >
              {(query.data ?? []).length === 0 ? (
                <div className="flex min-h-72 items-center justify-center px-5 py-10">
                  <EmptyState
                    icon={ShieldOff}
                    title="Nenhuma exclusão cadastrada"
                    description="Quando uma exclusão for adicionada, ela aparecerá aqui."
                  />
                </div>
              ) : (
                <ul className="divide-border/70 divide-y">
                  {(query.data ?? []).map((rule) => (
                    <li
                      key={rule.id}
                      className="hover:bg-surface-low/50 flex flex-col gap-4 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-5"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                          {rule.kind === "CONTACT" ? (
                            <UserRound className="size-4" aria-hidden="true" />
                          ) : (
                            <UsersRound className="size-4" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="secondary">
                              {rule.kind === "CONTACT" ? "Contato" : "Grupo"}
                            </Badge>
                            <Badge variant={rule.active ? "success" : "outline"}>
                              {rule.active ? "Ativa" : "Removida"}
                            </Badge>
                          </div>
                          <p className="mt-2 font-mono text-sm font-semibold break-all">
                            {rule.originId}
                          </p>
                          {rule.reason ? (
                            <p className="text-muted-foreground mt-1 text-sm text-pretty">
                              <span className="font-medium">Motivo:</span> {rule.reason}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      {canManage && rule.active && (
                        <Button
                          type="button"
                          variant="ghost"
                          className="text-muted-foreground hover:bg-error-container hover:text-on-error-container shrink-0 self-end sm:self-auto"
                          disabled={removingId !== null}
                          onClick={() => onRemove(rule.id)}
                        >
                          <Trash2 aria-hidden="true" />
                          {removingId === rule.id ? "Removendo…" : "Remover"}
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </QueryBoundary>
          </SectionCard>
        </div>
      </div>
    </PageFrame>
  );
}
