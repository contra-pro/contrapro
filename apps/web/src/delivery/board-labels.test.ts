import {it,expect,vi,beforeEach} from "vitest";
import {boardLabels} from "./board-labels";
import type {DeliveryJob} from "./model";
const {rental,customer}=vi.hoisted(()=>({rental:vi.fn(),customer:vi.fn()}));
vi.mock("../rentals/data",()=>({rentalDetail:rental}));
vi.mock("../clients/data",()=>({clientDetail:customer}));
const id="11111111-1111-4111-8111-111111111111",client_id="22222222-2222-4222-8222-222222222222";
const db={} as Parameters<typeof boardLabels>[0];
const items=[{rentalId:id},{rentalId:id},{}] as DeliveryJob[];
const page={items,total:3};
const detail={id,client_id,agency_id:"A",contract_number:"CTR-2026-0003"};
beforeEach(()=>{rental.mockReset().mockResolvedValue(detail);customer.mockReset().mockResolvedValue({id:client_id,firstName:"Salma",lastName:"Test",phone:"private"});});
it("projects only permitted names and references once per rental",async()=>{
 const result=await boardLabels(db,"A",page);
 expect(rental).toHaveBeenCalledTimes(1);
 expect(customer).toHaveBeenCalledTimes(1);
 expect(customer).toHaveBeenCalledWith(db,"A",client_id);
 expect(result.items[0]).toEqual({rentalId:id,contractNumber:detail.contract_number,customerName:"Salma Test"});
 expect(result.items[1]).toEqual(result.items[0]);
 expect(result.items[2]).toEqual({});
});
it("does not resolve clients across agencies or reuse a previous response",async()=>{
 await boardLabels(db,"A",page);
 customer.mockClear();
 expect(await boardLabels(db,"B",page)).toEqual(page);
 expect(customer).not.toHaveBeenCalled();
});
it("retains deliveries on denied reads",async()=>{
 customer.mockRejectedValue(new Error());
 expect((await boardLabels(db,"A",page)).items[0]).toEqual({rentalId:id,contractNumber:detail.contract_number});
 rental.mockRejectedValue(new Error());
 expect(await boardLabels(db,"A",page)).toEqual(page);
});
