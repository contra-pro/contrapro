// Public source inventory only. No private ignored files, network or staging.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {plain,sha,verifySeal} from './e4-dev-contract.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true});
const baseline='6a8a436730bc8d2ce23c783df41ff25afe687f39';
if(git('rev-parse','HEAD').trim()!==baseline||git('branch','--show-current').trim()!=='main'||git('diff','--cached','--name-only').trim())throw Error('E4_GIT_BASELINE');
git('diff','--check');
const seal=JSON.parse(plain(root,'docs/stage-e-e4-amendments-qualified-sources.json'));verifySeal(root,seal);
const evidencePaths=Object.values(seal.evidence).filter(p=>typeof p==='string'&&p.startsWith('.tmp/'));
for(const path of evidencePaths)JSON.parse(plain(root,path));
const excluded=['apps/web/next-env.d.ts','apps/web/tsconfig.json'];
const self='docs/stage-e-e4-final-inclusion-manifest.json';
const paths=[...new Set((git('diff','--name-only','-z',baseline)+git('ls-files','--others','--exclude-standard','-z')).split('\0').filter(Boolean))].filter(p=>!excluded.includes(p)&&p!==self).sort();
for(const path of paths){
 if(!/^(apps\/web\/(src\/(documents|rentals)\/|next.config.ts$)|packages\/infrastructure\/database\/tests\/|scripts\/stage-e-grouped\/|supabase\/(migration-candidates\/sql-editor-0038-documentary-amendments\/|verification\/stage-e-e4-)|docs\/(mvp-|stage-e-))/.test(path)||/(?:^|\/)(?:(?:\.env|\.tmp|\.next)(?:[./-]|$)|(?:node_modules|private)(?:\/|$))/i.test(path))throw Error('E4_UNEXPECTED_PATH');
 const text=plain(root,path).toString('utf8');
 if(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|sb_secret_[A-Za-z0-9]{20}|(?:postgres(?:ql)?:\/\/)[^\s]+:[^\s]+@|Bearer eyJ[A-Za-z0-9_-]{20}/.test(text))throw Error('E4_SECRET_PATTERN');
}
const groups=[
 {message:'feat(rentals): add consented documentary amendments and licence continuity',paths:paths.filter(p=>p.startsWith('apps/web/src/'))},
 {message:'feat(database): preserve guarded documentary amendment lifecycle and integration proofs',paths:paths.filter(p=>p.startsWith('supabase/migration-candidates/')||p.startsWith('packages/'))},
 {message:'chore(dev): prepare guarded E4 artifact cutover and independent readbacks',paths:paths.filter(p=>p.startsWith('scripts/')||p.startsWith('supabase/verification/')||p==='apps/web/next.config.ts')},
 {message:'docs: seal final E4 local candidate and guarded activation prerequisites',paths:[...paths.filter(p=>p.startsWith('docs/')),self].sort()}
];
if(groups.flatMap(g=>g.paths).length!==paths.length+1)throw Error('E4_MANIFEST_PARTITION');
const manifest={schemaVersion:1,dateUtc:'2026-12-10',baseline,purpose:'Review proposal only; no staging, commit, push or Dev activation authorization',fileCount:paths.length+1,files:paths.map(path=>({path,sha256:sha(plain(root,path))})),self:{path:self,hash:'Excluded to avoid recursive hashing; hash this file externally before approval'},groups:groups.map(g=>({...g,fileCount:g.paths.length})),excluded,preservedReferences:seal.preservedReferences};
if(process.argv.length!==3||!['--prepare-manifest','--verify'].includes(process.argv[2]))throw Error('E4_AUDIT_ACTION');
const bytes=JSON.stringify(manifest,null,2)+'\n';
if(process.argv[2]==='--prepare-manifest')writeFileSync(new URL('../../'+self,import.meta.url),bytes);
else if(!plain(root,self).equals(Buffer.from(bytes)))throw Error('E4_MANIFEST_CHANGED');
console.log(JSON.stringify({status:'E4_FINAL_LOCAL_SOURCE_AUDIT_PASSED',fileCount:manifest.fileCount,groups:manifest.groups.map(g=>g.fileCount),manifestSha256:sha(bytes),historicalSourcesVerified:seal.sources.length,preservedReferencesVerified:Object.keys(seal.preservedReferences).length,historicalEvidenceFilesReadable:evidencePaths.length,indexEmpty:true,remoteChecked:false}));
