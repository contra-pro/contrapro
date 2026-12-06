// Owner-operated managed dev build/start preload. No connections, subprocesses or secret output.
const path = require('node:path');
function stop(code) { throw new Error(code); }
function checkReviewMode() {
  if (globalThis[Symbol.for('contratpro.isolated-verification')] === true ||
      process.env.A6_ISOLATED_REVIEW === '1' || process.env.A6_AUTH_POLISH_VERIFY === '1') {
    stop('E2_MANAGED_RUNTIME_REVIEW_MODE_REJECTED');
  }
}
checkReviewMode();
if (process.env.NODE_ENV !== 'production') stop('E2_MANAGED_RUNTIME_PRODUCTION_REQUIRED');
const app = path.resolve(__dirname, '../apps/web');
try {
  require('@next/env').loadEnvConfig(app, false, {
    info() {}, error() { stop('E2_MANAGED_ENV_LOAD_FAILED'); },
  });
} catch { stop('E2_MANAGED_ENV_LOAD_FAILED'); }
checkReviewMode();
if (process.env.NEXT_PUBLIC_SUPABASE_URL !== 'https://gllsiklbvqpxzucvkehw.supabase.co') stop('E2_MANAGED_PROJECT_MISMATCH');
if (process.env.CONTRATPRO_APP_ORIGIN !== 'http://localhost:3000') stop('E2_MANAGED_ORIGIN_MISMATCH');
if (process.env.CONTRATPRO_CLIENTS_VERIFIED !== 'true') stop('E2_EXISTING_CLIENTS_FLAG_NOT_ENABLED_NO_AUTOMATIC_CHANGE');
if (process.env.CONTRATPRO_E1_SESSION_DIAGNOSTICS !== '0') stop('E2_TEMPORARY_DIAGNOSTICS_MUST_BE_DISABLED');
if (process.env.HOSTNAME !== '127.0.0.1' || process.env.PORT !== '3000') stop('E2_MANAGED_LOOPBACK_PORT_MISMATCH');
// Preloads are inherited by compiler workers: stdout belongs to their machine-readable output.
console.error(JSON.stringify({ status: 'E2_MANAGED_ENV_VERIFIED_NO_CONNECTION', origin: 'http://localhost:3000', clientsEnabled: true, e1DiagnosticsEnabled: false }));
