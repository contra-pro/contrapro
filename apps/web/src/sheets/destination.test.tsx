// @vitest-environment jsdom
import {act} from "react";
import {createRoot} from "react-dom/client";
import {it,expect,vi} from "vitest";
import {SheetsDashboard} from "./workspace";
import {sheetsCopy} from "./copy";
const send=vi.hoisted(()=>vi.fn());
vi.mock("./client",()=>({sendSheets:send}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?:boolean}).IS_REACT_ACT_ENVIRONMENT=true;
it.each(["fr","ar"] as const)("requires a sheet of the current book including ID zero in %s",async locale=>{
 const div=document.createElement("div");document.body.append(div);const root=createRoot(div);
 send.mockImplementation(async(_l,action)=>action==="metadata"?{spreadsheetId:"BookA",sheets:[{sheetId:0,title:"Main"}]}:{connection:{enabled:false,revision:1,health:"active",destination:null},jobs:[]});
 try{
 await act(async()=>root.render(<SheetsDashboard locale={locale}/>));
 const book=div.querySelector<HTMLInputElement>("input[required]")!;
 const change=async(value:string)=>act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")!.set!.call(book,value);book.dispatchEvent(new Event("input",{bubbles:true}));});
 const save=()=>Array.from(div.querySelectorAll("button")).find(b=>b.textContent===sheetsCopy(locale).save)!;
 await change("BookA");
 const load=async()=>act(async()=>{book.form!.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true}));});
 await load();expect(save().disabled).toBe(true);
 const tab=book.form!.querySelector("select")!;
 await act(async()=>{tab.value="0";tab.dispatchEvent(new Event("change",{bubbles:true}));});
 expect(save().disabled).toBe(false);
 await change("BookB");expect(tab.options.length).toBe(1);expect(save().disabled).toBe(true);
 await load();expect(tab.options.length).toBe(1);expect(save().disabled).toBe(true);
 }finally{await act(async()=>root.unmount());div.remove();}
});
