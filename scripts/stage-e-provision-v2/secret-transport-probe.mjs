// Synthetic stdin regression subprocess only, no environment/configuration access.
import {privateInput} from './transport.mjs';
const input=privateInput();try{const value=await input.ask('vaultPassphrase');console.log(JSON.stringify({kind:'result',unicodePreserved:value==='SYNTHETIC-français-عربي-🔐-only',secretReturned:false}));}finally{input.close();}
