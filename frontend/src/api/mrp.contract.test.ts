/**
 * Tiltak 14 fra retrospektiven av epic 3 (R1): testdataene og typen `ItemResult` har de samme
 * nøklene som `testdata/mrp-run-keys.json`. Backendtesten `{s}-FR-9-kontrakt` sjekker ekte
 * svar fra API-et mot den samme fila, så et feltnavn kan ikke endres i bare én ende.
 */
import { describe, expect, it } from "vitest";
import contract from "../../../testdata/mrp-run-keys.json";
import {
  scenarioARun,
  scenarioCRun,
  scenarioDRun,
} from "../mrp/scenarios.testdata";
import { type ItemResult, isMrpRun, type MrpRun } from "./mrp";

/**
 * Alle nøklene i `ItemResult`. `satisfies` gjør at typesjekken i `npm run build` (`tsc -b`)
 * feiler hvis typen får et felt som mangler her, eller omvendt. `npm test` typesjekker ikke.
 * Testen under binder lista til fila.
 */
const ITEM_KEYS = {
  name: true,
  source: true,
  unit: true,
  lead_time_weeks: true,
  on_hand: true,
  lot_sizing: true,
  low_level_code: true,
  gross_requirements: true,
  scheduled_receipts: true,
  projected_on_hand: true,
  net_requirements: true,
  planned_order_receipts: true,
  planned_order_releases: true,
  planned_orders: true,
  past_due_requirements: true,
} satisfies Record<keyof ItemResult, true>;

function keys(value: object): string[] {
  return Object.keys(value).sort();
}

function deviations(run: MrpRun): string[] {
  const found: [string, string[], string[]][] = [
    ["kjøring", keys(run), contract.run],
    ["resultat", keys(run.result), contract.result],
  ];
  for (const [itemId, item] of Object.entries(run.result.items)) {
    found.push([itemId, keys(item), contract.item]);
    for (const requirement of item.past_due_requirements ?? []) {
      found.push([
        `${itemId}.past_due_requirements`,
        keys(requirement),
        contract.past_due_requirement,
      ]);
    }
  }
  return found.flatMap(([where, actual, expected]) => {
    const missing = expected.filter((key) => !actual.includes(key));
    const extra = actual.filter((key) => !expected.includes(key));
    return missing.length || extra.length
      ? [`${where}: mangler [${missing}], ekstra [${extra}]`]
      : [];
  });
}

describe("FR-9: kontrakten for en lagret kjøring (testdata/mrp-run-keys.json)", () => {
  it("typen ItemResult har nøklene i fila", () => {
    expect(keys(ITEM_KEYS)).toEqual([...contract.item].sort());
  });

  it.each([
    ["A", scenarioARun],
    ["C", scenarioCRun],
    ["D", scenarioDRun],
  ])("testdataene for scenario %s har nøklene i fila", (_, makeRun) => {
    expect(deviations(makeRun())).toEqual([]);
  });

  it("scenario D har minst én oppføring i past_due_requirements", () => {
    const items = Object.values(scenarioDRun().result.items);
    expect(
      items.some((item) => (item.past_due_requirements ?? []).length > 0),
    ).toBe(true);
  });
});

describe("FR-9: isMrpRun (R3)", () => {
  const valid = () => scenarioARun(1);
  const without = (field: string) => {
    const run: Record<string, unknown> = { ...valid() };
    delete run[field];
    return run;
  };
  const withResult = (result: Record<string, unknown>) => ({
    ...valid(),
    result: { ...valid().result, ...result },
  });

  it("godtar en kjøring", () => {
    expect(isMrpRun(valid())).toBe(true);
  });

  it.each([
    ["null", null],
    ["en liste", []],
    ["en tekst", "<!doctype html>"],
    ["id som tekst", { ...valid(), id: "1" }],
    ["uten created_at", without("created_at")],
    ["uten result", without("result")],
    ["result som liste", { ...valid(), result: [] }],
    ["items som liste", withResult({ items: [] })],
    ["items som null", withResult({ items: null })],
    ["uten exceptions", withResult({ exceptions: undefined })],
    ["exceptions som objekt", withResult({ exceptions: {} })],
  ])("avviser %s", (_, value) => {
    expect(isMrpRun(value)).toBe(false);
  });
});
