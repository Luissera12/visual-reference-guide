import { useState } from "react";
import {
  AudioLines,
  Clock3,
  Cloud,
  FileText,
  FolderOpen,
  Image,
  Paperclip,
  ScanSearch,
  ShieldCheck,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";
import { getMedia, listMedia, useAction, useQuery } from "../wasp/mediaOperations";
import { AccessDeniedPage } from "../client/components/AccessDeniedPage";
import { PageFrame, PageLoading, PageNoTenant } from "../client/components/layout/PageFrame";
import { PageHeader } from "../client/components/layout/PageHeader";
import { EmptyState } from "../client/components/patterns/EmptyState";
import { FilterChip } from "../client/components/patterns/FilterChip";
import { QueryBoundary } from "../client/components/patterns/QueryBoundary";
import { SectionCard } from "../client/components/patterns/SectionCard";
import { Badge } from "../client/components/ui/badge";
import { Button } from "../client/components/ui/button";
import { Skeleton } from "../client/components/ui/skeleton";
import { useActiveTenant } from "../tenant/TenantProvider";

const KIND_LABEL: Record<string, string> = {
  AUDIO: "Áudio",
  IMAGE: "Imagem",
  PDF: "PDF",
  UNKNOWN: "Formato não reconhecido",
};

const ORIGIN_LABEL: Record<string, string> = {
  WHATSAPP: "WhatsApp",
  EDITORIAL: "Editorial",
};

const COVERAGE_LABEL: Record<string, string> = {
  FULL: "Cobertura completa da sessão",
  PARTIAL: "Cobertura parcial da sessão",
  NONE: "Sessão sem anexo processado",
};

const REASON_LABEL: Record<string, string> = {
  PROTECTED: "PDF protegido por senha. O texto não foi lido.",
  SCRIPT_IGNORED: "Conteúdo ativo ignorado. A extração ficou parcial.",
  CORRUPT: "Arquivo corrompido ou formato não reconhecido.",
  QUARANTINE: "Em quarentena. Não está disponível para leitura nem para processamento.",
  INFECTED: "Bloqueado pela verificação de vírus. Não foi processado.",
  SCAN_UNAVAILABLE: "Antivírus indisponível. O arquivo permanece em quarentena.",
  SCAN_TIMEOUT: "A verificação excedeu o tempo. O arquivo permanece em quarentena.",
  SCAN_ERROR: "A verificação falhou. O arquivo permanece em quarentena.",
  EXTERNAL_TIMEOUT: "O processamento externo excedeu o tempo. Não houve resultado.",
  EXTERNAL_RATE_LIMIT:
    "O processamento externo atingiu o limite de requisições. Não houve resultado.",
  EXTERNAL_INVALID: "O processamento externo devolveu uma resposta inválida. Não houve resultado.",
  SIZE_LIMIT: "Acima do limite de tamanho. Não foi processado.",
  PAGE_LIMIT: "Acima do limite de páginas. A extração ficou parcial.",
  DURATION_LIMIT: "Acima do limite de duração. A extração ficou parcial.",
  NO_TEXT: "Sem texto extraível.",
  OCR_FALLBACK:
    "O PDF não tinha texto selecionável. O texto veio do OCR do extrator local de teste.",
  EXTRACTOR_FAILED: "A extração falhou. O arquivo não foi marcado como processado.",
  EXTERNAL_UNAVAILABLE:
    "O processamento externo falhou. O arquivo permanece com a leitura local de teste.",
};

const EXTERNAL_STATUS_LABEL: Record<string, string> = {
  SUCCEEDED: "Processamento externo concluído.",
  PARTIAL: "Processamento externo parcial.",
  FAILED: "Processamento externo falhou.",
};

const expiresFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function readableExtract(value: string | null): string | null {
  if (!value) return value;
  try {
    const parsed = JSON.parse(value) as { text?: unknown };
    if (parsed && typeof parsed === "object" && "text" in parsed) {
      return typeof parsed.text === "string" && parsed.text.trim() ? parsed.text : null;
    }
  } catch {
    return value;
  }
  return value;
}

function formatBytes(value: number): string {
  if (value > 0 && value % 1_000_000 === 0) return `${value / 1_000_000} MB`;
  return `${new Intl.NumberFormat("pt-BR").format(value)} bytes`;
}

function stateLabel(item: {
  status: string;
  extractionStatus: string | null;
  reason: string | null;
}): string {
  if (item.status === "EXPIRED")
    return "Expirado. O binário não pode ser lido e o texto extraído não é exibido.";
  if (item.status === "PURGED")
    return "Binário removido. Transcrição e extração permanecem gravadas.";
  if (item.status === "QUARANTINE") {
    return item.reason && REASON_LABEL[item.reason]
      ? REASON_LABEL[item.reason]!
      : "Em quarentena. Sem verificação concluída, o arquivo não fica disponível.";
  }
  if (item.reason && REASON_LABEL[item.reason]) return REASON_LABEL[item.reason]!;
  if (item.status === "REJECTED") return "Recusado. Não foi processado.";
  if (item.extractionStatus === "FAILED") return "Falha na extração.";
  if (item.extractionStatus === "PARTIAL") return "Extração parcial.";
  if (item.extractionStatus === "SUCCEEDED") return "Extração local de teste concluída.";
  return "Sem extração registrada.";
}

function processingCopy(external: "off" | "gemini" | undefined): string {
  if (external === "gemini") {
    return "Os arquivos ficam em armazenamento privado. Esta tela não mostra link nem caminho. O arquivo só segue para leitura depois que o ClamAV o libera. O extrator local de teste fake-media-v1 grava a leitura de desenvolvimento. O Gemini está habilitado e só recebe áudio, imagem ou PDF já liberados.";
  }
  return "Os arquivos ficam em armazenamento privado. Esta tela não mostra link nem caminho. O arquivo só segue para leitura depois que o ClamAV o libera. A leitura gravada é do extrator local de teste fake-media-v1. O Gemini está no código e desativado. O envio só ocorre com MEDIA_EXTERNAL_PROCESSOR=gemini e MEDIA_GEMINI_API_KEY definidos juntos. A chave da análise de texto não autoriza esse envio.";
}

const MEDIA_KIND_ICON: Record<string, LucideIcon> = {
  AUDIO: AudioLines,
  IMAGE: Image,
  PDF: FileText,
};

export function MediaPage() {
  const { activeTenant, isLoading, hasPermission } = useActiveTenant();
  const canRead = Boolean(activeTenant && hasPermission("media:read"));
  const query = useQuery(
    listMedia,
    canRead && activeTenant ? { tenantId: activeTenant.id } : undefined,
    {
      enabled: canRead,
    },
  );
  const open = useAction(getMedia);
  const [kindFilter, setKindFilter] = useState("ALL");
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [textSource, setTextSource] = useState<"local-test" | "external" | null>(null);
  const [externalText, setExternalText] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (isLoading) return <PageLoading />;
  if (!activeTenant) return <PageNoTenant />;
  if (!hasPermission("media:read")) return <AccessDeniedPage />;

  const limits = query.data?.limits;
  const loaded = query.data?.items ?? [];
  const kinds = ["ALL", ...new Set(loaded.map((item) => item.kind))];
  const items = kindFilter === "ALL" ? loaded : loaded.filter((item) => item.kind === kindFilter);

  return (
    <PageFrame className="gap-5">
      <PageHeader title="Mídia" />
      <section
        aria-labelledby="media-processing-title"
        className="rounded-xl border border-border bg-surface-low p-4"
      >
        <div className="flex items-start gap-3">
          <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
            <ShieldCheck className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="media-processing-title" className="text-sm font-semibold">
              Armazenamento e processamento
            </h2>
            <p className="text-muted-foreground mt-1 max-w-4xl text-sm leading-relaxed text-pretty">
              {processingCopy(query.data?.processing.external)}
            </p>
          </div>
        </div>
        {limits && (
          <div className="mt-4 border-t border-border pt-4">
            <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
              Limites de desenvolvimento
            </p>
            <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-lg bg-card px-3 py-2">
                <dt className="text-muted-foreground text-xs">Tamanho máximo</dt>
                <dd className="mt-1 text-sm font-semibold">{formatBytes(limits.maxBytes)}</dd>
              </div>
              <div className="rounded-lg bg-card px-3 py-2">
                <dt className="text-muted-foreground text-xs">PDF</dt>
                <dd className="mt-1 text-sm font-semibold">{limits.maxPdfPages} páginas</dd>
              </div>
              <div className="rounded-lg bg-card px-3 py-2">
                <dt className="text-muted-foreground text-xs">Áudio</dt>
                <dd className="mt-1 text-sm font-semibold">{limits.maxAudioMinutes} minutos</dd>
              </div>
              <div className="rounded-lg bg-card px-3 py-2">
                <dt className="text-muted-foreground text-xs">Binário do WhatsApp</dt>
                <dd className="mt-1 text-sm font-semibold">
                  {limits.proposedBinaryDays} dias após o recebimento
                </dd>
              </div>
            </dl>
            <p className="text-muted-foreground mt-3 text-sm leading-relaxed text-pretty">
              Mídia editorial não entra nesse prazo. Transcrição e extração permanecem. Arquivo sem
              veredito limpo do ClamAV fica em quarentena e não é lido nem enviado ao Gemini.
            </p>
          </div>
        )}
      </section>
      {loaded.length > 0 && (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-medium">
            <SlidersHorizontal className="text-primary size-4" aria-hidden="true" />
            Tipo de arquivo
          </div>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filtrar por tipo de arquivo"
          >
            {kinds.map((kind) => (
              <FilterChip
                key={kind}
                type="button"
                pressed={kindFilter === kind}
                onClick={() => setKindFilter(kind)}
              >
                {kind === "ALL" ? "Todos" : (KIND_LABEL[kind] ?? kind)}
              </FilterChip>
            ))}
          </div>
        </div>
      )}
      <QueryBoundary
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        loadingFallback={
          <div className="space-y-3" aria-hidden="true">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        }
      >
        <div className="space-y-3">
          {loaded.length === 0 && (
            <div className="rounded-xl border border-dashed bg-card px-4 py-6">
              <EmptyState
                icon={FolderOpen}
                title="Nenhum áudio, imagem ou PDF."
                description="Mensagem de texto fica no Monitor."
              />
            </div>
          )}
          {loaded.length > 0 && items.length === 0 && (
            <div className="rounded-xl border border-dashed bg-card px-4 py-6">
              <EmptyState icon={FolderOpen} title="Nenhum anexo deste tipo." />
            </div>
          )}
          {items.length > 0 && (
            <SectionCard
              title="Arquivos"
              className="border border-border bg-surface-low p-3 sm:p-4 dark:bg-surface-low"
            >
              <ul className="space-y-3">
                {items.map((item) => {
                  const readable =
                    item.binaryAvailable &&
                    (item.extractionStatus === "SUCCEEDED" ||
                      item.reason === "SCRIPT_IGNORED" ||
                      item.externalStatus === "SUCCEEDED");
                  const blocked =
                    !item.binaryAvailable ||
                    item.status === "REJECTED" ||
                    item.status === "PURGED" ||
                    item.status === "EXPIRED" ||
                    item.status === "QUARANTINE";
                  const KindIcon = MEDIA_KIND_ICON[item.kind] ?? Paperclip;
                  return (
                    <li
                      key={item.id}
                      className="analysis-card rounded-xl border border-border bg-card p-4"
                    >
                      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
                            <KindIcon className="size-5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                              <h3 className="min-w-0 text-sm font-semibold break-words">
                                {item.filename}
                              </h3>
                              <div className="flex flex-wrap gap-1.5">
                                <Badge variant="outline">{KIND_LABEL[item.kind] ?? "Anexo"}</Badge>
                                <Badge variant="secondary">
                                  {ORIGIN_LABEL[item.origin] ?? item.origin}
                                </Badge>
                              </div>
                            </div>
                            <p className="text-muted-foreground mt-2 flex items-start gap-1.5 text-xs">
                              <Clock3 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                              <span>
                                {item.expiresAt
                                  ? `até ${expiresFormat.format(new Date(item.expiresAt))}, no horário de São Paulo`
                                  : "sem expiração de WhatsApp"}
                              </span>
                            </p>
                            <div className="mt-3 space-y-2">
                              <p className="w-fit max-w-full rounded-lg bg-surface-low px-3 py-2 text-sm text-pretty">
                                {stateLabel(item)}
                              </p>
                              {item.externalStatus && (
                                <p className="text-muted-foreground flex items-start gap-2 text-sm text-pretty">
                                  <Cloud className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                                  <span>
                                    {EXTERNAL_STATUS_LABEL[item.externalStatus] ??
                                      "Processamento externo registrado."}
                                  </span>
                                </p>
                              )}
                              {item.coverage && (
                                <p className="text-muted-foreground flex items-start gap-2 text-xs">
                                  <ScanSearch
                                    className="mt-0.5 size-3.5 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {COVERAGE_LABEL[item.coverage] ??
                                      "Cobertura da sessão indisponível."}
                                  </span>
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-start md:justify-end">
                          {readable ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="w-full sm:w-auto"
                              onClick={() => {
                                setOpenedId(item.id);
                                setText(null);
                                setTextSource(null);
                                setExternalText(null);
                                setNotice(null);
                                void open({ tenantId: activeTenant.id, attachmentId: item.id })
                                  .then((result) => {
                                    if (!result.binaryAvailable || result.publicUrl) {
                                      setNotice(
                                        "Arquivo expirado ou indisponível. O texto extraído não é exibido.",
                                      );
                                      return;
                                    }
                                    setText(readableExtract(result.text));
                                    setTextSource(result.textSource);
                                    setExternalText(
                                      result.textSource === "external"
                                        ? null
                                        : readableExtract(result.externalText),
                                    );
                                    if (!result.text && !result.externalText)
                                      setNotice(stateLabel(item));
                                  })
                                  .catch((error: unknown) => {
                                    setNotice(
                                      error instanceof Error ? error.message : "Acesso negado.",
                                    );
                                  });
                              }}
                            >
                              <FileText aria-hidden="true" />
                              Ver texto extraído
                            </Button>
                          ) : (
                            <p className="text-muted-foreground text-sm md:text-right">
                              {blocked ? "Indisponível para leitura" : "Sem texto para exibir"}
                            </p>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </SectionCard>
          )}
        </div>
      </QueryBoundary>
      {text && (
        <SectionCard
          title={
            textSource === "external"
              ? "Texto do processamento externo"
              : "Texto do extrator local de teste"
          }
          className="border border-border bg-card dark:bg-card"
        >
          <div aria-live="polite">
            <p className="text-muted-foreground text-xs text-pretty">
              {textSource === "external"
                ? "Produzido pelo Gemini com a configuração exclusiva de mídia."
                : "Produzido por fake-media-v1, extrator local de teste. Este texto não é serviço de produção."}
            </p>
            <pre className="mt-3 overflow-auto rounded-lg border border-border bg-background p-4 text-sm break-words whitespace-pre-wrap">
              {text}
            </pre>
          </div>
        </SectionCard>
      )}
      {externalText && (
        <SectionCard
          title="Texto do processamento externo"
          className="border border-border bg-card dark:bg-card"
        >
          <div aria-live="polite">
            <p className="text-muted-foreground text-xs text-pretty">
              Produzido pelo Gemini. A leitura local de teste continua registrada à parte.
            </p>
            <pre className="mt-3 overflow-auto rounded-lg border border-border bg-background p-4 text-sm break-words whitespace-pre-wrap">
              {externalText}
            </pre>
          </div>
        </SectionCard>
      )}
      {notice && openedId && (
        <p
          role="status"
          className="rounded-xl border border-border bg-surface-low px-4 py-3 text-sm"
        >
          {notice}
        </p>
      )}
    </PageFrame>
  );
}
