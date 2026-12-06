import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { supabaseFoundation } from "./fixtures/supabase-foundation";

const root = new URL("../../../../", import.meta.url);
const native = new URL("supabase/migrations/", root);
const inventory = JSON.parse(readFileSync(new URL("supabase/migration-candidates/development-history-0029-0032.json", root), "utf8")) as {
  automaticReplayAuthorized: boolean;
  historyRows: number;
  applied: { version: string; path: string; sha256: string }[];
  superseded: { version: string; path: string; sha256: string }[];
};
const sha256 = (path: string) => createHash("sha256").update(readFileSync(new URL(path, root))).digest("hex");

it("limits automatic discovery to the exact audited 0000–0007 foundation", () => {
  expect(supabaseFoundation).toHaveLength(8);
  expect(readdirSync(native).sort()).toEqual(supabaseFoundation.map(({ path }) => path.split("/").at(-1)).sort());
  for (const { path, sha256: expected } of supabaseFoundation) expect(sha256(path), path).toBe(expected);
});

it("pins the Dev-only applied suffix and keeps superseded SQL out of migration discovery", () => {
  expect(inventory.automaticReplayAuthorized).toBe(false);
  expect(inventory.historyRows).toBe(33);
  expect(inventory.applied.map(({ version }) => version)).toEqual([
    "20261201002900", "20261202003000", "20261205003100", "20261206003200",
  ]);
  expect(inventory.superseded.map(({ version }) => version)).toEqual(inventory.applied.slice(1).map(({ version }) => version));
  const known = [...inventory.applied, ...inventory.superseded];
  expect(new Set(known.map(({ path }) => path)).size).toBe(known.length);
  for (const { path, version, sha256: expected } of known) {
    expect(path).toMatch(new RegExp(`^supabase/migration-candidates/[^/]+/${version}_[a-z_]+\\.sql$`));
    expect(sha256(path), path).toBe(expected);
  }
  expect(inventory.applied[1]?.path).toContain("sql-editor-0030-bridge-v2");
});
