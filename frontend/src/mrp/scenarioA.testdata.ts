/**
 * Testdata: kjøringer på scenario A og C slik backend gir dem, bygd fra fasiten i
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
