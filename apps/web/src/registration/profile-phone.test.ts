import {expect,it} from "vitest";
import {profileInput} from "./profile-phone";
const value={firstName:"Test",lastName:"Local",callingCode:"212",phone:"06 12 34 56 78"};
it.each(["212","+212"])("accepts %s with a local number",callingCode=>{
 expect(profileInput({...value,callingCode})).toMatchObject({ok:true,value:{callingCode:"+212",phone:"+212612345678"}});
});
it("does not double prefix a stored phone",()=>{
 expect(profileInput({...value,phone:"+212612345678"})).toMatchObject({ok:true,value:{phone:"+212612345678"}});
});
it("points at the invalid country code",()=>{
 expect(profileInput({...value,callingCode:"00"})).toEqual({ok:false,errors:{callingCode:"invalid"}});
});
it("rejects a mismatched international number",()=>{
 expect(profileInput({...value,phone:"+33123456789"})).toEqual({ok:false,errors:{phone:"invalid"}});
});
