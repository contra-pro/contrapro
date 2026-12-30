import type { Amendment } from "../rentals/amendments";
import type { Artifact } from "../documents/model";
import type { Session } from "./model";

type Link = Pick<Amendment,"rentalId"|"state"|"baseVersion"|"appliedVersion"|"artifactId"|"sessionId"|"rootSessionId">;
type Pdf = Pick<Artifact,"id"|"agencyId"|"rentalId"|"rentalVersion"|"status">;
type Signature = Pick<Session,"id"|"agencyId"|"rentalId"|"artifactId"|"state">;

export function appliedFor(rows: Link[], id: string, version: number | undefined) {
  return rows.filter(a => a.rentalId === id && a.state === "applied" && a.appliedVersion === version);
}

// Guidance only. Application advances the rental version after the PDF was signed.
export function signedThroughAmendment(rows: Link[], id: string, version: number | undefined,
  documents: Pdf[], sessions: Signature[] | null): boolean {
  const matches = appliedFor(rows,id,version);
  const a = matches[0];
  if (!sessions || matches.length !== 1 || !a?.artifactId || !a.sessionId || a.sessionId === a.rootSessionId) return false;
  const issued = documents.filter(d => d.rentalId === id && d.status === "issued");
  if (issued.some(d => d.rentalVersion === version)) return false;
  const pdf = issued.find(d => d.id === a.artifactId && d.rentalVersion === a.baseVersion);
  if (!pdf) return false;
  const completed = sessions.filter(s => s.rentalId === id && s.agencyId === pdf.agencyId && s.state === "completed");
  return completed.some(s => s.id === a.sessionId && s.artifactId === pdf.id) &&
    completed.some(s => s.id === a.rootSessionId && s.artifactId !== pdf.id &&
      issued.some(d => d.id === s.artifactId && d.agencyId === pdf.agencyId));
}
