// Synthetic, uncompressed PostgreSQL custom archive (reader-compatible v1.14).
// No server, source archive bytes, database data, pg_dump connection or SQL execution.
// Every generated archive is validated by the pinned PostgreSQL 17.11 pg_restore.
import {writeFile} from 'node:fs/promises';
const integer=n=>{const b=Buffer.alloc(5);b[0]=n<0?1:0;b.writeUInt32LE(Math.abs(n),1);return b;};
const string=s=>s===null?integer(-1):Buffer.concat([integer(Buffer.byteLength(s)),Buffer.from(s)]);
const offset=n=>{const b=Buffer.alloc(9);b[0]=n?2:1;b.writeBigUInt64LE(BigInt(n),1);return b;};
function entry(e,dataPosition=0){return Buffer.concat([integer(e.id),integer(e.data?1:0),string('0'),string(String(e.id)),string(e.name),string(e.type),integer(e.section??2),string(e.sql??''),string(''),string(e.copy??''),string(e.schema??null),string(''),string('heap'),string(e.owner??'postgres'),string('false'),...(e.dependencies??[]).map(d=>string(String(d))),string(null),offset(dataPosition)]);}
export function customArchive(entries){
 const head=Buffer.concat([Buffer.from('PGDMP'),Buffer.from([1,14,0,4,8,1]),integer(0),...[0,0,12,28,10,126,0].map(integer),string('contratpro_synthetic_offline'),string('17.11'),string('17.11'),integer(entries.length)]);
 let position=head.length+entries.reduce((n,e)=>n+entry(e).length,0),blocks=[];
 const toc=entries.map(e=>{if(!e.data)return entry(e);const block=Buffer.concat([Buffer.from([1]),integer(e.id),integer(Buffer.byteLength(e.data)),Buffer.from(e.data),integer(0)]),bytes=entry(e,position);position+=block.length;blocks.push(block);return bytes;});return Buffer.concat([head,...toc,...blocks]);
}
export async function writeArchive(path,entries){await writeFile(path,customArchive(entries),{flag:'wx'});}
