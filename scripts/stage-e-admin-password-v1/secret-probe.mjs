// Synthetic offline subprocess only. No configuration, API or database access.
import {inputChannel} from './input.mjs';
const io=inputChannel();try{const value=await io.ask('newPassword');console.log(JSON.stringify({kind:'result',syntheticUnicodePreserved:value==='SYNTHETIC-français-عربي-🔐',secretReturned:false}));}finally{io.close();}
