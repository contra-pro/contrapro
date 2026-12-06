import { createHmac } from "node:crypto";
import { expect,it,vi } from "vitest";
import { ResendAdapter,authenticateResend,correlatedJob } from "./resend";
import type { Material } from "./model";
const m:Material={version:1,locale:"fr",agencyName:"Agence",recipient:"client@example.test",replyTo:"agency@example.test",purpose:"invitation",link:"https://app.example.test/fr/sign#token=private",code:null,expiresAt:"2030-01-01",reference:"CTR-1"};
it("preserves the branded sender and validates its underlying mailbox before transport", async () => {
 const from = "SmartRentSign <notifications@mail.smartrentsign.com>";
 const send = vi.fn<typeof fetch>(async () => Response.json({ id: "fixture" }));
 const adapter = (sender: string) => new ResendAdapter({ enabled: true, apiKey: "re_fixture", from: sender }, send);
 expect((await adapter(from).send("job", m)).state).toBe("accepted");
 expect(JSON.parse(String(send.mock.calls[0]?.[1]?.body)).from).toBe(from);
 await expect(adapter("SmartRentSign <sender@resend.dev>").send("job", m)).rejects.toThrow("unavailable");
 await expect(adapter(from + "\r\nBcc:other@example.test").send("job", m)).rejects.toThrow("invalid");
 expect(send).toHaveBeenCalledTimes(1);
});
it("accepts only one exact job correlation tag and never guesses from recipient data",()=>{
 const id="11111111-1111-4111-8111-111111111111";
 expect(correlatedJob([{name:"delivery_job",value:id}])).toBe(id);expect(correlatedJob({delivery_job:id})).toBe(id);
 expect(correlatedJob([{name:"delivery_job",value:id},{name:"delivery_job",value:id}])).toBeUndefined();expect(correlatedJob({email:id})).toBeUndefined();
});
it("never sends before configuration acceptance and never emails verification codes",async()=>{const send=vi.fn();await expect(new ResendAdapter({enabled:false,apiKey:"re_test",from:"sender@example.test"},send).send("job",m)).rejects.toThrow("unavailable");await expect(new ResendAdapter({enabled:true,apiKey:"re_test",from:"sender@resend.dev"},send).send("job",m)).rejects.toThrow("unavailable");await expect(new ResendAdapter({enabled:true,apiKey:"re_test",from:"sender@example.test"},send).send("job",{...m,purpose:"verification-code",link:null,code:"12345678"})).rejects.toThrow("invalid");expect(send).not.toHaveBeenCalled();});
it("distinguishes acceptance, definite rejection and uncertain effects",async()=>{for(const [response,state] of [[new Response('{"id":"provider-id"}',{status:200}),"accepted"],[new Response("private error",{status:422}),"failed"],[new Response("private error",{status:500}),"uncertain"]] as const){const send=vi.fn(async()=>response);const outcome=await new ResendAdapter({enabled:true,apiKey:"re_test",from:"sender@example.test"},send).send("job",m);expect(outcome.state).toBe(state);expect(JSON.stringify(outcome)).not.toContain("private error");expect((send.mock.calls[0] as unknown as [string,RequestInit])[1].headers).toMatchObject({"Idempotency-Key":"contratpro/job"});}});
it("authenticates exact Svix bytes and rejects tampering/stale signatures",()=>{const secret=Buffer.alloc(32,7),key=`whsec_${secret.toString("base64")}`,jobId="11111111-1111-4111-8111-111111111111",raw=Buffer.from(JSON.stringify({type:"email.delivered",created_at:"2026-11-24T00:00:00Z",data:{email_id:"email-id",tags:{delivery_job:jobId}}})),now=Date.parse("2026-11-24T00:00:00Z"),timestamp=String(now/1000),id="msg_fixture";
  const sig=createHmac("sha256",secret).update(`${id}.${timestamp}.`).update(raw).digest("base64"),headers=new Headers({"svix-id":id,"svix-timestamp":timestamp,"svix-signature":`v1,${sig}`});expect(authenticateResend(raw,headers,[key],now)).toMatchObject({state:"delivered",jobId});expect(authenticateResend(Buffer.from("changed"),headers,[key],now)).toBeNull();expect(authenticateResend(raw,headers,[key],now+301000)).toBeNull();});
