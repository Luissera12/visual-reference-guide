// Prévia visual sem conexão com o Wasp: nenhuma exclusão é inventada.
import { useCallback } from "react";

type TenantArgs = { tenantId: string };
export type ExclusionRule = {
  id: string;
  kind: "CONTACT" | "GROUP";
  originId: string;
  reason: string | null;
  active: boolean;
};

function previewQuery<Args, Data>(read: (args: Args) => Data) {
  return Object.assign(async (args: Args): Promise<Data> => read(args), { read });
}

export const listExclusions = previewQuery((_args: TenantArgs): ExclusionRule[] => []);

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

export const addExclusion = (
  _args: TenantArgs & { originId: string; kind: "CONTACT" | "GROUP"; reason: string },
) => unavailable();
export const removeExclusion = (_args: TenantArgs & { ruleId: string }) => unavailable();

export function useAction<Args, Result>(action: (args: Args) => Promise<Result>) {
  return action;
}
