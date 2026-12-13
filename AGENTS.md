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

## Project rules

- All data access goes through `createServerFn` in `src/lib/medbridge.functions.ts` using the publishable-key client from `src/lib/supabase-public.server.ts`; routes never query the database directly. Why: loaders run during SSR, where the browser client is unsafe.
- Smart Match runs in the `smartMatch` server function (this stack has no Supabase Edge Functions) and calls Gemini directly with `GEMINI_API_KEY` in `src/lib/gemini.server.ts`, not the Lovable AI Gateway. Why: the user asked for their own Gemini key.
- Crisis detection and fallback matching are pure functions in `src/lib/match-logic.ts`, run before/without the AI and covered by `src/test/medbridge-rules.test.ts`. Why: safety must not depend on the AI being reachable.
- Slot booking is enforced in the database (unique `bookings.slot_id` plus the `claim_slot_for_booking` trigger); default slots for a new doctor come from the `create_default_slots` trigger. Why: the app has no write access to `time_slots`.
- Fees are stored in USD only; convert for display with `src/lib/currency.ts`. Why: one source of truth for the exchange rate.
- Shared form/state/loading pieces live in `src/components/ui-bits.tsx`; currency and the latest match live in `src/components/app-state.tsx`.
