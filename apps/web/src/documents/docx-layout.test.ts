import {expect,it} from "vitest";
import {docxLayout} from "./docx-layout";
const source=new File(["abc"],"source.docx");
const config={sha256:"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",locale:"fr",custom:[],mappings:[],signatures:[{party:"agency",x:10,y:10,width:120,height:45,page:2}]};
const layout=(data:object)=>new File([JSON.stringify({...config,...data})],"layout.json");
it("binds a portable layout to exact source bytes",async()=>{
  expect((await docxLayout(source,layout({}))).signatures).toEqual(config.signatures);
  await expect(docxLayout(new File(["xyz"],source.name),layout({}))).rejects.toThrow();
});
it.each([{clauseVersions:[]},{agencyId:"other"},{signatures:[{...config.signatures[0],page:-1}]},{locale:["ar"]}])("rejects foreign references and invalid geometry",async value=>{
  await expect(docxLayout(source,layout(value))).rejects.toThrow();
});
