import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { briefSchema, readiness } from "@agency/tools";

const fixture = (n: string) => JSON.parse(readFileSync(`fixtures/briefs/${n}.json`, "utf8"));

describe("brief + readiness gate", () => {
  it("demo fixtures are valid and ready in mock mode", () => {
    for (const n of ["zahnarzt-demo", "handwerk-demo"]) {
      const b = briefSchema.parse(fixture(n));
      expect(readiness(b, { canWriteCopy: false })).toEqual([]);
    }
  });
  it("blocks a brief without copy (mock) or without any contact", () => {
    const b = briefSchema.parse({ ...fixture("handwerk-demo"), copy: undefined, business: { ...fixture("handwerk-demo").business, phone: undefined } });
    const missing = readiness(b, { canWriteCopy: false });
    expect(missing.some((m) => m.startsWith("copy"))).toBe(true);
    expect(missing.some((m) => m.includes("contact"))).toBe(true);
    expect(readiness(b, { canWriteCopy: true }).some((m) => m.startsWith("copy"))).toBe(false);
  });
});
