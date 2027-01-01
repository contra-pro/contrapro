// @vitest-environment jsdom
import {act} from 'react';
import {createRoot,type Root} from 'react-dom/client';
import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {RentalAmendments} from './amendment-workspace';
const id='11111111-1111-4111-8111-111111111111';
it('requires an open preview and never generates on an input read failure',async()=>{
 vi.stubGlobal('URL',class extends URL{static createObjectURL(){return 'blob:test';}static revokeObjectURL(){}});
 const send=vi.fn(async()=>[{...a,state:'proposed',sessionId:null,artifactId:null,pinned:false}]);
 const docs=vi.fn(async(_locale:string,action:string)=>{
   if(action==='preview-download')return new Blob(['%PDF-']);
   if(action==='amendment-input')throw Error('unavailable');
   return [];
 });
 await act(async()=>root.render(<RentalAmendments locale="fr" rentalId={id} version={2} send={send} documents={docs}/>));
 const button=(label:string)=>[...host.querySelectorAll('button')].find(b=>b.textContent===label);
 const issue='Émettre l’avenant';
 expect(button(issue)).toBeUndefined();
 await act(async()=>button('Préparer l’aperçu')!.click());
 await act(async()=>button(issue)!.click());
 expect(docs.mock.calls.map(c=>c[1])).toEqual(['list','preview-generate','preview-download','amendment-input']);
 expect(button(issue)?.disabled).toBe(false);
 await act(async()=>button('Fermer l’aperçu')!.click());
 expect(button(issue)).toBeUndefined();
});
const a={id,rentalId:id,reference:'AV-SYNTHETIC-1',state:'finalized',pinned:true,baseVersion:2,oldEnd:'2026-12-11T12:00:00Z',newEnd:'2026-12-12T12:00:00Z',oldTotalMinor:'35000',newTotalMinor:'70000',differenceMinor:'35000',deadline:'2026-12-11T12:00:00Z',sessionId:id,artifactId:id,appliedVersion:null,rootSessionId:id,predecessorId:null,resolutionCode:null};
let host:HTMLDivElement,root:Root;
beforeEach(()=>{vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);host=document.createElement('div');document.body.append(host);root=createRoot(host);});
afterEach(async()=>{await act(async()=>root.unmount());host.remove();vi.unstubAllGlobals();});
it.each(['fr','ar'] as const)('shows signed but unapplied terms, actions and direction in %s',async locale=>{
 const send=vi.fn(async()=>[a]),docs=vi.fn(async()=>[]);
 await act(async()=>root.render(<RentalAmendments locale={locale} rentalId={id} version={2} send={send} documents={docs}/>));
 expect(host.querySelector(`[dir=${locale==='ar'?'rtl':'ltr'}]`)).not.toBeNull();
 expect(host.textContent).toContain('AV-SYNTHETIC-1');expect(host.textContent).toContain('700,00');
 const apply=[...host.querySelectorAll('button')].find(b=>b.textContent===(locale==='fr'?'Appliquer l’avenant':'تطبيق الملحق'));
 expect(apply).toBeDefined();expect(apply!.disabled).toBe(false);expect(send).toHaveBeenCalledTimes(1);
});
it('does not automatically resend an uncertain application, even after a double click',async()=>{
 let mutations=0;const send=vi.fn(async(_locale:string,body:object)=>{if((body as {action:string}).action==='amendments')return[a];mutations++;throw Error('uncertain');});
 await act(async()=>root.render(<RentalAmendments locale="fr" rentalId={id} version={2} send={send} documents={async()=>[]}/>));
 const button=[...host.querySelectorAll('button')].find(b=>b.textContent==='Appliquer l’avenant')!;
 await act(async()=>{button.click();button.click();});expect(mutations).toBe(1);expect(button.disabled).toBe(true);
 expect(host.textContent).toContain('incertain');
});
it('offers an explicit re-evaluation for a preserved consent, without automatic application',async()=>{
 const send=vi.fn(async()=>[{...a,state:'resolution_required',resolutionCode:'P4L07'}]);
 await act(async()=>root.render(<RentalAmendments locale="fr" rentalId={id} version={2} send={send} documents={async()=>[]}/>));
 expect([...host.querySelectorAll('button')].some(b=>b.textContent==='Réexaminer et appliquer l’avenant')).toBe(true);
 expect(send).toHaveBeenCalledTimes(1);
});
it('reads the finalized amendment when returning from signatures without submitting anything',async()=>{
 const send=vi.fn(async()=>[a]);
 const docs=vi.fn(async()=>[]);
 const show=(visible:boolean)=>act(async()=>root.render(<RentalAmendments visible={visible} locale="fr" rentalId={id} version={2} send={send} documents={docs}/>));
 await show(false);expect(send).not.toHaveBeenCalled();
 await show(true);await show(false);await show(true);
 expect(send.mock.calls).toEqual(Array(2).fill(['fr',{action:'amendments',id}]));
 expect(docs).toHaveBeenCalledTimes(1);
 expect(host.textContent).toContain('Appliquer l’avenant');
});

it("keeps the apply action without a numbered tutorial",async()=>{
 await act(async()=>root.render(<RentalAmendments locale="fr" rentalId={id} version={2} send={async()=>[a]} documents={async()=>[]}/>));
 expect(host.textContent).not.toContain("Étape 4 sur 4");
 expect(host.textContent).toContain("Appliquer l’avenant");
 expect(host.querySelector("[data-next-step]")).toBeNull();
});

it.each(["termine","annule"])("keeps amendment history without offering a new extension for %s",async state=>{
 const docs=vi.fn(async()=>[]);
 const currentRental={state,starts_at:"2026-12-10T12:00:00Z",ends_at:a.newEnd,daily_rate_minor:"10000",total_minor:"20000"};
 await act(async()=>root.render(<RentalAmendments currentRental={currentRental} locale="fr" rentalId={id} version={3} send={async()=>[{...a,state:"applied",appliedVersion:3}]} documents={docs}/>));
 expect(host.textContent).toContain(a.reference);
 expect(host.querySelector("form")).toBeNull();
 expect(docs).not.toHaveBeenCalled();
});
