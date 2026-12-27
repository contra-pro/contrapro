import { expect, it } from "vitest";
import { rentalDateTime } from "./presentation";

it.each(["fr", "ar"] as const)("localise l’horodatage PostgreSQL du document en %s", locale => {
  const label = rentalDateTime(locale, "2026-12-26T08:07:09.741809+00:00");
  expect(label).toContain(locale === "ar" ? "الدار البيضاء" : "Casablanca");
  // PostgreSQL local et tzdata 2026e du projet après la transition de septembre.
  expect(label).toMatch(/08:07|٠٨:٠٧/);
  expect(label).not.toContain("T08:");
});
