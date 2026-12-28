import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MediaItem, MediaList } from "../wasp/mediaOperations";
import { MediaPage } from "./MediaPage";

const state = vi.hoisted(() => ({
  canRead: true,
  data: undefined as MediaList | undefined,
  open: vi.fn(),
}));

vi.mock("../tenant/TenantProvider", () => ({
  useActiveTenant: () => ({
    activeTenant: { id: "empresa-teste" },
    isLoading: false,
    hasPermission: () => state.canRead,
  }),
}));

vi.mock("../wasp/mediaOperations", async (importOriginal) => {
  const original = await importOriginal<typeof import("../wasp/mediaOperations")>();
  return {
    ...original,
    useQuery: () => ({
      data: state.data,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    }),
    useAction: () => state.open,
  };
});

const image: MediaItem = {
  id: "midia-imagem-teste",
  filename: "imagem-teste.jpg",
  kind: "IMAGE",
  origin: "WHATSAPP",
  expiresAt: "2027-01-12T18:58:00.000Z",
  binaryAvailable: true,
  status: "AVAILABLE",
  extractionStatus: "SUCCEEDED",
  reason: null,
  externalStatus: "SUCCEEDED",
  coverage: "PARTIAL",
};

const audio: MediaItem = {
  id: "midia-audio-teste",
  filename: "audio-teste.ogg",
  kind: "AUDIO",
  origin: "WHATSAPP",
  expiresAt: null,
  binaryAvailable: true,
  status: "AVAILABLE",
  extractionStatus: null,
  reason: null,
  externalStatus: null,
  coverage: "FULL",
};

afterEach(() => {
  cleanup();
  state.canRead = true;
  state.data = undefined;
  state.open.mockReset();
});

describe("Preservação de Mídia", () => {
  it("apresenta o estado vazio sem inventar arquivos ou limites", () => {
    render(<MediaPage />);
    expect(screen.getByRole("heading", { name: "Mídia" })).toBeInTheDocument();
    expect(screen.getByText("Nenhum áudio, imagem ou PDF.")).toBeInTheDocument();
    expect(screen.getByText("Mensagem de texto fica no Monitor.")).toBeInTheDocument();
    expect(
      screen.queryByRole("group", { name: "Filtrar por tipo de arquivo" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Limites de desenvolvimento")).not.toBeInTheDocument();
  });

  it("mantém os filtros e as informações de cada registro", () => {
    state.data = { items: [image, audio], processing: { external: "off" } };
    render(<MediaPage />);
    expect(screen.getByText("imagem-teste.jpg")).toBeInTheDocument();
    expect(screen.getByText("Processamento externo concluído.")).toBeInTheDocument();
    expect(screen.getByText("Cobertura parcial da sessão")).toBeInTheDocument();
    expect(screen.getByText("sem expiração de WhatsApp")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Áudio" }));
    expect(screen.queryByText("imagem-teste.jpg")).not.toBeInTheDocument();
    expect(screen.getByText("audio-teste.ogg")).toBeInTheDocument();
    expect(screen.getByText("Sem texto para exibir")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Todos" }));
    expect(screen.getByText("imagem-teste.jpg")).toBeInTheDocument();
  });

  it("apresenta os limites originais sem alterar seus valores", () => {
    state.data = {
      items: [],
      processing: { external: "gemini" },
      limits: { maxBytes: 5_000_000, maxPdfPages: 20, maxAudioMinutes: 15, proposedBinaryDays: 15 },
    };
    render(<MediaPage />);
    expect(screen.getByText("5 MB")).toBeInTheDocument();
    expect(screen.getByText("20 páginas")).toBeInTheDocument();
    expect(screen.getByText("15 minutos")).toBeInTheDocument();
    expect(screen.getByText("15 dias após o recebimento")).toBeInTheDocument();
    expect(screen.getByText(/Mídia editorial não entra nesse prazo/)).toBeInTheDocument();
  });

  it("preserva a leitura e a separação dos textos local e externo", async () => {
    state.data = { items: [image], processing: { external: "gemini" } };
    state.open.mockResolvedValue({
      binaryAvailable: true,
      publicUrl: null,
      text: '{"text":"Texto local de teste"}',
      textSource: "local-test",
      externalText: "Texto externo de teste",
    });
    render(<MediaPage />);
    fireEvent.click(screen.getByRole("button", { name: "Ver texto extraído" }));
    await waitFor(() =>
      expect(state.open).toHaveBeenCalledWith({
        tenantId: "empresa-teste",
        attachmentId: "midia-imagem-teste",
      }),
    );
    expect(await screen.findByText("Texto local de teste")).toBeInTheDocument();
    expect(screen.getByText("Texto externo de teste")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Texto do extrator local de teste" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Texto do processamento externo" }),
    ).toBeInTheDocument();
  });

  it("mantém arquivos bloqueados sem ação de leitura", () => {
    state.data = {
      items: [{ ...image, status: "QUARANTINE", binaryAvailable: false, reason: "QUARANTINE" }],
      processing: { external: "off" },
    };
    render(<MediaPage />);
    const record = screen.getByText("imagem-teste.jpg").closest("li");
    if (!record) throw new Error("Registro de teste não renderizado.");
    expect(within(record).getByText(/Em quarentena/)).toBeInTheDocument();
    expect(within(record).getByText("Indisponível para leitura")).toBeInTheDocument();
    expect(
      within(record).queryByRole("button", { name: "Ver texto extraído" }),
    ).not.toBeInTheDocument();
  });

  it("preserva a permissão de leitura", () => {
    state.canRead = false;
    render(<MediaPage />);
    expect(screen.getByRole("heading", { name: "Acesso negado" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Mídia" })).not.toBeInTheDocument();
  });
});
