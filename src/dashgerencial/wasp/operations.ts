// Substituto somente para a pré-visualização: no DashGerencial estas operações vêm do Wasp.
import { useCallback, useState } from "react";
import { sampleAnalyses, type AnalysisRun } from "./sampleData";

type TenantArgs = { tenantId: string };
type Coverage = { total: number; trialBlocked: boolean; pendingSessions: number };

export async function listAnalyses(_args: TenantArgs): Promise<AnalysisRun[]> {
  return sampleAnalyses;
}

export async function getAnalysisCoverage(_args: TenantArgs): Promise<Coverage> {
  return { total: sampleAnalyses.length, trialBlocked: false, pendingSessions: 0 };
}

export async function requestReanalysis(_args: TenantArgs & { serviceSessionId: string }) {
  await new Promise((resolve) => setTimeout(resolve, 600));
}

export function useQuery<Args, Data>(
  queryFn: (args: Args) => Promise<Data>,
  args: Args | undefined,
  _options?: { enabled?: boolean },
) {
  const [data, setData] = useState<Data | undefined>(() => {
    if (queryFn === (listAnalyses as unknown)) return sampleAnalyses as Data;
    if (queryFn === (getAnalysisCoverage as unknown)) {
      return { total: sampleAnalyses.length, trialBlocked: false, pendingSessions: 0 } as Data;
    }
    return undefined;
  });
  const refetch = useCallback(async () => {
    if (args !== undefined) setData(await queryFn(args));
  }, [queryFn, args]);
  return { data, isLoading: false, error: null as Error | null, refetch };
}

export function useAction<Args, Result>(action: (args: Args) => Promise<Result>) {
  return action;
}
