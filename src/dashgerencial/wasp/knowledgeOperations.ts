// Prévia visual sem conexão com o Wasp: nenhuma versão ou proposta é inventada.
import { useCallback } from "react";

type TenantArgs = { tenantId: string };
export type KnowledgeDraft = {
  instructions: string;
  criteria: Array<{ id: string; label: string; weight: number }>;
};
export type KnowledgeCase = {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  title: string;
  body: string;
  serviceSessionId: string;
  createdAt: string;
  decidedAt: string | null;
  decisionNote: string | null;
  knowledgeVersion: number | null;
  events: Array<{ action: string; note: string | null; createdAt: string }>;
};
function previewQuery<Args, Data>(read: (args: Args) => Data) {
  return Object.assign(async (args: Args): Promise<Data> => read(args), { read });
}
export const getActiveRubric = previewQuery(
  (
    _args: TenantArgs,
  ): {
    published: (KnowledgeDraft & { version: number }) | null;
    draft: KnowledgeDraft | null;
  } => ({ published: null, draft: null }),
);
export const listKnowledgeCasesQuery = previewQuery((_args: TenantArgs): KnowledgeCase[] => []);
export function useQuery<Args, Data>(
  query: { read: (args: Args) => Data },
  args: Args | undefined,
  options?: { enabled?: boolean },
) {
  const data = args !== undefined && options?.enabled !== false ? query.read(args) : undefined;
  const refetch = useCallback(async () => data, [data]);
  return { data, isLoading: false, error: null as Error | null, refetch };
}
async function unavailable(): Promise<never> {
  throw new Error(
    "Prévia visual: salvar, publicar e decidir propostas dependem do DashGerencial real e não são realizados aqui.",
  );
}
export const saveKnowledgeDraft = (_args: TenantArgs & KnowledgeDraft) => unavailable();
export const publishKnowledgeVersion = (_args: TenantArgs): Promise<{ version: number }> =>
  unavailable();
export const decideKnowledgeCaseAction = (
  _args: TenantArgs & { draftId: string; decision: "APPROVE" | "REJECT"; note: string | undefined },
): Promise<{ already: boolean }> => unavailable();
export function useAction<Args, Result>(action: (args: Args) => Promise<Result>) {
  return action;
}
