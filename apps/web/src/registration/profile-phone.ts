import {personalInput,type PersonalProfile} from "./model";
export function formatCode(text:string){
 const code=text.trim();
 return /^[1-9]\d{0,2}$/.test(code)?"+"+code:code;
}
export function profileInput(value:PersonalProfile):ReturnType<typeof personalInput>{
 const callingCode=formatCode(value.callingCode);
 const p=personalInput({...value,callingCode});
 if(p.ok)return p;
 const errors={...p.errors};
 if(!/^\+[1-9]\d{0,2}$/.test(callingCode)){
   errors.callingCode=callingCode?"invalid":"required";
   delete errors.phone;
 }
 if(!value.phone.trim())errors.phone="required";
 return {ok:false,errors};
}
