// Prévia visual sem conexão com o Wasp: nenhum arquivo, limite ou configuração é inventado.
import { useCallback } from "react";

type TenantArgs = { tenantId: string };
export type MediaItem = {
  id: string;
  filename: string;
  kind: string;
  origin: string;
  expiresAt: string | null;
  binaryAvailable: boolean;
  status: string;
  extractionStatus: string | null;
  reason: string | null;
  externalStatus: string | null;
  coverage: string | null;
};
export type MediaList = {
  items: MediaItem[];
  processing: { external: "off" | "gemini" };
  limits?: {
    maxBytes: number;
    maxPdfPages: number;
    maxAudioMinutes: number;
    proposedBinaryDays: number;
  };
};
export type MediaTextResult = {
  binaryAvailable: boolean;
  publicUrl: string | null;
  text: string | null;
  textSource: "local-test" | "external" | null;
  externalText: string | null;
};
function previewQuery<Args, Data>(read: (args: Args) => Data) {
  return Object.assign(async (args: Args): Promise<Data> => read(args), { read });
}
export const listMedia = previewQuery((_args: TenantArgs): MediaList | undefined => undefined);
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
    "Prévia visual: a leitura de textos depende do DashGerencial real e não é realizada aqui.",
  );
}
export const getMedia = (_args: TenantArgs & { attachmentId: string }): Promise<MediaTextResult> =>
  unavailable();
export function useAction<Args, Result>(action: (args: Args) => Promise<Result>) {
  return action;
}
