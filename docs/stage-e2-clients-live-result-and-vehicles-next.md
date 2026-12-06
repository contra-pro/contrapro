# E2 — real Clients read acceptance and next Vehicles window

2026-11-30 UTC. **CLIENTS NAVIGATION/INITIAL LIST READ PASS — OWNER-OBSERVED.** Documentation and local source/listener inspection only in this follow-up. No code, design, flag, permission, schema, provider, account, business-record, build or startup/shutdown change by agent. Owner server left active.

## Confirmed result and evidence boundaries

Owner reports actual Next16.4.6 standalone Ready, listener127.0.0.1:3000, PID21244. Agent's local read-only listener check corroborates that exact address/port/PID. No new HTTP/Auth request or browser automation by agent.

Owner's actual `/api/navigation` result: ok=true, clients=true; vehicles/rentals/templates/delivery/sheets/billing/team/branding allfalse. This matches the corrected read-permission projection with existing Clients configuration while other capabilities remain disabled/denied. No extra live flag or grant was introduced to obtain this result. User reports Clients et véhicules navigation visible, Clients sub-menu selected/accessible, title Clients, Résultats0, Aucun client pour le moment, filters and Ajouter un client visible, no visible error and no client created. Group visibility is the existing clients OR vehicles rule; its label does not imply Vehicles is active.

Record bounded PASS: standalone startup, current-account navigation capability Clients, dashboard→Clients initial list/empty-state read. Actual source renders the successful list only after current-JWT verified agency context, enabled Clients flag, validated business read permissions and validated list RPC result; otherwise it shows denial/unavailable. This supports actual read acceptance for this owner/agency, not every member/tenant or global owner authority. Exact API HTTP headers/status were not supplied separately and are not fabricated. No agent visual/DOM capture or general redesign acceptance is claimed.

Ajouter un client visibility is not proof that creation, quota/entitlement, idempotency or write authorization passed. Search/filter controls were observed, not functionally exercised. No new client/driver/vehicle or other agency/account exists from this window per owner's report; no independent aggregate recount was requested or performed here. Prior agency/creator-owner/structural uniqueness receipts remain their existing owner-reported scope.

## Header diagnosis — source-confirmed, no correction

On the Clients route, `app/[locale]/app/clients/page.tsx:17` passes locale/title/description to AgencyWorkspace but no agencyName or agencyScope. `components/agency-workspace.tsx` accepts these optional props and only forwards them when present. `components/area-shell.tsx:19` explicitly renders Choisir une agence when agencyName is absent. That source chain explains the owner's observed header on Clients, without assuming Auth expiry, failed agency selection or missing DB ownership. The backend read still obtains its agency exclusively from verified server context.

The main dashboard's authorized AgencyAccessView separately passes name and scope; the same header symptom there would need its own route-specific observation rather than being automatically attributed to the Clients call site. The reviewed Vehicles page also omits these props, so the presentation issue may recur there when enabled. Scope omitted means ShellFrame uses its no-agency key; retain a targeted UI state-reset check across actual account/agency switches. No cross-tenant data leak is established from the current one-agency empty-list observation. This is an evidence-supported presentation/context propagation defect plus a pending state-isolation test, not permission to redesign or weaken tenant guards.

Potential later focused correction, only if authorized: propagate validated current agency name and a verified agency/user scope through server view models into AgencyWorkspace; do not derive them from query parameters, local storage, guessed names or display-only owner claims. No implementation now. Keep it in the UI/UX audit with the earlier redesign discrepancy and raw other/fr recap labels.

## Next recommended controlled scope — Vehicles READ ONLY

**Not yet authorized or activated.** Recommend a separate explicit window to activate only `CONTRATPRO_VEHICLES_VERIFIED=true` in the owner server process, preserving existing Clients, E1 diagnostics0, localhost origin/loopback3000 and every other flag. No .env file/global environment edit, DB grant, schema change, migration replay, code/UI change, provider or new record is required for this initial read-only check. The current server remains running until the owner authorizes the later stop/restart. Do not present the current Vehicles=false result as failed permissions; the disabled gate prevents the new route from performing its Vehicles permission query.

Prerequisites already reusable:

- Same approved development project, current real account/session and confirmed active agency/owner mapping; no new Auth account.
- Completed0014–0028 migrations and existing native/offline evidence; no repeated migration/catalogue audit or restore preparation.
- Existing `vehiclePermissions` adapter requires exact v2 response: contractVersion2 plus read/create/update/archive booleans and coherent read/write combinations; no coercion or fallback.
- VehicleScope derives agency/canonical context on server, checks module flag, calls existing permission RPC under current JWT. Existing owner fallback is agency-scoped in the SQL business predicate. Navigation now reuses the same adapter instead of explicit permission-key-only projection.
- This is a private server runtime flag, not NEXT_PUBLIC/config.env; current source reads it at runtime. No source recompilation is planned merely for a controlled process-local flag change under this build/config. No current process edit is performed. If compiled/runtime bindings later disagree, stop/review rather than add overrides.

Checks inside the later separately approved window:

1. Owner-controlled stop/restart **existing standalone build**, with only the one newly authorized process flag; keep preload checks, assets, policies/NODE_OPTIONS and all other existing values. No build/restart now.
2. Current session `/api/navigation`: Clients stays true, Vehicles expected true only if actual v2 read-permission result is valid/allowed; all other previously false bits unchanged. Error/false/malformed output is a stop condition, not permission to grant SQL rights.
3. Dashboard→Véhicules route `/fr/app/vehicles`: actual list/empty state, count, no error; no Ajouter un véhicule click/record creation, update or archive. Stop on unexpected rows/tenant context.
4. Record permission/read results and safe metadata only. The current flag-off path deliberately does not call the permission RPC, so actual v2/owner read validation occurs in this authorized bounded test window; no need to introduce an ungated diagnostic endpoint or expose a JWT to pre-validate it.

No external provider, signing gateway, new Storage object or worker is required merely to read the Vehicles list. Vehicle creation/update/archive, quota/billing admission, rental vehicle constraints and concurrency remain later separately scoped functional tests, not a prerequisite to invent entitlements or activate payments. The flag value is an authorization to exercise a test window, not proof the whole module is accepted. End state and whether to retain the process flag must be agreed in that future scope; no automatic activation/restoration or hidden environment edit.

## Outstanding acceptance retained

- Clients: searches/filters/pagination, synthetic create/update/archive, validation/errors/idempotency/concurrency, linked drivers/licence/identity handling, authorized/delegated/nonreader permissions and interagency denial. Empty-list read and button visibility do not close them.
- E1: logout, genuine expiration/revocation, other controlled accounts/locale/permissions; old recovery cancelled/NOT TESTED before production.
- E2: actual negative cross-tenant/role/revoked-session tests, controlled agency switching and UI state reset, draft/resume, broader team/invitation/multi-agency journeys. Additional accounts/agency/membership test fixtures require adequate existing controlled identities and explicit write scope; do not create them implicitly or change owner permissions.
- Full original MVP: vehicles, complete rental lifecycle/accounting, PDF/DOCX/templates/custom fields/clauses/generation/private Storage, agency-first and client-second typed/drawn signatures/evidence/final PDF, email/manual WhatsApp/reminders/recovery, same-row Sheets, archives/billing/entitlements, workers and FR/AR/RTL/mobile/accessibility.
- UI: current agency-name/scope propagation issue, prior redesign mismatch, other/fr labels and authenticated dashboard visual acceptance remain pending. No design sign-off inferred.
- Final legal/commercial/pricing/payment decisions and production backup/managed recovery qualification remain their existing prelaunch requirements. Completed migrations/D1/D2 and accepted E0/E1/E2 evidence are not reopened.

No tests rerun for this documentation/source-only analysis, no policy changes. Server21244 retained active; subsequent owner report updates actual outcomes only.
