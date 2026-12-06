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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Business rules (lead rotation, invoice totals, commissions, metrics) live as pure functions and a reducer in `src/lib/crm.ts`, tested in `src/test/crm.test.ts`. Why: UI stays thin and rules stay testable.
- App state is an in-memory `useReducer` store (`src/components/crm/store.tsx`) rendered inside `<ClientOnly>` on `/`. Why: the user asked for a mock-data prototype; seed dates depend on the browser clock.
- Active role and section are URL search params (`rol`, `tab`) on `/`, not component state. Why: one route keeps the in-memory store alive while switching views.
- Sellers are soft-deleted (`eliminado`) and a sale snapshots service name, price and commission %. Why: invoices and past commissions must not change when the team or catalog is edited.
- Invoice PDF uses `window.print()` with a `.print-root` portal copy and print CSS in `src/styles.css`. Why: exact layout fidelity without a PDF library.
- `Venta.precio` is the unit price and `Venta.cantidad` the seats; always derive amounts with `montoVenta` / `desglose(precio, cantidad)`. Why: totals, commissions and metrics must agree for multi-seat sales.
- The customer's cédula/RUC lives only on `Venta` (captured when the sale is registered), never on `Lead`. Why: the public form no longer asks for it.
