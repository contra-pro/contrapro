/** Keep error pages and redirected responses out of document previews. */
export async function pdfDownload(response:Response) {
 if(!response.ok||response.redirected||response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase()!=="application/pdf")throw Error("unavailable");
 const blob=await response.blob();
 if(await blob.slice(0,5).text()!=="%PDF-")throw Error("unavailable");
 return blob;
}
export async function actionValue(response:Response) {
 if(response.redirected)throw Error("unavailable");
 const result=await response.json();
 if(!response.ok||result?.ok!==true||!Object.hasOwn(result,"value"))throw Error(result?.ok===false?result.code??"unavailable":"unavailable");
 return result.value as unknown;
}
