import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ExclusionRule } from "../wasp/exclusionOperations";
import { ExclusionsPage } from "./ExclusionsPage";

const state = vi.hoisted(() => ({
  canRead: true,
  canManage: true,
  rules: [] as ExclusionRule[],
  add: vi.fn(async () => undefined),
  remove: vi.fn(async () => undefined),
  refetch: vi.fn(async () => undefined),
}));

vi.mock("../tenant/TenantProvider", () => ({
  useActiveTenant: () => ({
    activeTenant: { id: "empresa-teste" },
    isLoading: false,
    hasPermission: (permission: string) =>
      permission === "exclusion:read" ? state.canRead : state.canManage,
  }),
}));

vi.mock("../wasp/exclusionOperations", async (importOriginal) => {
  const original = await importOriginal<typeof import("../wasp/exclusionOperations")>();
  return {
    ...original,
    useQuery: () => ({
      data: state.rules,
      isLoading: false,
      error: null,
      refetch: state.refetch,
    }),
    useAction: (action: unknown) => (action === original.addExclusion ? state.add : state.remove),
  };
});

afterEach(() => {
  cleanup();
  state.canRead = true;
  state.canManage = true;
  state.rules = [];
  vi.clearAllMocks();
});

describe("Preservação de Exclusões", () => {
  it("apresenta o estado vazio sem inventar registros", () => {
    render(<ExclusionsPage />);
    expect(screen.getByRole("heading", { name: "Nova exclusão" })).toBeInTheDocument();
    expect(screen.getByLabelText("ID de origem")).toBeInTheDocument();
    expect(screen.getByLabelText("Tipo")).toBeInTheDocument();
    expect(screen.getByLabelText("Motivo")).toBeInTheDocument();
    expect(screen.getByText("Nenhuma exclusão cadastrada")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remover" })).not.toBeInTheDocument();
  });

  it("mantém os dados e a remoção de uma regra ativa", async () => {
    state.rules = [
      {
        id: "regra-contato",
        kind: "CONTACT",
        originId: "origem-contato-teste",
        reason: "Motivo de teste",
        active: true,
      },
      {
        id: "regra-grupo",
        kind: "GROUP",
        originId: "origem-grupo-teste",
        reason: null,
        active: false,
      },
    ];
    render(<ExclusionsPage />);
    const activeRule = screen.getByText("origem-contato-teste").closest("li");
    const removedRule = screen.getByText("origem-grupo-teste").closest("li");
    if (!activeRule || !removedRule) throw new Error("Registros de teste não renderizados.");
    expect(within(activeRule).getByText("Contato")).toBeInTheDocument();
    expect(within(activeRule).getByText("Motivo de teste")).toBeInTheDocument();
    expect(within(removedRule).getByText("Grupo")).toBeInTheDocument();
    expect(within(removedRule).getByText("Removida")).toBeInTheDocument();
    expect(within(removedRule).queryByRole("button", { name: "Remover" })).not.toBeInTheDocument();
    fireEvent.click(within(activeRule).getByRole("button", { name: "Remover" }));
    await waitFor(() =>
      expect(state.remove).toHaveBeenCalledWith({
        tenantId: "empresa-teste",
        ruleId: "regra-contato",
      }),
    );
    expect(state.refetch).toHaveBeenCalledTimes(1);
  });

  it("preserva o cadastro, a limpeza dos campos e a atualização da consulta", async () => {
    render(<ExclusionsPage />);
    fireEvent.change(screen.getByLabelText("ID de origem"), {
      target: { value: "  origem-teste  " },
    });
    fireEvent.change(screen.getByLabelText("Motivo"), {
      target: { value: "Motivo de cadastro" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Adicionar exclusão" }));
    await waitFor(() =>
      expect(state.add).toHaveBeenCalledWith({
        tenantId: "empresa-teste",
        originId: "origem-teste",
        kind: "CONTACT",
        reason: "Motivo de cadastro",
      }),
    );
    expect(screen.getByLabelText("ID de origem")).toHaveValue("");
    expect(screen.getByLabelText("Motivo")).toHaveValue("");
    expect(state.refetch).toHaveBeenCalledTimes(1);
  });

  it("preserva as permissões de leitura e gerenciamento", () => {
    state.canManage = false;
    const { rerender } = render(<ExclusionsPage />);
    expect(screen.queryByRole("heading", { name: "Nova exclusão" })).not.toBeInTheDocument();
    state.canRead = false;
    rerender(<ExclusionsPage />);
    expect(screen.getByRole("heading", { name: "Acesso negado" })).toBeInTheDocument();
  });
});
