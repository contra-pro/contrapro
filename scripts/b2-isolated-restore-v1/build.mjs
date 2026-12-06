// Offline pinning only. Never loads/decrypts archive data or starts PostgreSQL.
import assert from 'node:assert/strict';import {readFile,writeFile,readdir,lstat} from 'node:fs/promises';import {resolve,dirname,relative,isAbsolute} from 'node:path';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';
const dir=import.meta.dirname,root=resolve(dir,'../..'),sha=b=>createHash('sha256').update(b).digest('hex'),b=JSON.parse(await readFile(resolve(dir,'bindings.json')));
const oldBytes=await readFile(resolve(root,'scripts/same-project-upgrade-v2/package.json'));assert.equal(sha(oldBytes),b.upstreamPackageSha256);
const entries=new Map(JSON.parse(oldBytes).files.map(f=>[f.path,f]));entries.set('scripts/same-project-upgrade-v2/package.json',{path:'scripts/same-project-upgrade-v2/package.json',sha256:b.upstreamPackageSha256});
for(const name of (await readdir(dir)).filter(f=>f!=='package.json')){const path='scripts/b2-isolated-restore-v1/'+name;entries.set(path,{path,sha256:sha(await readFile(resolve(root,path)))});}
entries.set(b.resourceManifest,{path:b.resourceManifest,sha256:b.resourceManifestSha256});assert.equal(sha(await readFile(resolve(root,b.resourceManifest))),b.resourceManifestSha256);
// Existing parser dependencies only; their actual installed files are pinned,
// rather than relying solely on package-lock intent. No installation performed.
async function pinTree(relative){for(const e of await readdir(resolve(root,relative),{withFileTypes:true})){assert(!e.isSymbolicLink());const p=relative+'/'+e.name;if(e.isDirectory())await pinTree(p);else if(e.isFile())entries.set(p,{path:p,sha256:sha(await readFile(resolve(root,p)))});}}
for(const p of ['node_modules/pgsql-parser','node_modules/libpg-query'])await pinTree(p);
const visited=new Set();async function pinModule(name,from){const req=createRequire(from);let path;try{path=req.resolve(name+'/package.json');}catch{let d=dirname(req.resolve(name));while(true){try{const bytes=await readFile(resolve(d,'package.json')),v=JSON.parse(bytes);if(v.name===name){path=resolve(d,'package.json');break;}}catch{}const parent=dirname(d);assert.notEqual(parent,d,'Dependency package metadata missing');d=parent;}}
 if(visited.has(path))return;visited.add(path);const folder=dirname(path),rel=relative(root,folder).replaceAll('\\','/');assert(!isAbsolute(rel)&&rel.startsWith('node_modules/'));assert(!(await lstat(folder)).isSymbolicLink());await pinTree(rel);const pkg=JSON.parse(await readFile(path));for(const dep of Object.keys(pkg.dependencies??{}))await pinModule(dep,path);}
await pinModule('pg',resolve(root,'package.json'));
entries.set('package-lock.json',{path:'package-lock.json',sha256:sha(await readFile(resolve(root,'package-lock.json')))});
const resources=JSON.parse(await readFile(resolve(root,b.resourceManifest))).files.map(f=>({path:resolve(b.resourceRoot,f.file).replaceAll('\\','/'),sha256:f.sha256}));
for(const name of (await readdir(resolve(b.resourceRoot,'bin'))).filter(n=>n.endsWith('.dll'))){const path=resolve(b.resourceRoot,'bin',name).replaceAll('\\','/');resources.push({path,sha256:sha(await readFile(path))});}
for(const f of entries.values())assert.equal(sha(await readFile(resolve(root,f.path))),f.sha256,'Original/source changed');
for(const r of resources)assert.equal(sha(await readFile(r.path)),r.sha256,'Existing resource changed');
const p={version:1,scope:'private sidecar authentication and conditional isolated full-object relational restore; never managed execution',managedRecoveryProven:false,faithfulUpgradeAccepted:false,stageD:'BLOCKED',files:[...entries.values()].sort((a,b)=>a.path.localeCompare(b.path)),resources:resources.sort((a,b)=>a.path.localeCompare(b.path))};
const bytes=Buffer.from(JSON.stringify(p,null,2)+'\n');await writeFile(resolve(dir,'package.json'),bytes);console.log('B2_RESTORE_PACKAGE_SHA256='+sha(bytes));
