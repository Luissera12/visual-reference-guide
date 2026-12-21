// Substituto somente para a pré-visualização: no DashGerencial a empresa e as permissões são reais.
export function useActiveTenant() {
  return {
    activeTenant: { id: "previa", name: "Empresa de exemplo" } as { id: string; name: string } | null,
    isLoading: false,
    hasPermission: (_permission: string) => true,
  };
}
