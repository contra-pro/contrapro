import {describe,expect,it} from 'vitest';
import {amendmentConfiguration} from './amendment';
import {resolveValues,type Configuration} from './model';
const id='11111111-1111-4111-8111-111111111111',rental='22222222-2222-4222-8222-222222222222';
const config:Configuration={locale:'fr',custom:[],mappings:[],signatures:[]};
const snapshot=()=>({schemaVersion:1,agencyId:id,rentalId:rental,version:2,number:'AV-SYNTHETIC-1',
 parties:{agency:{name:'Synthetic agency'},primaryDriver:{fullName:'Synthetic client'},secondaryDriver:{fullName:'Synthetic secondary'},vehicle:{registrationNumber:'SYNTHETIC-ONLY'}},
 terms:{dailyRateMinor:'35000',depositMinor:'100000',totalMinor:'105000',currency:'MAD'},
 amendment:{id,rentalId:rental,reference:'AV-SYNTHETIC-1',rootReference:'SYNTHETIC-CONTRACT',rootOriginalChecksum:'a'.repeat(64),rootFinalChecksum:'b'.repeat(64),
  oldEnd:'2026-12-12T10:00:00Z',newEnd:'2026-12-13T10:00:00Z',oldTotalMinor:'70000',newTotalMinor:'105000',differenceMinor:'35000'}});
describe('authoritative amendment projection through the existing document renderer',()=>{
 it('leaves ordinary documents unchanged',()=>{expect(amendmentConfiguration(config,{})).toBe(config);});
 it.each(['fr','ar'] as const)('always appends accepted before/after conditions in %s, independently of user mappings',locale=>{
  const result=amendmentConfiguration({...config,locale},snapshot()),clause=result.clauses!.at(-1)!;
  expect(clause.enabled).toBe(true);expect(clause[locale]).toContain('SYNTHETIC-CONTRACT');expect(clause[locale]).toContain('700.00');expect(clause[locale]).toContain('1050.00');
  expect(clause[locale]).toContain('350.00');expect(clause[locale]).toContain('2026-12-13T10:00:00Z');expect(clause[locale]).toContain('SYNTHETIC-ONLY');
 });
 it('exposes server-derived amendment fields to the existing PDF/DOCX mapping engine',()=>{
  const values=resolveValues(snapshot(),id,rental,{},'2026-12-10');
  expect(values['amendment.rootReference']).toBe('SYNTHETIC-CONTRACT');expect(values['amendment.differenceMinor']).toBe('350.00');
 });
 it.each(['id','rootOriginalChecksum','rootFinalChecksum','oldEnd','newEnd','differenceMinor'] as const)('refuses an incomplete authoritative %s before rendering',field=>{
  const sn=snapshot();delete (sn.amendment as Partial<typeof sn.amendment>)[field];expect(()=>amendmentConfiguration(config,sn)).toThrow('invalid');
 });
 it('rejects altered delta and a binding to another rental',()=>{
  const sn=snapshot();sn.amendment.differenceMinor='1';expect(()=>amendmentConfiguration(config,sn)).toThrow('invalid');
  const other=snapshot();other.amendment.rentalId=id;expect(()=>amendmentConfiguration(config,other)).toThrow('invalid');
 });
});
