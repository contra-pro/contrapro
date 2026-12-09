import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const sources = [
  ['sql-editor-development-v1/20261120001300_rental_contracts_sql_editor_dev_v1.sql', ['rental_member', 'rental_change']],
  ['sql-editor-development-v3/20261122001500_rental_mvp_sql_editor_dev_v3.sql', ['rental_mvp_guard']],
  ['sql-editor-development-v3/20261125002100_agency_rental_workflows_sql_editor_dev_v3.sql', ['a1_rental_guard']],
  ['sql-editor-development-v3/20261125002200_contract_previews_clauses_sql_editor_dev_v3.sql', ['a2_confirmation_guard']],
  ['sql-editor-0033-driver-eligibility/20261208003300_rental_driver_eligibility.sql', ['e4_driver_fence', 'e4_driver_eligibility']],
];
for (const [file, names] of sources) {
  const sql = readFileSync(`supabase/migration-candidates/${file}`, 'utf8').replaceAll('\r\n', '\n');
  for (const name of names) {
    const start = sql.indexOf(`FUNCTION app_private.${name}(`); if (start < 0) throw Error(name);
    const tail = sql.slice(start), match = /\bAS\s+(\$[a-zA-Z0-9_]*\$)/i.exec(tail); if (!match) throw Error(name);
    const bodyStart = match.index + match[0].length, end = tail.indexOf(match[1], bodyStart);
    console.log(`${name} ${createHash('sha256').update(tail.slice(bodyStart, end)).digest('hex')}`);
  }
}
for (const path of [
  'supabase/migration-candidates/sql-editor-0033-driver-eligibility/20261208003300_rental_driver_eligibility.sql',
  'supabase/verification/stage-e-e4-driver-eligibility.readonly.sql',
  'supabase/verification/stage-e-e4-driver-transition.readonly.sql',
]) console.log(`${path} ${createHash('sha256').update(readFileSync(path)).digest('hex')}`);
