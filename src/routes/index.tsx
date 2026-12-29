import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown, Menu, Moon, Sun, UserRound, X } from "lucide-react";
import { useEffect, useState } from "react";

import { PublicLegalFooter } from "../dashgerencial/client/components/PublicLegalFooter";
import logo from "../dashgerencial/client/static/logo.svg";
import { LandingPage } from "../dashgerencial/landing-page/LandingPage";
import { routes } from "../dashgerencial/wasp/landingRouter";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard Chats + IA — prévia da repaginação" },
      {
        name: "description",
        content: "Prévia da página inicial do Dashboard Chats + IA com a nova apresentação visual.",
      },
      { property: "og:title", content: "Dashboard Chats + IA — prévia da repaginação" },
      {
        property: "og:description",
        content: "Prévia da página inicial do Dashboard Chats + IA com a nova apresentação visual.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    return () => document.documentElement.classList.remove("dark");
  }, [dark]);

  return (
    <div className={dark ? "dark" : undefined}>
      <div className="min-h-screen bg-background text-foreground">
        <PreviewHeader dark={dark} onToggleTheme={() => setDark((value) => !value)} />
        <LandingPage />
        <PublicLegalFooter />
      </div>
    </div>
  );
}

function PreviewHeader({ dark, onToggleTheme }: { dark: boolean; onToggleTheme: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-lg">
      <nav
        className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8"
        aria-label="Global"
      >
        <div className="flex min-w-0 items-center gap-8">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2 text-foreground transition-colors hover:text-primary"
          >
            <img src={logo} alt="Dashboard Chats + IA" className="size-8 shrink-0 rounded-md" />
            <span className="truncate text-sm font-semibold">Dashboard Chats + IA</span>
          </Link>
          <a
            href={routes.PricingPageRoute.to}
            className="hidden text-sm text-foreground transition-colors hover:text-primary lg:block"
          >
            Preços
          </a>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-label="Alternar tema"
            title={dark ? "Ativar tema claro" : "Ativar tema escuro"}
            onClick={onToggleTheme}
            className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:bg-surface-high"
          >
            {dark ? (
              <Sun className="size-4" aria-hidden="true" />
            ) : (
              <Moon className="size-4" aria-hidden="true" />
            )}
          </button>
          <div className="hidden items-center gap-2 text-sm lg:flex">
            <span className="font-medium">admin@dashgerencial.io</span>
            <UserRound className="size-4" aria-hidden="true" />
            <ChevronDown className="size-3.5" aria-hidden="true" />
          </div>
          <button
            type="button"
            aria-label={menuOpen ? "Fechar menu principal" : "Abrir menu principal"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((value) => !value)}
            className="inline-flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground lg:hidden"
          >
            {menuOpen ? (
              <X className="size-5" aria-hidden="true" />
            ) : (
              <Menu className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </nav>
      {menuOpen ? (
        <div className="border-t border-border bg-card px-4 py-4 lg:hidden">
          <a
            href={routes.PricingPageRoute.to}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
          >
            Preços
          </a>
          <div className="mt-2 flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
            <UserRound className="size-4" aria-hidden="true" />
            admin@dashgerencial.io
          </div>
        </div>
      ) : null}
    </header>
  );
}
