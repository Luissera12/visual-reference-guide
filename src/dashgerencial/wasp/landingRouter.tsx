// Substituto somente para a pré-visualização: no DashGerencial estes destinos vêm do Wasp.
import type { ComponentProps } from "react";

export const routes = {
  LandingPageRoute: { to: "/" },
  PricingPageRoute: { to: "/precos" },
  DashboardRoute: { to: "/painel" },
  SignupRoute: { to: "/signup" },
  LoginRoute: { to: "/login" },
  PublicPrivacyRoute: { to: "/privacidade" },
  CookiesRoute: { to: "/cookies" },
  TermsRoute: { to: "/termos" },
} as const;

export function Link({ to, ...props }: Omit<ComponentProps<"a">, "href"> & { to: string }) {
  return <a href={to} {...props} />;
}
