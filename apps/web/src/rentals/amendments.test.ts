import {describe,expect,it} from 'vitest';
import {amendmentInput,readAmendment} from './amendments';
const id='11111111-1111-4111-8111-111111111111';
describe('amendment boundary',()=>{
 it('accepts only proposed date and document inputs, never prices or agency authority',()=>{
  const value={action:'propose',end:'2026-12-12T12:00:00Z',templateVersionId:id,issueDate:'2026-12-10',custom:{note:'Synthetic'}};
  expect(amendmentInput(value)).toEqual(value);
  for(const extra of [{totalMinor:1},{agencyId:id},{pinned:true},{rootSessionId:id}])expect(()=>amendmentInput({...value,...extra})).toThrow();
 });
 it.each(['apply','cancel','expire'])('binds %s to a private amendment identity',action=>{
  expect(amendmentInput({action,amendmentId:id})).toEqual({action,amendmentId:id});
  expect(()=>amendmentInput({action,amendmentId:id,signature:true})).toThrow();
 });
 it('does not display consented conditions as applied',()=>{
  const a={id,rentalId:id,reference:'AV-SYNTHETIC-1',state:'finalized',pinned:true,baseVersion:2,oldEnd:'2026-12-11T12:00:00Z',newEnd:'2026-12-12T12:00:00Z',oldTotalMinor:'35000',newTotalMinor:'70000',differenceMinor:'35000',deadline:'2026-12-11T12:00:00Z',sessionId:id,artifactId:id,appliedVersion:null,rootSessionId:id,predecessorId:null,resolutionCode:null};
  expect(readAmendment(a).state).toBe('finalized');expect(()=>readAmendment({...a,state:'applied'})).toThrow();
  expect(()=>readAmendment({...a,state:'expired'})).toThrow();expect(()=>readAmendment({...a,differenceMinor:'1'})).toThrow();
 });
});
