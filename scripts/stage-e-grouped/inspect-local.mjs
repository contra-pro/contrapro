// Authorized file-only preparation. No dotenv loader, network, provider, writes or subprocesses.
import {readFile} from 'node:fs/promises';import {resolve} from 'node:path';import {parseEnv} from 'node:util';
import {classifyConfiguration} from './configuration.mjs';
const app=resolve(import.meta.dirname,'../../apps/web'),values={},files=[];
for(const name of ['.env.production.local','.env.local','.env.production','.env']){
 try{const data=parseEnv(await readFile(resolve(app,name),'utf8'));files.push(name);for(const [key,value] of Object.entries(data))if(!Object.hasOwn(values,key))values[key]=value;}
 catch(error){if(error.code!=='ENOENT')throw Error('GROUPED_PRIVATE_CONFIGURATION_READ_FAILED');}
}
console.log(JSON.stringify({status:'GROUPED_LOCAL_FILE_CLASSIFICATION_ONLY',files,...classifyConfiguration(values),environmentLoaded:false,environmentChanged:false}));
