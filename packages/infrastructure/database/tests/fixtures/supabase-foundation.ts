import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";

const root = new URL("../../../../../", import.meta.url);
const inventory = JSON.parse(readFileSync(new URL("scripts/d2-native-0022/baseline-sources.json", root), "utf8")) as {
  path: string;
  sha256: string;
}[];

export const supabaseFoundation = inventory.filter(({ path }) => /^supabase\/migrations\/\d{8}000[0-7]00_[a-z_]+\.sql$/.test(path));

export async function loadSupabaseFoundation(db: PGlite) {
  for (const { path } of supabaseFoundation) {
    const sql = readFileSync(new URL(path, root), "utf8");
    await db.exec(`BEGIN;\n${sql}\nCOMMIT;`);
  }
}
