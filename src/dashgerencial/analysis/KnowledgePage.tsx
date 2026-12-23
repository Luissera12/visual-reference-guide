import { useState, type FormEvent } from "react";
import { BookOpen, FilePenLine, Save, Send, SlidersHorizontal, CheckCircle2 } from "lucide-react";
import {
  getActiveRubric,
  publishKnowledgeVersion,
  saveKnowledgeDraft,
  useAction,
  useQuery,
} from "../wasp/knowledgeOperations";
import { AccessDeniedPage } from "../client/components/AccessDeniedPage";
import { PageFrame, PageLoading, PageNoTenant } from "../client/components/layout/PageFrame";
import { PageHeader } from "../client/components/layout/PageHeader";
import { EmptyState } from "../client/components/patterns/EmptyState";
import { QueryBoundary } from "../client/components/patterns/QueryBoundary";
import { SectionCard } from "../client/components/patterns/SectionCard";
import { Alert, AlertDescription } from "../client/components/ui/alert";
import { Button } from "../client/components/ui/button";
import { Input } from "../client/components/ui/input";
import { Label } from "../client/components/ui/label";
import { Skeleton } from "../client/components/ui/skeleton";
import { Textarea } from "../client/components/ui/textarea";
import { useActiveTenant } from "../tenant/TenantProvider";
import { FUNNEL_CRITERIA } from "./criteria";
import { KnowledgeCasesSection } from "./KnowledgeCasesSection";

type DraftView = {
  instructions: string;
  criteria: Array<{ id: string; weight: number }>;
} | null;

function weightsFrom(draft: DraftView): Record<string, string> {
  const next: Record<string, string> = {};
  for (const criterion of FUNNEL_CRITERIA) next[criterion.id] = String(criterion.weight);
  for (const criterion of draft?.criteria ?? []) {
    if (criterion.id in next) next[criterion.id] = String(criterion.weight);
  }
  return next;
}

function DraftForm({
  tenantId,
  draft,
  canPublish,
  onNotice,
  onError,
  onRefresh,
}: {
  tenantId: string;
  draft: DraftView;
  canPublish: boolean;
  onNotice: (message: string | null) => void;
  onError: (message: string | null) => void;
  onRefresh: () => Promise<unknown>;
}) {
  const [instructions, setInstructions] = useState(draft?.instructions ?? "");
  const [weights, setWeights] = useState(() => weightsFrom(draft));
  const [saving, setSaving] = useState(false);
  const save = useAction(saveKnowledgeDraft);
  const publish = useAction(publishKnowledgeVersion);

  function criteriaPayload() {
    return FUNNEL_CRITERIA.map((criterion) => ({
      id: criterion.id,
      label: criterion.label,
      weight: Number(weights[criterion.id]),
    }));
  }

  function weightError(): string | null {
    const values = FUNNEL_CRITERIA.map((criterion) => Number(weights[criterion.id]));
    if (values.some((value) => !Number.isFinite(value) || value <= 0 || value > 100)) {
      return "Peso da rubrica inválido.";
    }
    const total = values.reduce((sum, value) => sum + value, 0);
    if (Math.abs(total - 100) > 0.001) {
      return "Os pesos da rubrica precisam somar 100.";
    }
    return null;
  }

  async function onSave(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    const invalid = weightError();
    if (invalid) {
      onNotice(null);
      onError(invalid);
      return;
    }
    setSaving(true);
    onError(null);
    onNotice(null);
    try {
      await save({
        tenantId,
        instructions,
        criteria: criteriaPayload(),
      });
      await onRefresh();
      onNotice("Rascunho salvo.");
    } catch (caught) {
      onError(caught instanceof Error ? caught.message : "Falha ao salvar.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SectionCard
      title="Rascunho"
      description="Edite as instruções e os pesos da próxima versão."
      className="border-border bg-card dark:bg-card rounded-xl border p-5 shadow-elev-1"
    >
      <div className="text-primary bg-primary/10 mb-4 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium">
        <FilePenLine className="size-4" aria-hidden="true" /> Edição da próxima versão
      </div>
      <form className="flex flex-col gap-5" onSubmit={onSave}>
        <div className="flex flex-col gap-2">
          <Label htmlFor="instructions">Instruções do rascunho</Label>
          <Textarea
            id="instructions"
            className="bg-surface-low/50 min-h-36 resize-y leading-relaxed"
            value={instructions}
            onChange={(event) => setInstructions(event.target.value)}
          />
        </div>
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="mb-3 w-full text-sm font-semibold">
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="text-primary size-4" aria-hidden="true" /> Pesos de
              avaliação
            </span>
            <span className="text-muted-foreground mt-1 block text-xs font-normal">
              Os pesos precisam somar 100.
            </span>
          </legend>
          {FUNNEL_CRITERIA.map((criterion) => (
            <div
              key={criterion.id}
              className="border-border/70 bg-surface-low/50 flex flex-col justify-between gap-2 rounded-lg border p-3"
            >
              <Label htmlFor={`weight-${criterion.id}`}>{criterion.label}</Label>
              <Input
                id={`weight-${criterion.id}`}
                className="bg-card h-10 font-mono text-base tabular-nums"
                inputMode="decimal"
                value={weights[criterion.id] ?? ""}
                onChange={(event) =>
                  setWeights((current) => ({
                    ...current,
                    [criterion.id]: event.target.value,
                  }))
                }
              />
            </div>
          ))}
        </fieldset>
        <p className="text-muted-foreground text-xs">
          O horário da análise fica em Empresa, na seção Análise automática.
        </p>
        <div className="border-border flex flex-col gap-2 border-t pt-4 sm:flex-row">
          <Button type="submit" variant="outline" className="h-10 sm:flex-1" disabled={saving}>
            <Save aria-hidden="true" />
            {saving ? "Salvando…" : "Salvar rascunho"}
          </Button>
          {canPublish && (
            <Button
              type="button"
              className="h-10 sm:flex-1"
              disabled={saving}
              onClick={async () => {
                if (saving) return;
                const invalid = weightError();
                if (invalid) {
                  onNotice(null);
                  onError(invalid);
                  return;
                }
                setSaving(true);
                onError(null);
                onNotice(null);
                try {
                  await save({
                    tenantId,
                    instructions,
                    criteria: criteriaPayload(),
                  });
                  const published = await publish({ tenantId });
                  await onRefresh();
                  onNotice(`Versão ${published.version} publicada.`);
                } catch (caught) {
                  onError(caught instanceof Error ? caught.message : "Falha ao publicar.");
                } finally {
                  setSaving(false);
                }
              }}
            >
              <Send aria-hidden="true" /> Publicar versão
            </Button>
          )}
        </div>
      </form>
    </SectionCard>
  );
}

export function KnowledgePage() {
  const { activeTenant, isLoading, hasPermission } = useActiveTenant();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const canRead = Boolean(activeTenant && hasPermission("knowledge:read"));
  const canDraft = Boolean(activeTenant && hasPermission("knowledge:draft"));
  const query = useQuery(
    getActiveRubric,
    canRead && activeTenant ? { tenantId: activeTenant.id } : undefined,
    { enabled: canRead },
  );

  if (isLoading) return <PageLoading />;
  if (!activeTenant) return <PageNoTenant />;
  if (!hasPermission("knowledge:read")) return <AccessDeniedPage />;
  const tenantId = activeTenant.id;

  return (
    <PageFrame>
      <PageHeader
        title="Conhecimento"
        description="Instruções e critérios que orientam a avaliação das conversas."
      />
      <QueryBoundary
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        loadingFallback={
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <span className="sr-only">Carregando conhecimento…</span>
            <Skeleton className="h-32" />
            {canDraft ? <Skeleton className="h-32" /> : null}
          </div>
        }
      >
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          {!query.data?.published ? (
            <SectionCard
              title="Versão publicada"
              className="border-border bg-card dark:bg-card rounded-xl border p-5 shadow-elev-1"
            >
              <div className="border-border bg-surface-low/50 rounded-lg border border-dashed p-5">
                <EmptyState
                  icon={BookOpen}
                  title="Nenhuma versão publicada. Sem ela, a análise fica sem configuração."
                />
              </div>
            </SectionCard>
          ) : (
            <SectionCard className="border-border bg-card dark:bg-card rounded-xl border p-5 shadow-elev-1">
              <div className="border-border mb-4 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
                <div className="flex items-center gap-3">
                  <span className="bg-primary/10 text-primary rounded-lg p-2">
                    <BookOpen className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-muted-foreground text-xs">Versão publicada</p>
                    <h2 className="text-lg font-semibold">Versão {query.data.published.version}</h2>
                  </div>
                </div>
                <span className="bg-secondary-container text-on-secondary-container inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium">
                  <CheckCircle2 className="size-3.5" aria-hidden="true" /> Publicada
                </span>
              </div>
              <h3 className="mb-2 text-xs font-semibold tracking-wide">Instruções em uso</h3>
              <p className="bg-surface-low/50 rounded-lg p-3 text-sm leading-relaxed break-words whitespace-pre-wrap">
                {query.data.published.instructions?.trim()
                  ? query.data.published.instructions
                  : "Versão publicada sem texto. Escreva as instruções no rascunho e publique."}
              </p>
              <h3 className="mt-5 mb-3 flex items-center gap-2 text-sm font-semibold">
                <SlidersHorizontal className="text-primary size-4" aria-hidden="true" /> Pesos de
                avaliação
              </h3>
              <dl className="flex flex-col gap-2">
                {query.data.published.criteria.map((criterion) => (
                  <div
                    key={criterion.id}
                    className="border-border/70 bg-surface-low/50 flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5"
                  >
                    <dt className="min-w-0 text-sm break-words">{criterion.label}</dt>
                    <dd className="bg-primary/10 text-primary shrink-0 rounded-md px-2.5 py-1 font-mono text-sm font-semibold tabular-nums">
                      {criterion.weight}
                    </dd>
                  </div>
                ))}
              </dl>
            </SectionCard>
          )}
          {canDraft && query.data ? (
            <DraftForm
              key={`${query.data.draft?.instructions ?? ""}:${query.data.draft?.criteria.map((item) => `${item.id}:${item.weight}`).join(",") ?? ""}`}
              tenantId={tenantId}
              draft={query.data.draft}
              canPublish={hasPermission("knowledge:publish")}
              onNotice={setNotice}
              onError={setError}
              onRefresh={() => query.refetch()}
            />
          ) : null}
        </div>
      </QueryBoundary>
      <KnowledgeCasesSection tenantId={tenantId} canPublish={hasPermission("knowledge:publish")} />
      {notice && (
        <p
          role="status"
          className="bg-secondary-container text-on-secondary-container rounded-lg px-4 py-3 text-sm"
        >
          {notice}
        </p>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </PageFrame>
  );
}
