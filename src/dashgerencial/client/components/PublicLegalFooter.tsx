import { Link as WaspRouterLink, routes } from "../../wasp/landingRouter";

export function PublicLegalFooter() {
  return (
    <footer className="border-border mx-auto flex max-w-5xl flex-wrap gap-x-4 gap-y-2 border-t px-4 py-6 text-sm">
      <WaspRouterLink
        to={routes.PublicPrivacyRoute.to}
        className="text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        Privacidade
      </WaspRouterLink>
      <WaspRouterLink
        to={routes.CookiesRoute.to}
        className="text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        Cookies
      </WaspRouterLink>
      <WaspRouterLink
        to={routes.TermsRoute.to}
        className="text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        Termos
      </WaspRouterLink>
    </footer>
  );
}
