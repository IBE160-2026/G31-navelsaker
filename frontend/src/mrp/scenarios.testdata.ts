/**
 * Testdata: kjøringer på scenario A, C og D slik backend gir dem, bygd fra fasiten i
 * `testdata/testfartoy-v1/` (fasitfeltene fra `expected.json`, varefeltene fra `input.json`).
 * Brukes bare av testene. Frontend regner ikke MRP, så fasiten er svaret fra API-et.
 */
import expected from "../../../testdata/testfartoy-v1/expected.json";
import input from "../../../testdata/testfartoy-v1/input.json";
import type { ItemResult, MrpResult, MrpRun } from "../api/mrp";

type Scenario = keyof typeof expected.scenarios;

/**
 * Kjøringen for et scenario. `onHand` overstyrer lageret for varene som scenarioet endrer
 * (C: GIR-220 = 0). `exceptions` står i fasitens rekkefølge, som ikke er kjernens.
 * `past_due_requirements` er tom, som i backend når ingen forelder har forfalte forslag. D
 * overstyrer den. Nøklene sjekkes mot `testdata/mrp-run-keys.json` (`mrp.contract.test.ts`).
 */
function scenarioResult(
  scenario: Scenario,
  onHand: Record<string, number> = {},
): MrpResult {
  const fasit = expected.scenarios[scenario];
  const items: Record<string, ItemResult> = {};
  for (const [id, values] of Object.entries(fasit.items)) {
    const raw = input.items.find((candidate) => candidate.id === id);
    if (!raw) throw new Error(`${id} finnes ikke i input.json`);
    items[id] = {
      name: raw.name,
      source: raw.source as ItemResult["source"],
      unit: raw.unit,
      lead_time_weeks: raw.lead_time_weeks,
      on_hand: onHand[id] ?? raw.on_hand,
      lot_sizing: raw.lot_sizing as ItemResult["lot_sizing"],
      past_due_requirements: [],
      ...structuredClone(values),
    };
  }
  return {
    items,
    exceptions: structuredClone(fasit.exceptions) as MrpResult["exceptions"],
  };
}

export function scenarioAResult(): MrpResult {
  return scenarioResult("A");
}

/** Scenario C: som A, men GIR-220 har lager 0. */
export function scenarioCResult(): MrpResult {
  return scenarioResult("C", { "GIR-220": 0 });
}

export function scenarioARun(
  id = 1,
  createdAt = new Date().toISOString(),
): MrpRun {
  return { id, created_at: createdAt, result: scenarioAResult() };
}

export function scenarioCRun(
  id = 1,
  createdAt = new Date().toISOString(),
): MrpRun {
  return { id, created_at: createdAt, result: scenarioCResult() };
}

/**
 * `past_due_requirements` i scenario D, satt for hånd med de samme tallene som backendtesten
 * (`test_fr15_d_past_due_requirements`). Fasiten har ikke feltet, og frontend regner ikke MRP.
 */
const D_PAST_DUE: Record<string, ItemResult["past_due_requirements"]> = {
  "GIR-220": [{ parent: "MAS-200", quantity: 1 }],
  "MOT-210": [{ parent: "MAS-200", quantity: 1 }],
  "SEK-110": [{ parent: "SKR-100", quantity: 4 }],
  "STY-310": [{ parent: "DEK-300", quantity: 1 }],
  "PLT-900": [
    { parent: "DEK-300", quantity: 8 },
    { parent: "SEK-110", quantity: 18 },
    { parent: "STY-310", quantity: 4 },
  ],
  "PRF-910": [{ parent: "SEK-110", quantity: 30 }],
  "VIN-920": [{ parent: "STY-310", quantity: 1 }],
};

/** Scenario D: byggenr. 1 flyttet til uke 4, med `past_due_requirements` for alle varer. */
export function scenarioDRun(
  id = 1,
  createdAt = new Date().toISOString(),
): MrpRun {
  const result = scenarioResult("D");
  for (const [itemId, item] of Object.entries(result.items)) {
    item.past_due_requirements = D_PAST_DUE[itemId] ?? [];
  }
  return { id, created_at: createdAt, result };
}
