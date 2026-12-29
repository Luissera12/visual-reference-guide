import { ArrowRight, BarChart3, Brain, MessagesSquare, Sparkles } from "lucide-react";
import { useAuth } from "../wasp/auth";
import { Link as WaspRouterLink, routes } from "../wasp/landingRouter";
import { Button } from "../client/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../client/components/ui/card";

const highlights = [
  {
    icon: MessagesSquare,
    title: "Conversas reunidas",
    description:
      "Concentre os atendimentos de WhatsApp por empresa e por vendedor em um único lugar.",
  },
  {
    icon: Brain,
    title: "Análise com IA",
    description:
      "Avalie qualidade, objeções e sinais de venda a partir de critérios definidos por você.",
  },
  {
    icon: BarChart3,
    title: "Indicadores do time",
    description: "Acompanhe desempenho, funil e alertas com números que batem com o detalhe.",
  },
];

export function LandingPage() {
  const { data: user } = useAuth();

  return (
    <main className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[42rem]"
      >
        <div className="absolute left-1/2 top-0 h-72 w-full max-w-3xl -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute left-[12%] top-40 size-40 rounded-full bg-secondary/40 blur-3xl" />
        <div className="absolute right-[10%] top-56 size-48 rounded-full bg-primary/5 blur-3xl" />
      </div>

      <section
        aria-labelledby="landing-title"
        className="mx-auto flex max-w-6xl flex-col items-center px-4 pb-14 pt-16 text-center sm:px-6 sm:pb-20 sm:pt-24 lg:pt-28"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary">
          <Sparkles className="size-3.5" aria-hidden="true" />
          <span>Análise de conversas comerciais</span>
        </div>
        <h1
          id="landing-title"
          className="mt-6 max-w-4xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl"
        >
          Dashboard Chats <span className="text-primary">+ IA</span>
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground text-pretty sm:text-lg sm:leading-8">
          Entenda o que acontece nas conversas de WhatsApp da sua equipe: o que está sendo dito,
          como o atendimento está sendo conduzido e onde estão as oportunidades de venda.
        </p>
        <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <Button
            asChild
            size="lg"
            className="group h-11 w-full rounded-lg px-6 text-sm shadow-elev-1 sm:w-auto"
          >
            <WaspRouterLink to={user ? routes.DashboardRoute.to : routes.SignupRoute.to}>
              {user ? "Ir para o painel" : "Criar conta"}
              <ArrowRight
                className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </WaspRouterLink>
          </Button>
          {!user && (
            <Button
              asChild
              variant="outline"
              size="lg"
              className="h-11 w-full rounded-lg px-6 text-sm sm:w-auto"
            >
              <WaspRouterLink to={routes.LoginRoute.to}>Entrar</WaspRouterLink>
            </Button>
          )}
        </div>
      </section>

      <section
        aria-label="Recursos da plataforma"
        className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 sm:pb-24"
      >
        <div className="grid gap-4 md:grid-cols-3 lg:gap-5">
          {highlights.map(({ icon: Icon, title, description }) => (
            <Card
              key={title}
              variant="metric"
              className="group relative h-full overflow-hidden border-border/80 bg-card/80 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-elev-2 motion-reduce:transform-none motion-reduce:transition-none"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-6 top-0 h-px bg-primary/50 opacity-60 transition-opacity group-hover:opacity-100"
              />
              <CardHeader className="space-y-5 p-6 pb-4">
                <div className="flex size-11 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
                <CardTitle className="text-lg font-semibold">{title}</CardTitle>
              </CardHeader>
              <CardContent className="px-6 pb-6">
                <p className="text-sm leading-6 text-muted-foreground text-pretty">{description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
