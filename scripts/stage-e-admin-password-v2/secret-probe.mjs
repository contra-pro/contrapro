import {inputChannel} from './input.mjs';
const c=inputChannel();try{const empty=await c.ask('newPassword'),unicode=await c.ask('newPassword');process.stdout.write(JSON.stringify({emptyPreserved:empty==='',syntheticUnicodePreserved:unicode==='SYNTHETIC-français-عربي-🔐'})+'\n');}finally{c.close();}
