import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const sha=data=>createHash('sha256').update(data).digest('hex');
const historical='supabase/migration-candidates/sql-editor-development-v2/20261122001400_vehicle_module_sql_editor_dev_v2.sql';
function functionHash(path,name,namespace='app_private'){
 const source=readFileSync(path,'utf8').replaceAll('\r\n','\n'),tail=source.slice(source.indexOf(`FUNCTION ${namespace}.${name}(`));
 const match=/\bAS\s+(\$[a-zA-Z0-9_]*\$)/i.exec(tail);if(!match)throw Error('Missing source body');
 const start=match.index+match[0].length;return sha(tail.slice(start,tail.indexOf(match[1],start)));
}
console.log('historical_vehicle_guard '+functionHash(historical,'vehicle_guard'));
const migration='supabase/migration-candidates/sql-editor-0034-rental-inspections/20261208003400_rental_inspections.sql';
for(const name of ['e4_vehicle_fence','e4_operational_guard','e4_inspection_vehicle','e4_inspection_valid','vehicle_guard'])console.log(name+' '+functionHash(migration,name));
for(const name of ['contratpro_rental_inspect','contratpro_rental_inspections'])console.log(name+' '+functionHash(migration,name,'public'));
for(const path of [migration,'supabase/verification/stage-e-e4-operational.readonly.sql','supabase/verification/stage-e-e4-inspection-postcheck.readonly.sql'])if(existsSync(path))console.log(path+' '+sha(readFileSync(path)));
