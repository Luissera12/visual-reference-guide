import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AlertsPage } from "./AlertsPage";

const state = vi.hoisted(() => ({
  status: "PENDING",
  type: "SALE_REVIEW",
  allowed: true,
  update: vi.fn(async () => undefined),
  queries: vi.fn(),
}));
vi.mock("../tenant/TenantProvider", () => ({
  useActiveTenant: () => ({
    activeTenant: { id: "teste" },
    isLoading: false,
    hasPermission: () => state.allowed,
  }),
}));
vi.mock("../wasp/alertOperations", async (importOriginal) => {
  const original = await importOriginal<typeof import("../wasp/alertOperations")>();
  return {
    ...original,
    updateAlertStatus: state.update,
    useQuery: (query: unknown, args: unknown) => {
      if (query !== original.listAlertPage)
        return { data: undefined, isLoading: false, error: null, refetch: vi.fn() };
      state.queries(args);
      return {
        data: {
          items: [
            {
              id: "teste-alerta",
              type: state.type,
              status: state.status,
              contactName: "Contato de teste",
              title: "Ocorrência de teste",
              assigneeUserId: null,
              assigneeLabel: null,
              createdAt: "2026-12-22T12:00:00Z",
              entityId: "sessao-teste",
              elapsedMs: 120000,
              deadlineMinutes: 1,
              paused: true,
            },
          ],
          total: 1,
          page: 1,
          pageCount: 1,
        },
        isLoading: false,
        error: null,
        refetch: vi.fn(async () => undefined),
      };
    },
  };
});
afterEach(() => {
  cleanup();
  state.status = "PENDING";
  state.type = "SALE_REVIEW";
  state.allowed = true;
  vi.clearAllMocks();
});
describe("Preservação de Alertas", () => {
  it("encaminha os filtros existentes para a mesma consulta", () => {
    render(<AlertsPage />);
    fireEvent.click(
      within(screen.getByRole("group", { name: "Filtrar por estado" })).getByRole("button", {
        name: "Resolvidos",
      }),
    );
    fireEvent.click(
      within(screen.getByRole("group", { name: "Filtrar por tipo" })).getByRole("button", {
        name: "Reclamação",
      }),
    );
    expect(state.queries).toHaveBeenLastCalledWith({
      tenantId: "teste",
      page: 1,
      status: "RESOLVED",
      type: "COMPLAINT",
      assignee: "ALL",
    });
  });
  it("preserva revisão, pausa, prazos e a ação de resolver", async () => {
    render(<AlertsPage />);
    expect(screen.getByRole("link", { name: "Revisar" })).toHaveAttribute(
      "href",
      "#/revisoes?sessao=sessao-teste",
    );
    expect(screen.getByText("SLA pausado")).toBeInTheDocument();
    expect(screen.getByText("2 min contados · prazo 1 min")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Resolver" }));
    await waitFor(() =>
      expect(state.update).toHaveBeenCalledWith({
        tenantId: "teste",
        alertId: "teste-alerta",
        status: "RESOLVED",
      }),
    );
    expect(await screen.findByText("Alerta resolvido.")).toBeInTheDocument();
  });
  it("não oferece mudança de situação em alertas resolvidos", () => {
    state.status = "RESOLVED";
    state.type = "COMPLAINT";
    render(<AlertsPage />);
    expect(screen.queryByRole("button", { name: "Resolver" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Revisar" })).not.toBeInTheDocument();
  });
  it("preserva a restrição de leitura", () => {
    state.allowed = false;
    render(<AlertsPage />);
    expect(screen.getByRole("heading", { name: "Acesso negado" })).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Filtrar por tipo" })).not.toBeInTheDocument();
  });
});
