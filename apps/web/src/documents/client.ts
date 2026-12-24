import type { Locale } from "../i18n/locales";
import {actionValue,pdfDownload} from "./response";
/** Only explicit business refusals establish that a new attempt is safe. */
export function documentOutcomeUncertain(error:unknown):boolean{
  return !(error instanceof Error&&["invalid","forbidden","conflict","not-found","unsupported","missing-values","conversion-failed","quota","restricted"].includes(error.message));
}
export async function sendDocument(locale: Locale, action: string, input: object = {}, binary = false): Promise<unknown> {
  if(['select','draft-configure'].includes(action))input={...input,requestId:('requestId'in input?input.requestId:crypto.randomUUID())};
  const response = await fetch(`/${locale}/app/document-action`, { method: "POST", redirect:"error", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, input }) });
  if (response.redirected) throw Error("unavailable");
  if (!response.ok) { const error = await response.json(); throw Error(error.code ?? "unavailable"); }
  return binary ? pdfDownload(response) : actionValue(response);
}
