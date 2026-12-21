// Substituto somente para a pré-visualização: no DashGerencial estes itens vêm do Wasp.
import type { ComponentProps } from "react";

export const routes = { MonitorRoute: { to: "/monitor" } } as const;

export function Link({ to, ...props }: Omit<ComponentProps<"a">, "href"> & { to: string }) {
  return <a href={`#${to}`} {...props} />;
}
