import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { KnowledgePage } from "../dashgerencial/analysis/KnowledgePage";

export const Route = createFileRoute("/conhecimento")({
  head: () => ({
    meta: [
      { title: "Conhecimento — prévia da repaginação | DashGerencial" },
      {
        name: "description",
        content: "Prévia da página Conhecimento do DashGerencial com a nova apresentação visual.",
      },
      { property: "og:title", content: "Conhecimento — prévia da repaginação | DashGerencial" },
      {
        property: "og:description",
        content: "Prévia da página Conhecimento do DashGerencial com a nova apresentação visual.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const tabs = [
  "Monitor",
  "Funil",
  "Análises",
  "Revisões",
  "Alertas",
  "Exclusões",
  "Conhecimento",
  "Mídia",
];

function Index() {
  const [dark, setDark] = useState(true);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    return () => document.documentElement.classList.remove("dark");
  }, [dark]);

  return (
    <div className={dark ? "dark" : undefined}>
      <div className="bg-background text-foreground min-h-screen">
        <div className="border-border bg-surface-low flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2 text-xs sm:px-6">
          <p className="text-muted-foreground min-w-0">
            Prévia visual de Conhecimento · sem dados conectados ou gravações reais.
          </p>
          <button
            type="button"
            onClick={() => setDark((value) => !value)}
            className="border-border bg-card hover:bg-surface-high shrink-0 rounded-md border px-3 py-1.5 font-medium"
          >
            {dark ? "Ver tema claro" : "Ver tema escuro"}
          </button>
        </div>
        <div className="px-4 pt-3 text-xs sm:px-6">
          <span className="text-muted-foreground">Operação › </span>
          <span className="font-semibold">Conhecimento</span>
        </div>
        <div className="border-border mt-2 flex gap-4 overflow-x-auto border-b px-4 text-xs sm:px-6">
          {tabs.map((tab) =>
            tab === "Análises" || tab === "Alertas" || tab === "Exclusões" || tab === "Mídia" ? (
              <Link
                key={tab}
                to={
                  tab === "Análises"
                    ? "/analises"
                    : tab === "Alertas"
                      ? "/alertas"
                      : tab === "Mídia"
                        ? "/midia"
                        : "/exclusoes"
                }
                className="text-muted-foreground shrink-0 pb-2"
              >
                {tab}
              </Link>
            ) : (
              <span
                key={tab}
                className={
                  tab === "Conhecimento"
                    ? "border-primary shrink-0 border-b-2 pb-2 font-semibold"
                    : "text-muted-foreground shrink-0 pb-2"
                }
              >
                {tab}
              </span>
            ),
          )}
        </div>
        <KnowledgePage />
      </div>
    </div>
  );
}
