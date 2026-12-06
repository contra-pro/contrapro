// Pin/check only. Never applies the profile or SQL. Creation is exclusive and never overwrites.
import {readFile,writeFile} from 'node:fs/promises';import {resolve} from 'node:path';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'../..'),file=resolve(import.meta.dirname,'manifest.v1.json');
const action=process.argv[2];assert.ok(['create','check'].includes(action));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const paths=[
 'scripts/stage-e-grouped/profile.v1.json','scripts/stage-e-grouped/readiness-readonly.sql',
 'scripts/stage-e-grouped/configuration.mjs','scripts/stage-e-grouped/configuration.test.mjs',
 'scripts/stage-e-grouped/inspect-local.mjs','scripts/stage-e-grouped/checks.mjs',
 'scripts/stage-e-grouped/readiness-package.test.mjs','scripts/stage-e-grouped/package.mjs',
 'apps/web/src/clients/server.ts','apps/web/src/vehicles/server.ts',
 'apps/web/src/app/[locale]/app/clients/page.tsx','apps/web/src/app/[locale]/app/clients/new/page.tsx','apps/web/src/app/[locale]/app/clients/[clientId]/page.tsx',
 'apps/web/src/app/[locale]/app/vehicles/page.tsx','apps/web/src/app/[locale]/app/vehicles/new/page.tsx','apps/web/src/app/[locale]/app/vehicles/[vehicleId]/page.tsx',
 'apps/web/src/app/api/navigation/route.ts','apps/web/src/components/agency-navigation.tsx','apps/web/src/documents/handler.ts','apps/web/src/registration/workspace.tsx',
 'apps/web/src/clients/server.test.ts','apps/web/src/vehicles/server.test.ts','apps/web/src/components/navigation-permissions.test.ts',
 'apps/web/src/components/agency-context-pages.test.tsx','apps/web/src/components/agency-context-reset.test.tsx','apps/web/src/components/archives-navigation.test.tsx',
 'apps/web/src/components/clients.test.ts','apps/web/src/components/vehicle-persistence.test.ts','apps/web/src/documents/cleanup-gate.test.ts','apps/web/src/registration/workspace.test.tsx',
 'scripts/stage-e2-managed-env.cjs',
];
if(action==='create'){
 const files=[];for(const path of paths)files.push({path,sha256:sha(await readFile(resolve(root,path)))});
 await writeFile(file,JSON.stringify({version:1,status:'OFFLINE_PREPARATION_ONLY_CUTOVER_NOT_AUTHORIZED',projectRef:'gllsiklbvqpxzucvkehw',migrationManifestV3Sha256:'a5c21e1a603297bf10c96796d09dc29e3c87226916ca6cd95b99c8b38bc5b638',files},null,2)+'\n',{flag:'wx'});
}
const bytes=await readFile(file),manifest=JSON.parse(bytes);assert.equal(manifest.status,'OFFLINE_PREPARATION_ONLY_CUTOVER_NOT_AUTHORIZED');assert.deepEqual(manifest.files.map(f=>f.path),paths);
for(const item of manifest.files)assert.equal(sha(await readFile(resolve(root,item.path))),item.sha256,`Preparation drift: ${item.path}`);
assert.equal(sha(await readFile(resolve(root,'supabase/migration-candidates/sql-editor-development-v3/manifest.json'))),manifest.migrationManifestV3Sha256);
console.log(JSON.stringify({status:'GROUPED_PREPARATION_BINDINGS_VERIFIED_NO_ACTIVATION',files:paths.length,packageSha256:sha(bytes),profileSha256:manifest.files[0].sha256,readOnlySqlSha256:manifest.files[1].sha256}));
