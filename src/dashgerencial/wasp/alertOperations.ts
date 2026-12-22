// Prévia visual sem conexão com o Wasp: nenhuma ocorrência ou configuração é inventada.
import { useCallback } from "react";
import type { IndicatorDraft } from "./alertContracts";

type TenantArgs = { tenantId: string };
export type AlertRow = {
  id: string;
  type: string;
  status: string;
  contactName: string | null;
  title: string;
  assigneeUserId: string | null;
  assigneeLabel: string | null;
  createdAt: string;
  entityId: string;
  elapsedMs: number | null;
  deadlineMinutes: number | null;
  paused: boolean;
};
type Member = { userId: string | null; email: string | null; deactivated: boolean };
type Desk = {
  notice: { emailEnabled: boolean; whatsappEnabled: boolean; enabledTypes: string[] } | null;
  duties: { type: string; userId: string | null }[];
  recipients: { id: string; channel: string; address: string; active: boolean }[];
};
function previewQuery<Args, Data>(read: (args: Args) => Data) {
  return Object.assign(async (args: Args): Promise<Data> => read(args), { read });
}
export const listAlertPage = previewQuery(
  (args: TenantArgs & { page: number; status: string; type: string; assignee: string }) => ({
    items: [] as AlertRow[],
    total: 0,
    page: args.page,
    pageCount: 1,
  }),
);
export const listMembers = previewQuery((_args: TenantArgs): Member[] => []);
export const getIndicatorPolicy = previewQuery(
  (_args: TenantArgs): (IndicatorDraft & { revision: number }) | undefined => undefined,
);
export const getAlertDesk = previewQuery((_args: TenantArgs): Desk | undefined => undefined);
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
    "Prévia visual: as gravações dependem do DashGerencial real e não são realizadas aqui.",
  );
}
export const saveIndicatorPolicy = (
  _args: TenantArgs & { expectedRevision: number; draft: IndicatorDraft },
) => unavailable();
export const saveAlertOwner = (_args: TenantArgs & { type: string; userId: string | null }) =>
  unavailable();
export const saveAlertNotice = (
  _args: TenantArgs & { emailEnabled: boolean; whatsappEnabled: boolean; enabledTypes: string[] },
) => unavailable();
export const saveAlertRecipient = (
  _args: TenantArgs & { channel: "EMAIL" | "WHATSAPP"; address: string; active: boolean },
) => unavailable();
export const updateAlertStatus = (_args: TenantArgs & { alertId: string; status: string }) =>
  unavailable();
export const assignAlert = (_args: TenantArgs & { alertId: string; assigneeUserId: string }) =>
  unavailable();
export function useAction<Args, Result>(action: (args: Args) => Promise<Result>) {
  return action;
}
