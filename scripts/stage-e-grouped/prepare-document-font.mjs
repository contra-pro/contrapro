// Public font assets only. No installation, application environment, provider or credentials.
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'../..');
const digest=b=>createHash('sha256').update(b).digest('hex');
async function get(url,max){
 const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(20000),headers:{'User-Agent':'ContratPro-public-font-preparation','Accept':'application/vnd.github+json'}});
 assert.ok(response.ok,'PUBLIC_FONT_FETCH_STOP_NO_RETRY');
 const chunks=[];let size=0;for await(const chunk of response.body){size+=chunk.length;assert.ok(size<=max,'PUBLIC_FONT_SIZE');chunks.push(chunk);}
 return Buffer.concat(chunks);
}
const commits=JSON.parse((await get('https://api.github.com/repos/google/fonts/commits?path=ofl%2Fnotosansarabic&per_page=1',256*1024)).toString('utf8'));
const commit=commits[0]?.sha;assert.match(commit??'',/^[a-f0-9]{40}$/);
const directory=resolve(root,'resources/fonts',`noto-sans-arabic-${commit.slice(0,12)}`);
// Download all public bytes before exclusive directory creation; never overwrite an earlier source.
const files={};for(const name of ['NotoSansArabic[wdth,wght].ttf','OFL.txt','METADATA.pb'])files[name]=await get(`https://raw.githubusercontent.com/google/fonts/${commit}/ofl/notosansarabic/${encodeURIComponent(name)}`,4*1024*1024);
assert.ok(files['OFL.txt'].toString('utf8').includes('SIL OPEN FONT LICENSE Version 1.1'));
assert.ok(files['METADATA.pb'].toString('utf8').includes('name: "Noto Sans Arabic"'));
await mkdir(resolve(root,'resources/fonts'),{recursive:true});await mkdir(directory);
for(const [name,bytes]of Object.entries(files))await writeFile(resolve(directory,name),bytes,{flag:'wx'});
const manifest={version:1,family:'Noto Sans Arabic',googleFontsCommit:commit,source:'https://github.com/google/fonts/tree/'+commit+'/ofl/notosansarabic',license:'SIL-OFL-1.1',embeddingPermitted:true,retainCopyrightAndLicense:true,installed:false,files:Object.fromEntries(Object.entries(files).map(([name,bytes])=>[name,{sha256:digest(bytes),bytes:bytes.length}]))};
await writeFile(resolve(directory,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({status:'PUBLIC_FONT_AND_OFL_PREPARED_NOT_INSTALLED',directory,commit,files:manifest.files}));
