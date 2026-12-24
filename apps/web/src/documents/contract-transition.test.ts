import {expect,it,vi} from "vitest";
import type {SupabaseClient} from "@supabase/supabase-js";
import {billingError} from "../billing/repository";
import {SupabaseOperationsRepository} from "../operations/repository";
import {SupabaseSigningRepository} from "../signing/repository";
import {SupabaseDeliveryRepository} from "../delivery/repository";
import {SheetsRepository} from "../sheets/repository";
import {SupabaseDocumentRepository} from "./repository";
import {eligibleSigningArtifacts} from "../signing/model";
import type {Artifact} from "./model";

it("does not propose an ambiguous, draft or superseded PDF for signing",()=>{
  const issued={status:"issued",createdAt:"2026-12-20T12:00:00.000001Z",rentalVersion:4} as Artifact;
  const next={...issued,createdAt:"2026-12-20T12:00:00.000002Z"};
  expect(eligibleSigningArtifacts([issued,{...issued,id:"other"}],4)).toEqual([]);
  expect(eligibleSigningArtifacts([issued,next],4)).toEqual([next]);
  expect(eligibleSigningArtifacts([issued,{...next,rentalVersion:5}],4)).toEqual([]);
  expect(eligibleSigningArtifacts([{...issued,status:"draft"}],4)).toEqual([]);
});

it("classifies a permanent conflict without issuing a second RPC",async()=>{
  const rpc=vi.fn(async()=>({error:{code:"23P01"},data:null}));
  const client={rpc} as unknown as SupabaseClient;
  const fixture="ab".repeat(32);
  expect(billingError("23P01").code).toBe("conflict");
  for(const repo of [new SupabaseDocumentRepository(client),new SupabaseSigningRepository(client,fixture),
    new SupabaseOperationsRepository(client,fixture),new SupabaseDeliveryRepository(client,fixture),new SheetsRepository(client,fixture)]){
    rpc.mockClear();
    await expect(repo.call("10000000-0000-4000-8000-000000000001","list",{})).rejects.toMatchObject({code:"conflict"});
    expect(rpc).toHaveBeenCalledTimes(1);
  }
});
