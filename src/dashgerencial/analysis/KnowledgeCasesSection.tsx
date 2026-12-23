import { useState } from "react";
import { MessagesSquare, ArrowUpRight, History, Check, X } from "lucide-react";
import { Link } from "../wasp/alertRouter";
import {
  decideKnowledgeCaseAction,
  listKnowledgeCasesQuery,
  useAction,
  useQuery,
} from "../wasp/knowledgeOperations";
import { routes } from "../wasp/alertRouter";
import { EmptyState } from "../client/components/patterns/EmptyState";
import { QueryBoundary } from "../client/components/patterns/QueryBoundary";
import { SectionCard } from "../client/components/patterns/SectionCard";
import { Alert, AlertDescription } from "../client/components/ui/alert";
import { Button } from "../client/components/ui/button";
import { Label } from "../client/components/ui/label";
import { Skeleton } from "../client/components/ui/skeleton";
import { Textarea } from "../client/components/ui/textarea";

type CaseEvent = { action: string; note: string | null; createdAt: string };

type CaseDraft = {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  title: string;
  body: string;
  serviceSessionId: string;
  createdAt: string;
  decidedAt: string | null;
  decisionNote: string | null;
  knowledgeVersion: number | null;
  events: CaseEvent[];
};

const whenFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatWhen(value: string): string {
  return whenFormat.format(new Date(value));
}

function statusLabel(status: CaseDraft["status"]): string {
  if (status === "APPROVED") return "Publicada";
  if (status === "REJECTED") return "Rejeitada";
  return "Pendente";
}

function eventLabel(action: string): string {
  if (action === "APPROVED") return "Aprovada e publicada";
  if (action === "REJECTED") return "Rejeitada";
  return "Proposta registrada";
}

function CaseCard({
  tenantId,
  item,
  canPublish,
  onChanged,
}: {
  tenantId: string;
  item: CaseDraft;
  canPublish: boolean;
  onChanged: () => Promise<unknown>;
}) {
  const decide = useAction(decideKnowledgeCaseAction);
  const [note, setNote] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function onDecide(decision: "APPROVE" | "REJECT") {
    if (pending) return;
    if (decision === "REJECT" && note.trim().length < 3) {
      setNotice(null);
      setError("Informe o motivo da rejeição, de 3 a 500 caracteres.");
      return;
    }
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      const result = await decide({
        tenantId,
        draftId: item.id,
        decision,
        note: note.trim() || undefined,
      });
      setNotice(
        decision === "APPROVE"
          ? result.already
            ? "Esta proposta já estava publicada."
            : "Proposta publicada. As análises já gravadas permanecem na versão anterior."
          : result.already
            ? "Esta proposta já estava rejeitada."
            : "Proposta rejeitada. Nenhuma versão foi publicada.",
      );
      await onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível decidir a proposta.");
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="border-border bg-surface-low/40 flex min-w-0 flex-col gap-4 rounded-xl border p-4">
      <div className="border-border flex min-w-0 flex-col gap-2 border-b pb-3">
        <h3 className="text-base font-semibold break-words">{item.title}</h3>
        <p className="text-muted-foreground text-sm">
          <span
            className={
              item.status === "APPROVED"
                ? "bg-secondary-container text-on-secondary-container mr-2 inline-flex rounded-full px-2 py-0.5 text-xs font-medium"
                : item.status === "REJECTED"
                  ? "bg-error-container text-on-error-container mr-2 inline-flex rounded-full px-2 py-0.5 text-xs font-medium"
                  : "bg-primary/10 text-primary mr-2 inline-flex rounded-full px-2 py-0.5 text-xs font-medium"
            }
          >
            {statusLabel(item.status)}
          </span>
          {item.knowledgeVersion ? ` · versão ${item.knowledgeVersion}` : ""}
          {" · "}
          {formatWhen(item.createdAt)}
        </p>
      </div>
      <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{item.body}</p>
      <Link
        to={`${routes.ReviewsRoute.to}?sessao=${item.serviceSessionId}`}
        className="text-primary inline-flex w-fit items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
      >
        Abrir a revisão <ArrowUpRight className="size-4" aria-hidden="true" />
      </Link>
      {item.events.length > 0 && (
        <ul
          aria-label="Histórico da proposta"
          className="text-muted-foreground border-border flex flex-col gap-2 border-l-2 pl-3 text-xs"
        >
          {item.events.map((event) => (
            <li key={`${event.action}:${event.createdAt}`} className="break-words">
              <History className="mr-1 inline size-3.5" aria-hidden="true" />
              {formatWhen(event.createdAt)} · {eventLabel(event.action)}
              {event.note ? ` · ${event.note}` : ""}
            </li>
          ))}
        </ul>
      )}
      {canPublish && item.status === "PENDING" && (
        <div className="border-border flex flex-col gap-3 border-t pt-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`reject-${item.id}`}>Motivo da rejeição</Label>
            <Textarea
              id={`reject-${item.id}`}
              value={note}
              maxLength={500}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" disabled={pending} onClick={() => onDecide("APPROVE")}>
              <Check aria-hidden="true" /> Aprovar e publicar
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => onDecide("REJECT")}
            >
              <X aria-hidden="true" /> Rejeitar
            </Button>
          </div>
        </div>
      )}
      {notice && (
        <p
          role="status"
          className="bg-secondary-container text-on-secondary-container rounded-lg p-3 text-sm"
        >
          {notice}
        </p>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
    </article>
  );
}

export function KnowledgeCasesSection({
  tenantId,
  canPublish,
}: {
  tenantId: string;
  canPublish: boolean;
}) {
  const query = useQuery(listKnowledgeCasesQuery, { tenantId });
  const items = (query.data ?? []) as CaseDraft[];

  return (
    <QueryBoundary
      isLoading={query.isLoading}
      error={query.error}
      onRetry={() => query.refetch()}
      loadingFallback={
        <div className="flex flex-col gap-2">
          <span className="sr-only">Carregando propostas…</span>
          <Skeleton className="h-24" />
        </div>
      }
    >
      <SectionCard
        title="Propostas de conversas"
        className="border-border bg-card dark:bg-card rounded-xl border p-5 shadow-elev-1"
        description="Uma conversa revisada só vira conhecimento depois que o administrador aprova. A análise já gravada não muda."
      >
        {items.length === 0 ? (
          <div className="border-border bg-surface-low/50 rounded-lg border border-dashed p-4">
            <EmptyState icon={MessagesSquare} title="Nenhuma proposta de conversa." />
          </div>
        ) : (
          <div className="flex min-w-0 flex-col gap-4">
            {items.map((item) => (
              <CaseCard
                key={item.id}
                tenantId={tenantId}
                item={item}
                canPublish={canPublish}
                onChanged={() => query.refetch()}
              />
            ))}
          </div>
        )}
      </SectionCard>
    </QueryBoundary>
  );
}
