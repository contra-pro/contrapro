# E1 — new test-account session persistence diagnosis

## Current canonical setup result — PASS per owner

Owner executed the single authorized action and reports final route `/fr/app/onboarding`, title **Bienvenue dans votre nouvelle agence**, description **Renseignez les coordonnées de votre agence. Vous en deviendrez le propriétaire. Elle sera active dès sa création.**, and the four-step onboarding form. No visible error; no form was filled, saved or submitted and no agency was created, per owner. This supersedes setup-result-pending wording below. The actual wizard title differs from the generic access-state title anticipated earlier; record the actual UI rather than treating that copy difference as failure.

Source route renders the guided onboarding form only for verified canonical/no-agency onboarding context. Combined with the normal action and final route/UI, record **application identity mapping and onboarding access PASS — owner-observed application result**, not an independently queried database-row count. No raw identity or private result captured, no separate RPC/SQL query or new account/agency creation by agent, no permission/security/settings/schema changes, no repeat action. Current observation establishes access to the unsubmitted wizard, not creation or acceptance of an agency, its role permissions, dashboard or the broader registration journey.

This single-action authorization is consumed. Stop before form entry/save/submit. Next requires a separately bounded E2 authorization with explicit synthetic agency data and write scope; no agency creation is implied by this result. Retain E1 logout, genuine expiry/revocation, second-account/locale, existing-account permissions and cross-tenant/negative cases, password recovery NOT TESTED before production, all original MVP requirements and production legal/provider/recovery prerequisites.

## Authorized single canonical setup — awaiting owner result

Owner explicitly authorizes one “Configurer mon compte ContratPro” action for the new account currently authenticated in the existing localhost browser session, including application identity mapping and outcome/access verification. This supersedes the approval-pending wording below only for this one action. No agency, new Auth account, schema, Supabase setting or security modification. No click, RPC or authenticated request is performed by the agent in this documentation/guidance step. Result **PENDING**, not PASS.

Owner steps: keep the same localhost:3000/profile and current `/fr/app` page. If Configurez votre compte is shown and its Configurer mon compte ContratPro button is enabled, click it exactly once and await completion/normal redirect. Do not double-click, repeat after an error, call the endpoint manually or enter/submit agency details. A disabled button is a stop condition, not permission to change a gate. Report only final route without query parameters, exact title/status/error text if sanitized, and whether the normal redirect completed. No credentials, IDs, session cookies, tokens, response bodies or raw logs. Expected success is normal continuation toward `/fr/app/onboarding` showing Bienvenue sur ContratPro/no agency, with identity mapped by the existing server checks. Actual path/title and absence of an agency are still owner observations to collect, not assumptions. Error, uncertain response, persistent unmapped page or indefinite pending state requires diagnosis before any retry; a mutation may have occurred despite an error.

Acceptance remains bounded: setup must be observed successful before marking mapped/no-agency PASS. Do not mark agency onboarding creation, dashboard access, all account permissions or complete E1 accepted. Preserve remaining logout, real expiry/revocation, second-account/locale, negative authorization/tenant checks, password recovery NOT TESTED before production and original MVP/provider/legal/recovery requirements.

## Current verdict — persistence and normal refresh observed PASS

Owner's latest report supplies the missing correlation and UI state: `/fr/app` now displays **Configurez votre compte**, confirming valid connection. At23:37:28.249Z proxy refresh returned200; at.263Z the existing cookie callback stored1/removed0; at.482Z proxy user returned200. The component then received user200 at.760Z, successful get-user at.769Z, JWKS200 at.888Z and accepted claims at.902Z. At23:38:31.594Z a later proxy user request returned200; component user200 at.727Z, get-user success at.762Z and all claims accepted at.789Z. Main cookie present/0 fragments on reads; owner reports no reconnection or manual cookie edits. Times are owner-supplied UTC times; the agent did not independently capture the requests. Client counters are scoped to module/runtime instances, not globally unique HTTP request IDs; scope and time identify the supplied sequence.

**PASS per owner within this bounded scenario:** real positive identity verification, normal refresh accepted by Auth, one existing SDK cookie-write callback and authenticated continuity across the subsequent request about63 seconds later. This is not evidence of refresh-token replay/rotation security, every expiry/revocation case, all locales/accounts, logout, dashboard authorization or complete E1. The stored count alone is not a direct capture of browser Set-Cookie headers; later authenticated continuity and the current UI are the complementary owner observations. No cookie values/tokens were collected.

The current UI matches `unmapped`: Auth identity is valid and the application account is not yet mapped under the current access query. It is not signed-out, not an agency authorization bypass and not proof of an application defect. No direct application-row inspection occurred. The original signed-out symptom is **not currently reproduced; historical cause UNKNOWN**. Do not claim an Auth correction resolved it: no corrective Auth logic was applied. No further JWT/cookie diagnostics, forced refresh or permission change is justified by this successful trace.

The next bounded write, only with separate owner authorization, is one normal **Configurer mon compte ContratPro** action. Source `AccountSetup` posts an empty same-origin request to `/fr/auth/provision`; its guarded handler verifies identity, provisions only the canonical application identity and any valid existing registration metadata, re-reads access, and routes through auth/continue. It does not create an Auth account or an agency automatically. Do not click it or execute its RPC under the present diagnostic scope. Stop on error/uncertain outcome; do not blindly retry. Agency creation and broader E2 fixtures remain separately scoped.

### Next standalone startup warning — separate launcher concern

Owner's final warning text is incomplete after “next start avec output”. Locally verified `apps/web/next.config.ts` selects `output: standalone` for the real managed app. Installed Next16.4.6 source `dist/server/next.js` emits the standard next-start/standalone warning, then proceeds to server creation. If this is the reported warning, it is a launch-mode mismatch, not evidence of JWT/session failure; the live200/accepted-claims observations remain valid. Correct standalone entrypoint, environment loading and static/public assets must be reviewed together before a later owner-controlled restart. No private Next environment flag, isolation flag, config change, static-file copy, rebuild, restart or active-server interruption is introduced here. Do not set A6_ISOLATED_REVIEW to suppress the warning on the real acceptance server.

Tracker/report/completion plan updated with owner-reported bounded PASS; no source changes or new tests were necessary for this evidence-only follow-up. Whitespace validation applies only to changed documentation. Old-account recovery remains cancelled/NOT TESTED; original accounts, all16 migrations, full MVP scope and production recovery/legal/provider prerequisites are preserved.

## Earlier incomplete diagnostic (superseded by the current evidence above)

## Latest live diagnostic reported by owner — JWT accepted

2026-11-29 UTC. Owner reports real `get-claims` flags: claims present, UUID subject present/matching, correct issuer/audience, valid numeric/future expiry, `claimsAccepted=true`, no error/code none. Cookie-read reports main present,0 fragments, verifier present. This supersedes the prior statement that the diagnostic was not active: the owner has now supplied a live diagnostic result. The agent did not capture the actual request or rebuild/restart the owner server.

In the current source, this claims event occurs only after `getUser` returned a user without error; the diagnostic predicates match `verifiedSubject`'s original guards. Thus server identity verification passed **for the observed client/call at that time**. It is not evidence of a failed issuer, audience, signature or expiry check. A main cookie with0 chunks is permitted; the separate code-verifier's presence is not itself a failure or a reason to clear cookies. No refresh result was supplied: a valid JWT does not establish refresh/rotation acceptance, and no forced refresh is proposed.

Missing correlation: full allowlisted `client`, `scope`, `time` metadata and the current exact UI title after that same `/fr/app` request. A successful route/other component call cannot establish every render's outcome. Existing diagnostics correlate per client, not per HTTP request, so time/scope plus the single owner-observed GET are necessary; no request ID was fabricated. Request only existing prefixed cookie-read/auth-fetch/get-user/get-claims lines around that GET; do not ask for tokens/headers, repeat login or modify cookies. Absence of a JWKS fetch is not itself failure because the installed verifier may cache keys/use an alternative verification path.

Source review after identity: `contratpro_auth_access` error/malformed output or disabled mapping gate yields `unavailable`; empty output yields `unmapped` (Configurez votre compte); a valid active canonical account without agency yields `onboarding` (Bienvenue sur ContratPro). These conditions are distinct from signed-out. The downstream shared resolver also rechecks expiry before/after membership resolution, so successful earlier claim validation does not mathematically rule out later expiry. No evidence currently establishes that edge case. The dashboard may call agency context again via client scope; one accepted client is not proof that every subsequent client succeeded. No RPC result, final access status or exact render correlation was captured by the existing observer.

Next diagnostic decision: if the current screen is unmapped/onboarding and the accepted trace belongs to its component, the observation is consistent with authenticated access without agency. If it remains signed-out, first correlate all existing client traces. If the same component is accepted yet its final state remains unexplained, prepare only narrowly allowlisted downstream metadata (RPC status/error code/result shape/count, final access status, expiry-valid boolean at the later checks), without rows, IDs, names, SQL messages or permission changes. Do not assert a mapping or RLS defect from the present evidence and do not extend instrumentation before checking the available traces.

No application correction, new instrumentation, tests, network request, SQL, account/agency provisioning, cookie edit, Auth setting change or server restart was performed in this follow-up. Prior96 targeted offline tests remain their earlier evidence, not rerun or relabelled live functional acceptance. E1 server identity validation is PASS per owner for this observed call; page persistence remains unaccepted pending correlation; refresh remains NOT TESTED. Recovery remains cancelled.

## Prior investigation and activation procedure (historical)

2026-11-29 UTC. **INITIAL LOGIN PASS OWNER-REPORTED; PERSISTENCE BLOCKED/UNDER DIAGNOSIS; NO AUTH LOGIC CORRECTION APPLIED.** This replaces old-account recovery as the active E1 path. No agency, role, user, password, schema or Supabase setting is changed. Passive server diagnostics are prepared in source, OFF by default and not active in the owner's existing production build. No fresh login, logout, forced refresh request, recovery email, migration or account lookup is performed by the agent.

## Current owner decision and account state

- Old-account password recovery is **CANCELLED**. Its send authorization is revoked. Recovery emails sent0, password updates0. Password recovery remains **NOT TESTED**, required before production; local prechecks and callback compatibility did not validate recovery.
- Owner reports custom SMTP already configured/active; the agent did not configure/activate a provider. This does not reauthorize a recovery email or establish actual delivery acceptance.
- Owner created one new Auth test account through Supabase Dashboard, then successfully signed in through ContratPro and saw `/fr/auth/continue` with the valid-connection message. This is owner-observed initial live login, not public self-signup acceptance. Existing two accounts must stay untouched.
- Historical migration baseline remains history29/Auth2/Storage1/0 **at migration closure**. One reported addition implies an expected Auth count3 if no other changes occurred; actual current count and preservation identities have **not** been independently verified. Do not relabel that expectation as a measured aggregate or recreate accounts to fit it.
- No agency was created in this new-account test. No canonical provisioning or agency write is authorized by this diagnosis. Public registration remains gated by actual approved legal release.

## Observed symptoms and distinction from agency state

Owner reports initial successful login/valid-connection UI, then `/fr/app` displays the signed-out title and explanation. Owner confirms same Chrome profile and always `http://localhost:3000`. Time between those observations is not established. The earlier multi-field cookie response contained only unfilled labels and cannot be treated as observed cookie metadata. Subsequent explicit responses confirm the project Auth cookie is present **and its principal session cookie is sent in Request Cookies on GET `/fr/app`**. Exact attributes/chunk completeness remain unmeasured; request transmission is established by owner observation. Transmission does not prove successful SDK decoding or valid server-side identity.

Source `supabaseAgencyContext` first runs `verifiedSubject` (`getUser` then `getClaims`, UUID/sub/issuer/audience/expiry validation). If identity cannot be verified, it returns `signed-out`. Only a valid identity reaches the mapping/membership RPC: absent mapping yields `unmapped` / “Configurez votre compte”; valid mapped user with no agency yields onboarding. Thus the reported signed-out view is not the normal authenticated-without-agency state. It does not, however, distinguish a missing cookie from an expired/invalid/revoked session or a returned Auth validation error.

The sign-in page always renders the form after configuration checks; it does not redirect based on an existing session. Its form being visible is **not proof of logout**. `/auth/continue` redirects a signed-out identity to sign-in, while an unmapped valid identity remains on its configuration view. No stored row or personal identifier was read to infer membership.

## Verified source and offline observations

| Component | Observed behaviour | Limit |
|---|---|---|
| Password POST | Sign-in response forwards SDK `setAll` cookie writes and cache headers; validates identity before303 to `/auth/continue`. Cookie-selection/recovery clears affect separate names, not the SDK session key. | Actual successful POST response headers were not captured. |
| Server/browser clients | Both use project-pinned public configuration, per-request server cookie storage and `Path=/`, `SameSite=Lax`, `Secure=true` in production; no Domain set. Browser auto code exchange disabled. | Actual Chrome cookie attributes still unknown. |
| Installed `@supabase/ssr` | Offline synthetic transport probe emits a host-only cookie, Path/, SameSiteLax, Securetrue, HttpOnlyfalse, Max-Age34560000 seconds (400 days). No real network or account used. | This is SDK wiring evidence, not the owner's cookie or successful managed refresh. Cookie TTL is distinct from access-token expiry and server revocation. |
| Compiled Next proxy | `functions-config-manifest.json` includes `/_middleware`, runtime nodejs, covering FR/AR app routes, sign-in and auth continuation. Node middleware artifact exists. | Empty Edge middleware manifests do not mean Node proxy is absent. Build metadata is not proof of this request's successful refresh. |
| Proxy request/response | Reads incoming cookies, calls getUser, forwards all pending chunks into both downstream request and response and preserves cache headers/no-store. | Existing running build lacks the new bounded diagnostics; actual request outcome is not established. |
| Server components | Read-only cookie adapter; proxy/route must propagate refresh cookies before rendering. Locale layout is force-dynamic/force-no-store. | Do not add an identity header/session fallback or weaken JWT validation. |
| SessionSync | Browser `SIGNED_OUT` or `TOKEN_REFRESHED` causes router refresh, not an unconditional signOut call. | No actual browser event/refresh observed. |
| Origin | Owner reports same localhost:3000/profile; configured origin is localhost:3000. Server listening on127.0.0.1 does not change the hostname in the browser's cookie scope. | A switch to127.0.0.1 would be a separate cookie host, but that switch is not the owner's reported observation. |

The Secure flag alone is not an established cause: [localhost has a browser exception](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie). Do not remove Secure, alter SameSite, widen Domain, shorten expiry, clear cookies or change Supabase based on a hypothesis. [Supabase SSR cookie lifecycle](https://supabase.com/docs/guides/auth/server-side/advanced-guide) requires storing/forwarding session and refresh cookies; a page reload is not proof of refresh-token rotation.

## Server diagnosis prepared — no secret values

The incoming-cookie transport branch is closed by the owner's latest observation. Source alone cannot distinguish an unreadable/partial cookie, Auth rejection, failed refresh or JWT claim rejection in this live request. Root cause remains **UNKNOWN**; absence of an agency is not a cause of the signed-out identity state.

`src/auth/session-observer.ts` adds opt-in, allowlisted metadata only. `server.ts` observes cookie name counts and the existing Auth fetch transport; `identity.ts` observes returned getUser/getClaims outcomes; `proxy.ts` labels proxy clients. Cookie values, headers, request/response bodies, user IDs, claim values, tokens and error messages are never logged. No diagnostic endpoint/client flag is introduced. All authorization checks, timeouts, response objects, original errors and original cookie write arguments remain unchanged. No additional request, retry, sign-in, refreshSession or sign-out is introduced. Normal existing SDK refresh behaviour remains unchanged.

Activation requires ALL of: server-only `CONTRATPRO_E1_SESSION_DIAGNOSTICS=1`, exact localhost:3000 origin, exact approved project URL and production/development mode. Output is capped at200 events/client and1000/process; sink failure cannot change authentication. Logs contain scope/client correlation, UTC time, fixed stage/route enums, HTTP status, allowlisted SDK error code and boolean JWT checks only. JWT acceptance still uses the original strict assertions, not diagnostic flags.

### Owner-operated activation without overwriting active artifacts

First use Ctrl+C in the owner's current server terminal. The agent must not stop that session or rebuild `.next` while it is active. Then, in that same private PowerShell terminal:

```powershell
Set-Location -LiteralPath 'C:\Users\lenovo\contratpro\apps\web'
if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) { throw 'Port 3000 encore utilisé : ne pas compiler.' }
$env:NEXT_TELEMETRY_DISABLED='1'
& 'C:\Program Files\nodejs\node.exe' 'C:\Users\lenovo\contratpro\node_modules\next\dist\bin\next' build
if ($LASTEXITCODE -ne 0) { throw 'Compilation échouée : arrêter ici.' }
$env:CONTRATPRO_E1_SESSION_DIAGNOSTICS='1'
& 'C:\Program Files\nodejs\node.exe' 'C:\Users\lenovo\contratpro\node_modules\next\dist\bin\next' start --hostname 127.0.0.1 --port 3000
```

No NODE_OPTIONS or global environment setting is altered. This remains the authorized real-development application, not the credential-free review harness. Once ready, use the existing same-profile `http://localhost:3000/fr/app` session for one reload, without signing in again or manually editing cookies. Report only lines prefixed `[contratpro-e1-session]`; do not send ordinary logs, complete headers, HAR, cookie values or screenshots with session material. Stop on an unexpected error. The existing application's normal refresh path may run on demand; the observer itself does not request or mutate anything. No new credential attempt is authorized by these instructions.

Interpretation: missing server cookie counts despite owner-observed transmission narrows the fault to downstream request/cookie handling; `session_missing` with cookie presence narrows it to SDK session recovery, without proving its precise cause. `/user` or refresh errors identify the failing Auth operation/status; a timeout identifies a transport boundary rather than bad credentials. Successful getUser plus rejected claim booleans identifies the exact local JWT predicate. A fully accepted identity should proceed to mapping/onboarding, which is separate from agency authorization. Missing logs alone are not proof of session absence (gate/build/budget must be checked).

For the diagnostic window's end, Ctrl+C and set only `$env:CONTRATPRO_E1_SESSION_DIAGNOSTICS='0'` before the next normal start. Do not clear NODE_OPTIONS, cookies or any enforced protection.

### Historical metadata branches (do not repeat completed observation)

The original request-cookie observation is complete: the owner confirmed the principal Auth session cookie sent. The other branches below remain reference information only. Do not repeat the same browser metadata request.

| Metadata observation | Next bounded diagnostic branch |
|---|---|
| Only code-verifier, missing session fragments or no session cookie | Inspect existing successful sign-in response cookie acceptance; do not blame agency absence. |
| Session cookie exists but is not sent | Inspect Domain/Path/Secure/SameSite/expiry and Chrome's exact blocked-cookie reason. No attribute change until the reason is established. |
| Session cookie sent, but app signed out | Correlate existing Auth getUser/refresh error code and status for this request; distinguish signature/issuer/audience/expiry/session revocation/refresh failure from parser or runtime configuration failure. Never log/decode/export token contents in chat. |
| Valid identity with unmapped/onboarding view | Session and lack of agency are distinct; do not create an agency as an authentication workaround. |

The narrowly scoped diagnostic above is prepared and verified offline; no live root-cause correction is justified until its failing boundary is evidenced. Do not enable generic debugging or expose session/user values.

## Actual local evidence and status

- `.verification/stage-e1-session-source-result.json`: actual installed SDK exercised with synthetic fetch only; expected cookie attributes confirmed, no real authentication/network request. Its empty Edge-only matcher field is supplemented by the Node-manifest inspection below.
- `.verification/stage-e1-proxy-build-result.json`: sanitized compiled Node proxy/runtime/matcher fields; no compiled environment or source contents emitted.
- Existing E0 production build and10 HTTP denial/public-page checks remain valid within their prior scope; not rerun or relabelled authenticated acceptance.
- Targeted actual offline verification:89 Vitest Auth/SSR/password tests across3 files PASS under the existing network/environment isolation preload,7 Node diagnostic privacy/passivity tests PASS, TypeScript compiler API no-emit review PASS, targeted ESLint PASS. The API script is the explicitly supported script-file alternative after lean-ctx rejected the `node ... -p` CLI pattern; no policy bypass/retry of that rejected command occurred. No production build was run while the owner server was active.
- Local tools/tests: `.verification/stage-e1-session-observer.test.mjs`, `stage-e1-session-vitest.config.mts`, `stage-e1-diagnostic-typecheck.mjs`. Synthetic tests validate transport/cookie argument preservation, secret minimization, exact activation gates, fail-passive logging and unchanged positive/negative identity decisions; they do not establish live Auth or refresh acceptance.
- Cookie presence, same browser/host, initial login and later signed-out screen are **owner-reported**, not agent browser observations. Native browser control previously stopped because it could not establish the active URL; this is not bypassed through another automation channel.

E1 status: initial new-account login PASS per owner; cookie presence/transmission PASS per owner; persistence NOT ACCEPTED pending actual server trace; real refresh/expiry/logout/dashboard/permissions NOT TESTED; prior anonymous/invalid-cookie denial cases PASS; public signup and password recovery NOT TESTED. All original MVP requirements and16 completed migrations remain intact. No recovery qualification, provider activation, new account/agency, Supabase mutation, active-build replacement, reset, commit or push was performed.
