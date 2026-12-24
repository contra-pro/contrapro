import {publishBytes,canonical,stableUuid} from '../storage-admission/publication';
const admissionEnabled=()=>process.env.CONTRATPRO_UPLOAD_ADMISSION_VERIFIED==='true';
import { createHmac, randomUUID } from "node:crypto";
import { configuration, capturedConfiguration, DocumentFault, resolveValues, requiredValues, scope, type Artifact, type Template, type TemplateVersion } from "./model";
import { checkPlacement, pdf, sha256, validateUpload } from "./uploads";
import { objectKey, scopedKey, type PrivateStorage } from "./storage";
import { fillDocx, renderDocument, type DocxConverter } from "./render";
import {amendmentConfiguration} from './amendment';

/** Implementations must authorize the current user for every call, including reads and retries. */
export interface DocumentRepository { call<T>(agencyId: string, action: string, input: object): Promise<T> }
export type PreviewArtifact = { id: string; agencyId: string; rentalId: string; rentalVersion: number; templateVersionId: string; requestId: string; key: string; checksum: string; fingerprint: string; status: "preview"; expiresAt: string; stale: boolean };
export class Documents {
  constructor(private agencyId: string, private repo: DocumentRepository, private store: PrivateStorage, private font: Uint8Array, private converter?: DocxConverter, private rendererSecret?: string) { scope(agencyId); }
  list() { return this.repo.call<Template[]>(this.agencyId, "list", {}); }
  async originalPdf(id:string){
    scope(this.agencyId,id);
    const v=await this.repo.call<TemplateVersion>(this.agencyId,"version",{id});
    if(v.agencyId!==this.agencyId||v.id!==id)throw new DocumentFault("forbidden");
    if(v.format!=="pdf")throw new DocumentFault("unsupported");
    scopedKey(this.agencyId,v.originalKey);
    // Duplicates can share an immutable original with another template in the agency.
    if(!v.originalKey.startsWith(this.agencyId+"/originals/")||!v.originalKey.endsWith("/"+v.checksum+".pdf"))throw new DocumentFault("forbidden");
    const bytes=await this.store.get(v.originalKey);
    if(sha256(bytes)!==v.checksum)throw new DocumentFault("conflict");
    await pdf(bytes);
    return bytes;
  }
  history(rentalId: string) { scope(this.agencyId, rentalId); return this.repo.call<Artifact[]>(this.agencyId, "history", { rentalId }); }
  async save(input: { templateId: string; expectedRevision: number; name: string; config: unknown; bytes?: Uint8Array; filename?: string; mime?: string; sourceVersionId?: string }) {
    scope(this.agencyId, input.templateId);
    if (!input.name.trim() || input.name.length > 120 || /[\u0000-\u001f]/.test(input.name) || !Number.isSafeInteger(input.expectedRevision) || input.expectedRevision < 0) throw new DocumentFault("invalid");
    const config = configuration(input.config); let format: "pdf" | "docx", originalKey: string, checksum: string;
    if (input.bytes) {
      format = await validateUpload(input.bytes, input.filename ?? "", input.mime ?? "",config); checksum = sha256(input.bytes);
      if (format === "docx") fillDocx(input.bytes, config, Object.fromEntries(config.mappings.map(m => [m.field, "validation"])));
      originalKey = objectKey(this.agencyId, "originals", input.templateId, checksum, format);
      await this.repo.call(this.agencyId, "reserve", { key: originalKey, checksum, kind: "originals", templateId: input.templateId });
      if(!admissionEnabled()) await this.store.put(originalKey, input.bytes, input.mime!);
    } else {
      scope(this.agencyId, input.sourceVersionId ?? "");
      const source = await this.repo.call<TemplateVersion>(this.agencyId, "version", { id: input.sourceVersionId });
      if (source.agencyId !== this.agencyId) throw new DocumentFault("forbidden");
      ({ format, originalKey, checksum } = source);
      scopedKey(this.agencyId,originalKey);
      if(source.id!==input.sourceVersionId||!originalKey.startsWith(this.agencyId+"/originals/")||!originalKey.endsWith("/"+checksum+"."+format))throw new DocumentFault("forbidden");
      const bytes=await this.store.get(originalKey);
      if(sha256(bytes)!==checksum)throw new DocumentFault("unavailable");
      if(format==="pdf")checkPlacement(await pdf(bytes),config);
      else fillDocx(bytes, config, Object.fromEntries(config.mappings.map(m => [m.field, "validation"])));
    }
    if(admissionEnabled()){
      const bytes=input.bytes??await this.store.get(originalKey);
      if(sha256(bytes)!==checksum)throw new DocumentFault("conflict");
      const publication={templateId:input.templateId,expectedRevision:input.expectedRevision,id:stableUuid('template-version|'+input.templateId+'|'+input.expectedRevision+'|'+checksum+'|'+canonical(config)+'|'+input.name.trim()),name:input.name.trim(),config,format,originalKey,checksum};
      const saved=await publishBytes<TemplateVersion>(this.repo,this.store,this.agencyId,'save',publication,originalKey,bytes,format==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      if(saved?.id!==publication.id||saved.agencyId!==this.agencyId||saved.templateId!==input.templateId||saved.revision!==input.expectedRevision+1||saved.originalKey!==originalKey||saved.checksum!==checksum)throw new DocumentFault("unavailable");
      return saved;
    }
    // Failed/uncertain metadata writes retain pending objects. Cleanup must lock/check references.
    return this.repo.call<TemplateVersion>(this.agencyId, "save", { templateId: input.templateId, expectedRevision: input.expectedRevision,
      id: randomUUID(), name: input.name.trim(), config, format, originalKey, checksum });
  }
  archive(templateId: string) { scope(this.agencyId, templateId); return this.repo.call(this.agencyId, "archive", { templateId }); }
  setDefault(templateId: string) { scope(this.agencyId, templateId); return this.repo.call(this.agencyId, "default", { templateId }); }
  async cleanupOrphans() {
    const keys = await this.repo.call<string[]>(this.agencyId, "cleanup", {});
    for (const key of keys) { scopedKey(this.agencyId, key); if (key.split("/")[1] !== "originals") throw new DocumentFault("forbidden");
      await this.store.remove(key); await this.repo.call(this.agencyId, "cleanup-finish", { key }); }
    return keys.length;
  }
  async generate(input: { rentalId: string; templateVersionId: string; rentalVersion: number; requestId: string; issueDate: string; custom: Record<string, string>; status: "draft" | "issued"; amendmentId?:string }) {
    scope(this.agencyId, input.rentalId, input.templateVersionId, input.requestId);
    if(input.amendmentId!==undefined)scope(this.agencyId,input.amendmentId);
    if (!this.rendererSecret || !/^[a-f0-9]{64}$/.test(this.rendererSecret)) throw new DocumentFault("unavailable");
    if (!["draft", "issued"].includes(input.status) || !Number.isSafeInteger(input.rentalVersion) || input.rentalVersion < 1) throw new DocumentFault("invalid");
    // Repository pins authoritative rental snapshot, template version and idempotency payload in one transaction.
    const job = await this.repo.call<{ artifact: Artifact | null; snapshot: unknown; template: TemplateVersion; fingerprint: string }>(this.agencyId, "begin", input);
    const confirmed=(artifact:Artifact)=>{
      // A lost response must never turn a different contract's receipt into success.
      if(!artifact || artifact.agencyId!==this.agencyId || artifact.requestId!==input.requestId ||
        artifact.rentalId!==input.rentalId || artifact.rentalVersion!==input.rentalVersion ||
        artifact.templateVersionId!==input.templateVersionId || artifact.status!==input.status ||
        !/^[a-f0-9]{64}$/.test(artifact.checksum) ||
        artifact.key!==objectKey(this.agencyId,input.status==="issued"?"issued":"drafts",input.requestId,artifact.checksum,"pdf"))
        throw new DocumentFault("unavailable");
      return artifact;
    };
    if (job.artifact) return confirmed(job.artifact);
    const template = job.template;
    if (template.agencyId !== this.agencyId || template.id !== input.templateVersionId) throw new DocumentFault("forbidden");
    const config = amendmentConfiguration(capturedConfiguration(configuration(template.config),job.snapshot),job.snapshot), values = resolveValues(job.snapshot, this.agencyId, input.rentalId, input.custom, input.issueDate);
    if (Object.keys(input.custom).some(k => !config.custom.includes(k))) throw new DocumentFault("invalid");
    requiredValues(config, values);
    const original = await this.store.get(template.originalKey); if (sha256(original) !== template.checksum) throw new DocumentFault("conflict");
    const bytes = await renderDocument({ original, format: template.format, config, values, font: this.font, ...(this.converter ? { converter: this.converter } : {}) });
    const checksum = sha256(bytes), key = objectKey(this.agencyId, input.status === "issued" ? "issued" : "drafts", input.requestId, checksum, "pdf");
    await this.repo.call(this.agencyId, "reserve", { key, checksum, kind: input.status === "issued" ? "issued" : "drafts", requestId: input.requestId });
    if(!admissionEnabled()) await this.store.put(key, bytes, "application/pdf");
    const attestation = createHmac("sha256", Buffer.from(this.rendererSecret, "hex")).update([this.agencyId, input.requestId, key, checksum, template.checksum].join("|")).digest("hex");
    const saved=confirmed(admissionEnabled()?await publishBytes<Artifact>(this.repo,this.store,this.agencyId,"finish",{requestId: input.requestId,key,checksum,sourceChecksum:template.checksum,attestation},key,bytes,"application/pdf"):await this.repo.call<Artifact>(this.agencyId, "finish", { requestId: input.requestId, key, checksum, sourceChecksum: template.checksum, attestation }));
    if(saved.checksum!==checksum||saved.sourceChecksum!==template.checksum)throw new DocumentFault("unavailable");
    return saved;
  }
  async download(id: string) {
    scope(this.agencyId, id);
    const artifact = await this.repo.call<Artifact>(this.agencyId, "artifact", { id });
    if (artifact.agencyId !== this.agencyId || artifact.id!==id) throw new DocumentFault("forbidden"); scopedKey(this.agencyId, artifact.key);
    const bytes = await this.store.get(artifact.key); if (sha256(bytes) !== artifact.checksum) throw new DocumentFault("conflict"); return bytes;
  }
  async preview(rentalId: string, requestId: string, amendmentId?:string) {
    scope(this.agencyId,rentalId,requestId);
    if(amendmentId!==undefined)scope(this.agencyId,amendmentId);
    if (!this.rendererSecret || !/^[a-f0-9]{64}$/.test(this.rendererSecret)) throw new DocumentFault("unavailable");
    const job = await this.repo.call<{ artifact: PreviewArtifact | null; snapshot: unknown; template: TemplateVersion; fingerprint: string; lease: string; input: { custom: Record<string,string>; issueDate: string } }>(this.agencyId,"preview-begin",{rentalId,requestId,...amendmentId?{amendmentId}:{}});
    if (job.artifact) return job.artifact;
    try {
    if (job.template.agencyId !== this.agencyId) throw new DocumentFault("forbidden");
    const config = amendmentConfiguration(capturedConfiguration(configuration(job.template.config),job.snapshot),job.snapshot);
    const values = resolveValues(job.snapshot,this.agencyId,rentalId,job.input.custom,job.input.issueDate);
    requiredValues({...config,mappings:config.mappings.filter(m=>m.field!=="contract.number")},values);
    const original = await this.store.get(job.template.originalKey);
    if (sha256(original) !== job.template.checksum) throw new DocumentFault("conflict");
    const bytes = await renderDocument({original,format:job.template.format,config,values,font:this.font,preview:true,...(this.converter ? {converter:this.converter} : {})});
    const checksum = sha256(bytes), key = objectKey(this.agencyId,"drafts",requestId,checksum,"pdf");
    await this.repo.call(this.agencyId,"preview-reserve",{rentalId,requestId,key,checksum,lease:job.lease,...amendmentId?{amendmentId}:{}});
    if(!admissionEnabled()) await this.store.put(key,bytes,"application/pdf");
    const attestation = createHmac("sha256",Buffer.from(this.rendererSecret,"hex")).update([this.agencyId,requestId,key,checksum,job.template.checksum,job.fingerprint].join("|")).digest("hex");
    if(admissionEnabled())return await publishBytes<PreviewArtifact>(this.repo,this.store,this.agencyId,"preview-finish",{rentalId,requestId,key,checksum,attestation,lease:job.lease,...amendmentId?{amendmentId}:{}},key,bytes,"application/pdf");
    return await this.repo.call<PreviewArtifact>(this.agencyId,"preview-finish",{rentalId,requestId,key,checksum,attestation,lease:job.lease,...amendmentId?{amendmentId}:{}});
    } catch(error) {
      await this.repo.call(this.agencyId,"preview-fail",{rentalId,requestId,lease:job.lease}).catch(()=>{});
      throw error;
    }
  }
  async downloadPreview(rentalId: string,requestId: string,amendmentId?:string) {
    scope(this.agencyId,rentalId,requestId);
    if(amendmentId!==undefined)scope(this.agencyId,amendmentId);
    const artifact = await this.repo.call<PreviewArtifact>(this.agencyId,"preview-artifact",{rentalId,requestId,...amendmentId?{amendmentId}:{}});
    if (!artifact || artifact.agencyId !== this.agencyId || artifact.rentalId !== rentalId) throw new DocumentFault("forbidden");
    scopedKey(this.agencyId,artifact.key);
    const bytes = await this.store.get(artifact.key);
    if (sha256(bytes) !== artifact.checksum) throw new DocumentFault("conflict");
    return bytes;
  }
}
