<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- `src/dashgerencial/` mirrors the DashGerencial (Wasp) source tree for visual preview only; `wasp/`, `tenant/` and `AccessDeniedPage` there are stand-ins with sample data, so page files stay copy-compatible with the real project except for import paths. Why: the real app is not in this repo.
- Alertas preview adapters must return no invented records or configuration and must reject writes; delivery keeps the original Wasp operations and contract validation. Why: this repository has no live DashGerencial connection.
- Conhecimento preview adapters return no invented versions or conversation proposals and reject writes; delivery retains original Wasp imports and evaluation criteria. Why: this project has no live DashGerencial connection.
- Mídia preview adapters return no invented files, limits or processing configuration and reject text-reading actions; delivery keeps the original Wasp operations. Why: this repository has no live DashGerencial connection.
- Página inicial preview uses local auth/router stand-ins and the supplied logo; delivery keeps the original Wasp auth, routes and navigation unchanged. Why: this repository has no live DashGerencial connection.
