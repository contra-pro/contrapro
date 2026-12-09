import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=data=>createHash('sha256').update(data).digest('hex');
export function sourceHash(path,namespace,name){const source=readFileSync(path,'utf8').replaceAll('\r\n','\n'),start=source.indexOf(`FUNCTION ${namespace}.${name}(`);if(start<0)throw Error('Missing function');
 const tail=source.slice(start),match=/\bAS\s+(\$[a-zA-Z0-9_]*\$)/i.exec(tail);if(!match)throw Error('Missing source body');const bodyStart=match.index+match[0].length;return sha(tail.slice(bodyStart,tail.indexOf(match[1],bodyStart)));}
console.log('driver_predecessor '+sourceHash('supabase/migration-candidates/sql-editor-development-v3/20261122001500_rental_mvp_sql_editor_dev_v3.sql','public','contratpro_rental_set_driver'));
const original=readFileSync('supabase/migration-drafts/20261125002100_agency_rental_workflows.sql','utf8').replaceAll('\r\n','\n');
const start=original.indexOf('FUNCTION public.contratpro_a1('),tail=original.slice(start),match=/\bAS\s+(\$[a-zA-Z0-9_]*\$)/i.exec(tail),bodyStart=match.index+match[0].length;
let body=tail.slice(bodyStart,tail.indexOf(match[1],bodyStart));if(sha(body)!=='4509a0aecb73da2768ec83dd4df8131eb8dc6d818444e1d95d0ff38b8482e3be')throw Error('A1 base mismatch');
for(const m of readFileSync('supabase/migration-candidates/sql-editor-0031-team-roles-v2/20261205003100_preserve_member_roles.sql','utf8').matchAll(/\$old\$([\s\S]*?)\$old\$,\s*\$new\$([\s\S]*?)\$new\$/g))body=body.replace(m[1],()=>m[2]);
if(sha(body)!=='b06ae1c432ea85f5b52b71fa53e5967c063338a1b32724bf3e32138b4e26a39a')throw Error('A1 predecessor mismatch');
body=body.replace(" req:=(p->>'requestId')::uuid;"," IF action='rental-command-result' THEN RETURN app_private.e43_a1_result(aid,p); END IF;\n req:=(p->>'requestId')::uuid;")
 .replace("IF p->'payment'->>'amountMinor'!~","IF NOT app_private.e43_payment_valid(p->'payment') OR p->'payment'->>'amountMinor'!~")
 .replace("'totalMinor',r.total_minor::text,","'totalMinor',r.total_minor::text,'depositPlannedMinor',r.deposit_minor::text,");
console.log('a1_candidate '+sha(body));
const migration='supabase/migration-candidates/sql-editor-0035-rental-commands/20261209003500_rental_commands.sql';
for(const name of ['contratpro_rental_command','contratpro_rental_command_result'])console.log(name+' '+sourceHash(migration,'public',name));
for(const path of [migration,'supabase/verification/stage-e-e4-financial.readonly.sql','supabase/verification/stage-e-e4-financial-postcheck.readonly.sql'])if(existsSync(path))console.log(path+' '+sha(readFileSync(path)));
