import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { routes } from "../wasp/landingRouter";
import { LandingPage } from "./LandingPage";

const authState = vi.hoisted(() => ({ user: null as { id: string } | null }));

vi.mock("../wasp/auth", () => ({
  useAuth: () => ({ data: authState.user, isLoading: false }),
}));

describe("LandingPage", () => {
  beforeEach(() => {
    authState.user = { id: "previa" };
  });

  it("mantém o painel como destino principal para o usuário conectado", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("heading", { name: "Dashboard Chats + IA", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para o painel" })).toHaveAttribute(
      "href",
      routes.DashboardRoute.to,
    );
    expect(screen.queryByRole("link", { name: "Criar conta" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Entrar" })).not.toBeInTheDocument();
  });

  it("mantém cadastro e entrada como destinos para o visitante", () => {
    authState.user = null;
    render(<LandingPage />);

    expect(screen.getByRole("link", { name: "Criar conta" })).toHaveAttribute(
      "href",
      routes.SignupRoute.to,
    );
    expect(screen.getByRole("link", { name: "Entrar" })).toHaveAttribute(
      "href",
      routes.LoginRoute.to,
    );
    expect(screen.queryByRole("link", { name: "Ir para o painel" })).not.toBeInTheDocument();
  });

  it("mantém os três cards e seus textos originais", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("heading", { name: "Conversas reunidas", level: 3 }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Análise com IA", level: 3 })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Indicadores do time", level: 3 }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Concentre os atendimentos de WhatsApp por empresa e por vendedor em um único lugar.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Avalie qualidade, objeções e sinais de venda a partir de critérios definidos por você.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Acompanhe desempenho, funil e alertas com números que batem com o detalhe.",
      ),
    ).toBeInTheDocument();
  });
});
