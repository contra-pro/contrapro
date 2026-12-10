import {PGlite} from '@electric-sql/pglite';
import {expect,it} from 'vitest';
import {PDFDocument} from 'pdf-lib';
import {amendmentFixture} from './fixtures/e4-amendments';
import {sha256} from '../../../../apps/web/src/documents/uploads';

it('reuses an actual SQL consent ceremony and final PDF as the immutable amendment root (Storage fake)',async()=>{
 const db=new PGlite();try{
  const f=await amendmentFixture(db),r=await f.root();
  expect(r.session.state).toBe('completed');expect(r.session.agencySignature).not.toBeNull();expect(r.session.clientSignature).not.toBeNull();
  const original=f.objects.get(r.artifact.key)!,final=await f.signing.document(f.agency,r.session.id,undefined,true);
  expect(sha256(original)).toBe(r.artifact.checksum);expect(sha256(final)).toBe(r.session.final!.checksum);
  expect((await PDFDocument.load(final)).getPageCount()).toBe(2);
  expect((await f.signing.dossier(f.agency,r.session.id)).integrity.independentlyCertifiedTime).toBe(false);
 }finally{await db.close();}
},120000);
