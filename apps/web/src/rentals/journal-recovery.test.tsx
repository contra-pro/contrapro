// @vitest-environment jsdom
import {act} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {randomUUID} from 'node:crypto';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {JournalRecovery,journalCopy} from './journal-recovery';
let host:HTMLDivElement,root:Root;
beforeEach(()=>{vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);host=document.createElement('div');document.body.append(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();});
it.each(['fr','ar'] as const)('discovers a persisted command after remount in %s and resumes only after an explicit click',async locale=>{
 const id=randomUUID(),send=vi.fn(async(action:string)=>action==='list'?{items:[{id,kind:'payment',state:'prepared',revision:1,targetId:randomUUID(),createdAt:'2026-12-09T10:00:00Z'}]}:{id,state:'confirmed',revision:2,result:{id:randomUUID(),revision:2}});
 await act(async()=>root.render(<JournalRecovery locale={locale} send={send}/>));
 expect(send.mock.calls.map(x=>x[0])).toEqual(['list']);expect(host.textContent).toContain(journalCopy(locale).prepared);expect(host.querySelector(`[dir="${locale==='ar'?'rtl':'ltr'}"]`)).not.toBeNull();
 await act(async()=>[...host.querySelectorAll('button')].find(b=>b.textContent===journalCopy(locale).resume)!.click());
 expect(send.mock.calls.map(x=>x[0])).toEqual(['list','execute']);expect(host.textContent).toContain(journalCopy(locale).confirmed);expect(host.textContent).not.toContain(id);
});
it('blocks double clicks and preserves the command after an unavailable response',async()=>{
 const id=randomUUID();let reject:(error:Error)=>void=()=>{};
 const send=vi.fn(async(action:string)=>action==='list'?{items:[{id,kind:'cancel',state:'prepared',revision:1,targetId:randomUUID(),createdAt:'2026-12-09T10:00:00Z'}]}:new Promise<never>((_yes,no)=>{reject=no;}));
 await act(async()=>root.render(<JournalRecovery locale="fr" send={send}/>));const b=[...host.querySelectorAll('button')].find(x=>x.textContent===journalCopy('fr').resume)!;
 await act(async()=>{b.click();b.click();});expect(send.mock.calls.filter(x=>x[0]==='execute')).toHaveLength(1);
 await act(async()=>reject(Error('unavailable')));expect(host.textContent).toContain(journalCopy('fr').unavailable);expect(host.textContent).toContain(journalCopy('fr').prepared);
});
it('does not offer an execution path for a verification-required command',async()=>{
 const send=vi.fn(async()=>({items:[{id:randomUUID(),kind:'cancel',state:'verification_required',revision:2,targetId:null,createdAt:'2026-12-09T10:00:00Z'}]}));
 await act(async()=>root.render(<JournalRecovery locale="fr" send={send}/>));expect([...host.querySelectorAll('button')].some(x=>x.textContent===journalCopy('fr').resume)).toBe(false);
});
