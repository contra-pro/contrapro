import {test} from 'node:test';import assert from 'node:assert/strict';
import {classifyConfiguration,flagNames,secretNames,resourceNames} from './configuration.mjs';
test('missing flags and dependencies remain unavailable, not implicit owner grants',()=>{
 const result=classifyConfiguration({});assert.ok(Object.values(result.flags).every(v=>v==='ABSENT'));assert.equal(result.deliveryKeysDistinct,null);assert.equal(result.databaseBindings,'NOT_OBSERVED');assert.equal(result.providersContacted,false);
});
test('only exact true is classified as enabled',()=>{
 for(const [input,expected] of [['true','TRUE'],['TRUE','OTHER_REDACTED'],['true --inspect','OTHER_REDACTED'],['false','FALSE'],['','OTHER_REDACTED']])assert.equal(classifyConfiguration({[flagNames[0]]:input}).flags[flagNames[0]],expected);
});
test('synthetic secrets, paths, origin, unknown variables and malformed flags never escape redaction',()=>{
 const secret='synthetic-private-قيمة-NEVER-REPORT';const values=Object.fromEntries([...secretNames,...resourceNames,...flagNames,'UNKNOWN_TOKEN','CONTRATPRO_APP_ORIGIN','NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY'].map(k=>[k,secret]));
 const before=JSON.stringify(values),output=JSON.stringify(classifyConfiguration(values));assert.ok(!output.includes(secret));assert.equal(JSON.stringify(values),before);
});
test('checks distinct key families without returning their values',()=>{
 const base={CONTRATPRO_SHEETS_GATEWAY_SECRET:'a'.repeat(64),CONTRATPRO_SHEETS_ENCRYPTION_KEY:'b'.repeat(64)};
 assert.equal(classifyConfiguration(base).sheetsKeysDistinct,true);assert.equal(classifyConfiguration({...base,CONTRATPRO_SHEETS_ENCRYPTION_KEY:base.CONTRATPRO_SHEETS_GATEWAY_SECRET}).sheetsKeysDistinct,false);
});
test('exact project and origin comparisons do not normalize an unexpected target',()=>{
 assert.equal(classifyConfiguration({NEXT_PUBLIC_SUPABASE_URL:'https://gllsiklbvqpxzucvkehw.supabase.co',CONTRATPRO_APP_ORIGIN:'http://localhost:3000'}).projectMatches,true);
 assert.equal(classifyConfiguration({NEXT_PUBLIC_SUPABASE_URL:'https://unexpected.invalid',CONTRATPRO_APP_ORIGIN:'http://127.0.0.1:3000'}).originMatchesLocalhost,false);
});
