import type { Locale } from "../i18n/locales";
import { isUuid } from "../../../../packages/application/src/agency-management";

export type MutationFeedback = "created" | "saved" | "archived";
type Directory = "clients" | "vehicles";
type RecordRevision = { id: string; version: number };

export function recordPagePath(directory: Directory, locale: Locale, id?: string) {
  return `/${locale}/app/${directory}${id ? `/${id}` : ""}`;
}

export function navigateAfterMutation(path: string) {
  try { window.location.replace(path); }
  catch { /* The confirmed screen still links to the destination. */ }
}

export function mutationFeedbackCookie(directory: Directory, id?: string) {
  return `contratpro_${directory}_${id ? "saved" : "list"}`;
}

export function mutationFeedbackValue(kind: MutationFeedback, locale: Locale, scope: string, record?: RecordRevision) {
  return `${kind}|${locale}|${scope}|${record?.id ?? ""}|${record?.version ?? ""}`;
}

export function readMutationFeedback(value: string | undefined, locale: Locale, scope: string, record?: RecordRevision): MutationFeedback | null {
  const kind = record ? "saved" : "archived";
  return value === mutationFeedbackValue(kind, locale, scope, record) ? kind : null;
}

export async function readListMutationFeedback<T extends RecordRevision>(value: string | undefined, locale: Locale, scope: string,
  load: (id: string) => Promise<T | null>): Promise<{ kind: "created"; record: T } | { kind: "archived" } | null> {
  if (readMutationFeedback(value, locale, scope) === "archived") return { kind: "archived" };
  if (!value) return null;
  const [, , , id, rawVersion] = value.split("|");
  const version = Number(rawVersion);
  if (!isUuid(id) || !Number.isSafeInteger(version) || version < 1 ||
      value !== mutationFeedbackValue("created", locale, scope, { id, version })) return null;
  try {
    const record = await load(id);
    return record?.id === id && record.version >= version ? { kind: "created", record } : null;
  } catch { return null; }
}

export function mutationFeedback(directory: Directory, kind: MutationFeedback, locale: Locale, scope: string, origin: string, record?: RecordRevision) {
  const detailId = kind === "saved" ? record?.id : undefined;
  return {
    name: mutationFeedbackCookie(directory, detailId),
    value: mutationFeedbackValue(kind, locale, scope, record),
    options: { path: recordPagePath(directory, locale, detailId), sameSite: "lax" as const,
      httpOnly: true, secure: origin.startsWith("https://"), maxAge: 60 },
  };
}
