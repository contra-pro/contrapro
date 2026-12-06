// Synthetic tests only. Never pass an owner's secret or a production hash here.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {decodeSecret} from './secret.mjs';
assert(process.argv.length===4&&['raw','encoded'].includes(process.argv[2]));
const value=process.argv[2]==='raw'?process.env.B2_SYNTHETIC_RAW:decodeSecret(process.env.B2_SYNTHETIC_ENCODED);
assert(typeof value==='string'&&value.includes('SYNTHETIC'));
const actual=createHash('sha256').update(Buffer.from(value,'utf8')).digest('hex');assert.equal(actual,process.argv[3]);
console.log(JSON.stringify({status:'SYNTHETIC_TRANSPORT_MATCH',mode:process.argv[2],valuePrinted:false}));
