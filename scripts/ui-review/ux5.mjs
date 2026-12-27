// Separate synthetic viewer. Build the same fixture entry with a local-only UI override.
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {spawn} from 'node:child_process';
const src=import.meta.dirname,root=resolve(src,'../..'),dest=resolve(root,'.tmp/ux5-review');
mkdirSync(dest,{recursive:true});
for(const file of readdirSync(src).filter(x=>/\.(tsx?|css|cjs|mjs)$/.test(x)&&x!=='ux5.mjs')){
 let body=readFileSync(resolve(src,file),'utf8');
 if(file==='serve.mjs')body=body.replaceAll('3316','3325').replace('.verification/a6','.verification/ux5').replace("'scripts/ui-review'","'.tmp/ux5-review'").replace("res.setHeader('Content-Security-Policy'", "if(req.headers.host!=='127.0.0.1:3325'||req.method!=='GET'){res.writeHead(403).end();return;}res.setHeader('Content-Security-Policy'");
 if(file==='manual.mjs')body=body.replaceAll('scripts/ui-review/','.tmp/ux5-review/');
 if(file==='local-agency.ts')body=body.replace('127.0.0.1:3316','127.0.0.1:3325')
 .replace('const key=premium?', 'const guide=new URLSearchParams(location.search).get("guide");if(guide==="1")sessionStorage.setItem("ux5.mode","starter");if(guide==="0")sessionStorage.removeItem("ux5.mode");const starter=sessionStorage.getItem("ux5.mode")==="starter";const key=starter?"ux5.starter":premium?')
 .replace('JSON.stringify(atlas(seed))','JSON.stringify(starter?{...atlas(seed),profile:{...seed.profile,name:"Agence découverte"},rentals:[],vehicles:[],clients:[],templates:[],sessions:[],files:[]}:atlas(seed))');
 if(file==='fixture.tsx'){
 body=body.replace('const unified=interactive&&','const unified=interactive&&!!area||interactive&&').replace('const unifiedApp=standalone?', 'const unifiedApp=standalone?').replace(':<Premium refined global',':<Ux5 locale={locale} data={demo} screen={screen} record={record} moduleBody={moduleBody} />;const unusedUI4=()=> <Premium refined global');
 body+='\nimport {Ux5} from "./ux5";\n';
 }
 writeFileSync(resolve(dest,file),body);
}
const child=spawn(process.execPath,[resolve(dest,'manual.mjs'),...process.argv.slice(2)],{cwd:root,stdio:'inherit',windowsHide:true});
child.once('exit',code=>process.exitCode=code??1);
