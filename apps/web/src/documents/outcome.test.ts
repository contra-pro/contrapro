import { expect,it } from "vitest";import { documentOutcomeUncertain } from "./client";
it.each([Error("command-pending"),Error("unavailable"),new TypeError("Failed to fetch"),new SyntaxError("Unexpected end"),Error("unknown"),null])("retains the identity for an indeterminate outcome",error=>{expect(documentOutcomeUncertain(error)).toBe(true);});
it.each(["invalid","forbidden","conflict","not-found","unsupported","missing-values","conversion-failed","quota","restricted"])("recognizes explicit business rejection %s",code=>{expect(documentOutcomeUncertain(Error(code))).toBe(false);});
