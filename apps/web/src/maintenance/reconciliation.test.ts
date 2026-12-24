import {afterEach,expect,it,vi} from "vitest";
import {DeliveryFault} from "../delivery/model";
const jobs=vi.hoisted(()=>({delivery:vi.fn(),sheets:vi.fn()}));
vi.mock("server-only",()=>({}));
vi.mock("../delivery/runtime",()=>({deliveryConfig:vi.fn(),workerRepository:vi.fn(),createDeliveryWorker:()=>({reconcile:jobs.delivery})}));
vi.mock("../sheets/runtime",()=>({sheetsConfig:vi.fn(),sheetsServices:()=>({worker:{reconcile:jobs.sheets}})}));
import {executeTask} from "./runtime";
afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks();});
it.each([["uncertain",true,1],["uncertain",false,0],["forbidden",true,0]] as const)(
 "delivery %s with Sheets enabled=%s preserves failure and respects gates",async(code,enabled,count)=>{
  vi.stubEnv("CONTRATPRO_DELIVERY_VERIFIED","true");
  vi.stubEnv("CONTRATPRO_RESEND_VERIFIED","true");
  vi.stubEnv("CONTRATPRO_SHEETS_VERIFIED",String(enabled));
  const call=vi.fn().mockResolvedValue({delivery:"d",sheets:{agencyId:"a",contractId:"c"}});
  const fault=new DeliveryFault(code);
  jobs.delivery.mockRejectedValueOnce(fault);
  await expect(executeTask("reconcile",{call})).rejects.toBe(fault);
  expect(call).toHaveBeenCalledTimes(1);
  expect(call).toHaveBeenCalledWith("reconcile-next");
  expect(jobs.delivery).toHaveBeenCalledTimes(1);
  expect(jobs.sheets).toHaveBeenCalledTimes(count);
  if(count)expect(jobs.sheets).toHaveBeenCalledWith("a","c");
 });