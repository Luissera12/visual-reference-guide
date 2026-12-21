// Versão reduzida somente para a pré-visualização (a original depende do Wasp).
export function AccessDeniedPage() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-20 text-center">
      <div>
        <h1 className="mb-2 text-3xl font-bold">Acesso negado</h1>
        <p className="text-muted-foreground">Você não tem permissão para ver esta página.</p>
      </div>
    </div>
  );
}
