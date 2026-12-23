import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { KnowledgeCase, KnowledgeDraft } from "../wasp/knowledgeOperations";
import { KnowledgePage } from "./KnowledgePage";
import { FUNNEL_CRITERIA } from "./criteria";

const state = vi.hoisted(() => ({
  denied: [] as string[],
  rubric: { published: null, draft: null } as {
    published: (KnowledgeDraft & { version: number }) | null;
    draft: KnowledgeDraft | null;
  },
  cases: [] as KnowledgeCase[],
  save: vi.fn(async (_args: unknown) => undefined),
  publish: vi.fn(async (_args: unknown) => ({ version: 3 })),
  decide: vi.fn(async (_args: unknown) => ({ already: false })),
  refetch: vi.fn(async () => undefined),
}));
vi.mock("../tenant/TenantProvider", () => ({
  useActiveTenant: () => ({
    activeTenant: { id: "empresa-teste" },
    isLoading: false,
    hasPermission: (permission: string) => !state.denied.includes(permission),
  }),
}));
vi.mock("../wasp/knowledgeOperations", async (importOriginal) => {
  const original = await importOriginal<typeof import("../wasp/knowledgeOperations")>();
  return {
    ...original,
    useQuery: (query: unknown) => ({
      data: query === original.getActiveRubric ? state.rubric : state.cases,
      error: null,
      isLoading: false,
      refetch: state.refetch,
    }),
    useAction: (action: unknown) =>
      action === original.saveKnowledgeDraft
        ? state.save
        : action === original.publishKnowledgeVersion
          ? state.publish
          : state.decide,
  };
});
afterEach(() => {
  cleanup();
  state.denied = [];
  state.rubric = { published: null, draft: null };
  state.cases = [];
  vi.clearAllMocks();
});
function proposal(status: KnowledgeCase["status"] = "PENDING"): KnowledgeCase {
  return {
    id: "proposta-teste",
    status,
    title: "Proposta exclusiva de teste",
    body: "Texto revisado de teste",
    serviceSessionId: "sessao-teste",
    createdAt: "2026-12-23T12:00:00.000Z",
    decidedAt: null,
    decisionNote: null,
    knowledgeVersion: status === "APPROVED" ? 2 : null,
    events: [
      { action: "CREATED", createdAt: "2026-12-23T12:00:00.000Z", note: "Histórico de teste" },
    ],
  };
}
describe("Preservação de Conhecimento", () => {
  it("mantém os pesos iniciais originais e os estados vazios", () => {
    render(<KnowledgePage />);
    expect(
      screen.getByText("Nenhuma versão publicada. Sem ela, a análise fica sem configuração."),
    ).toBeInTheDocument();
    expect(screen.getByText("Nenhuma proposta de conversa.")).toBeInTheDocument();
    for (const criterion of FUNNEL_CRITERIA)
      expect(screen.getByLabelText(criterion.label)).toHaveValue(String(criterion.weight));
  });
  it("preserva versões, instruções e pesos já existentes", () => {
    state.rubric = {
      published: {
        version: 2,
        instructions: "Instruções publicadas de teste",
        criteria: FUNNEL_CRITERIA,
      },
      draft: {
        instructions: "Instruções do rascunho de teste",
        criteria: FUNNEL_CRITERIA.map((c) => ({ ...c, weight: 20 })),
      },
    };
    render(<KnowledgePage />);
    expect(screen.getByRole("heading", { name: "Versão 2" })).toBeInTheDocument();
    expect(screen.getByText("Instruções publicadas de teste")).toBeInTheDocument();
    expect(screen.getByLabelText("Instruções do rascunho")).toHaveValue(
      "Instruções do rascunho de teste",
    );
    expect(screen.getByLabelText("Proposta e negociação")).toHaveValue("20");
  });
  it("salva o texto e os critérios com o mesmo payload", async () => {
    render(<KnowledgePage />);
    fireEvent.change(screen.getByLabelText("Instruções do rascunho"), {
      target: { value: "Texto de teste" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar rascunho" }));
    await waitFor(() =>
      expect(state.save).toHaveBeenCalledWith({
        tenantId: "empresa-teste",
        instructions: "Texto de teste",
        criteria: FUNNEL_CRITERIA,
      }),
    );
    expect(state.publish).not.toHaveBeenCalled();
    expect(await screen.findByText("Rascunho salvo.")).toBeInTheDocument();
    expect(state.refetch).toHaveBeenCalledTimes(1);
  });
  it("salva antes de publicar e atualiza a versão", async () => {
    render(<KnowledgePage />);
    fireEvent.click(screen.getByRole("button", { name: "Publicar versão" }));
    expect(await screen.findByText("Versão 3 publicada.")).toBeInTheDocument();
    expect(state.publish).toHaveBeenCalledWith({ tenantId: "empresa-teste" });
    expect(state.save.mock.invocationCallOrder[0]).toBeLessThan(
      state.publish.mock.invocationCallOrder[0]!,
    );
    expect(state.refetch).toHaveBeenCalledTimes(1);
  });
  it.each(["0", "-1", "101", "abc"])(
    "rejeita peso inválido %s sem salvar ou publicar",
    async (value) => {
      render(<KnowledgePage />);
      fireEvent.change(screen.getByLabelText("Qualificação da necessidade"), { target: { value } });
      fireEvent.click(screen.getByRole("button", { name: "Publicar versão" }));
      expect(await screen.findByText("Peso da rubrica inválido.")).toBeInTheDocument();
      expect(state.save).not.toHaveBeenCalled();
      expect(state.publish).not.toHaveBeenCalled();
    },
  );
  it("mantém a exigência de soma 100", async () => {
    render(<KnowledgePage />);
    fireEvent.change(screen.getByLabelText("Qualificação da necessidade"), {
      target: { value: "21" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar rascunho" }));
    expect(await screen.findByText("Os pesos da rubrica precisam somar 100.")).toBeInTheDocument();
    expect(state.save).not.toHaveBeenCalled();
  });
  it("aprova a proposta com o mesmo destino e payload", async () => {
    state.cases = [proposal()];
    render(<KnowledgePage />);
    expect(screen.getByRole("link", { name: "Abrir a revisão" })).toHaveAttribute(
      "href",
      "#/revisoes?sessao=sessao-teste",
    );
    expect(screen.getByText(/Histórico de teste/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Aprovar e publicar" }));
    expect(
      await screen.findByText(
        "Proposta publicada. As análises já gravadas permanecem na versão anterior.",
      ),
    ).toBeInTheDocument();
    expect(state.decide).toHaveBeenCalledWith({
      tenantId: "empresa-teste",
      draftId: "proposta-teste",
      decision: "APPROVE",
      note: undefined,
    });
    expect(state.refetch).toHaveBeenCalledTimes(1);
  });
  it("exige motivo para rejeitar, mantendo o limite e a remoção dos espaços", async () => {
    state.cases = [proposal()];
    render(<KnowledgePage />);
    const reason = screen.getByLabelText("Motivo da rejeição");
    expect(reason).toHaveAttribute("maxlength", "500");
    fireEvent.change(reason, { target: { value: "ab" } });
    fireEvent.click(screen.getByRole("button", { name: "Rejeitar" }));
    expect(
      await screen.findByText("Informe o motivo da rejeição, de 3 a 500 caracteres."),
    ).toBeInTheDocument();
    expect(state.decide).not.toHaveBeenCalled();
    fireEvent.change(reason, { target: { value: "  Motivo de teste  " } });
    fireEvent.click(screen.getByRole("button", { name: "Rejeitar" }));
    expect(
      await screen.findByText("Proposta rejeitada. Nenhuma versão foi publicada."),
    ).toBeInTheDocument();
    expect(state.decide).toHaveBeenCalledWith({
      tenantId: "empresa-teste",
      draftId: "proposta-teste",
      decision: "REJECT",
      note: "Motivo de teste",
    });
  });
  it.each(["APPROVED", "REJECTED"] as const)(
    "não oferece nova decisão para proposta %s",
    (status) => {
      state.cases = [proposal(status)];
      render(<KnowledgePage />);
      const card = screen
        .getByRole("heading", { name: "Proposta exclusiva de teste" })
        .closest("article");
      if (!card) throw new Error("Card não encontrado");
      expect(
        within(card).getByText(status === "APPROVED" ? "Publicada" : "Rejeitada"),
      ).toBeInTheDocument();
      expect(within(card).queryByRole("button")).not.toBeInTheDocument();
    },
  );
  it("mantém as permissões de edição, publicação e leitura", () => {
    state.cases = [proposal()];
    state.denied = ["knowledge:publish"];
    const { rerender } = render(<KnowledgePage />);
    expect(screen.queryByRole("button", { name: "Publicar versão" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Aprovar e publicar" })).not.toBeInTheDocument();
    state.denied.push("knowledge:draft");
    rerender(<KnowledgePage />);
    expect(screen.queryByLabelText("Instruções do rascunho")).not.toBeInTheDocument();
    state.denied.push("knowledge:read");
    rerender(<KnowledgePage />);
    expect(screen.getByRole("heading", { name: "Acesso negado" })).toBeInTheDocument();
  });
});
