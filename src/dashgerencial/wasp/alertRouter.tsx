// Substituto de navegação somente para a prévia; o destino real é preservado na entrega.
import type { ComponentProps } from "react";
export const routes = { ReviewsRoute: { to: "/revisoes" } } as const;
export function Link({ to, ...props }: Omit<ComponentProps<"a">, "href"> & { to: string }) {
  return <a href={`#${to}`} {...props} />;
}
