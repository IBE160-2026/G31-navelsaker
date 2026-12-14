/**
 * Testdata: kjøringer på scenario A–E slik backend gir dem, bygd fra fasiten i
 * `testdata/testfartoy-v1/` (fasitfeltene fra `expected.json`, varefeltene fra `input.json`).
 * Brukes bare av testene. Frontend regner ikke MRP, så fasiten er svaret fra API-et.
 */
import changeExamples from "../../../testdata/mrp-run-changes-examples.json";
import expected from "../../../testdata/testfartoy-v1/expected.json";
import input from "../../../testdata/testfartoy-v1/input.json";
import type {
  ItemResult,
  MrpException,
  MrpResult,
  MrpRun,
  PairDirection,
  RunChanges,
  WeekField,
} from "../api/mrp";

type Scenario = keyof typeof expected.scenarios;

/** `changes` for første kjøring: alle listene tomme. */
export function emptyChanges(): RunChanges {
  return {
    planned_orders: { added: [], removed: [] },
    exceptions: { added: [], resolved: [], paired: [] },
    cells: [],
  };
}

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

function makeRun(id: number, createdAt: string, result: MrpResult): MrpRun {
  return { id, created_at: createdAt, result, changes: emptyChanges() };
}

export function scenarioARun(
  id = 1,
  createdAt = new Date().toISOString(),
): MrpRun {
  return makeRun(id, createdAt, scenarioAResult());
}

/** Scenario B: byggenr. 2 framskyndet fra uke 16 til uke 14. */
export function scenarioBRun(
  id = 1,
  createdAt = new Date().toISOString(),
): MrpRun {
  return makeRun(id, createdAt, scenarioResult("B"));
}

export function scenarioCRun(
  id = 1,
  createdAt = new Date().toISOString(),
): MrpRun {
  return makeRun(id, createdAt, scenarioCResult());
}

/** Scenario E: mengde per for SKR-100 → SEK-110 endret fra 4 til 5. */
export function scenarioERun(
  id = 1,
  createdAt = new Date().toISOString(),
): MrpRun {
  return makeRun(id, createdAt, scenarioResult("E"));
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
  return makeRun(id, createdAt, result);
}

/** Overgangene i `testdata/mrp-run-changes-examples.json`, som «forrige-siste». */
export type ChangePair = keyof typeof changeExamples.examples;

/**
 * Verdiene i unionene i `api/mrp.ts`. `satisfies Record<…, true>` gjør at typesjekken i
 * `npm test` (`tsc -b`) feiler hvis en union får en verdi som mangler her, eller omvendt
 * (vedtak 8 i story 6.1).
 */
const EXCEPTION_TYPES = {
  LEAD_TIME_EXCEEDS_HORIZON: true,
  PAST_DUE_RELEASE: true,
} satisfies Record<MrpException["type"], true>;
const DIRECTIONS = {
  worsened: true,
  improved: true,
  changed: true,
} satisfies Record<PairDirection, true>;
const WEEK_FIELDS = {
  gross_requirements: true,
  scheduled_receipts: true,
  projected_on_hand: true,
  net_requirements: true,
  planned_order_receipts: true,
  planned_order_releases: true,
} satisfies Record<WeekField, true>;

function isOneOf(value: unknown, allowed: Record<string, true>): boolean {
  return typeof value === "string" && Object.hasOwn(allowed, value);
}

/**
 * Typevakten for endringene fra JSON-fila (R8, vedtak 8 i story 6.1): JSON-importen gir
 * `string` der typen har en union, så i stedet for `as RunChanges` sjekkes `type` i hver
 * melding, `direction` i hvert par og `field` i hver celle mot unionene. Kaster ved en ukjent
 * verdi, og når `changes` eller en av de fire listene mangler eller ikke er en liste. De
 * andre nøklene sjekkes av kontrakttestene mot `mrp-run-changes-keys.json`.
 */
export function assertRunChanges(value: unknown): asserts value is RunChanges {
  const changes = value as {
    exceptions?: {
      added?: { type?: unknown }[];
      resolved?: { type?: unknown }[];
      paired?: {
        before?: { type?: unknown };
        after?: { type?: unknown };
        direction?: unknown;
      }[];
    };
    cells?: { field?: unknown }[];
  };
  const exceptions = changes?.exceptions;
  const lists = {
    "exceptions.added": exceptions?.added,
    "exceptions.resolved": exceptions?.resolved,
    "exceptions.paired": exceptions?.paired,
    cells: changes?.cells,
  };
  for (const [name, list] of Object.entries(lists)) {
    if (!Array.isArray(list)) {
      throw new Error(`${name} i changes er ikke en liste`);
    }
  }
  const pairs = exceptions?.paired ?? [];
  const types = [
    ...(exceptions?.added ?? []),
    ...(exceptions?.resolved ?? []),
    ...pairs.flatMap((pair) => [pair.before, pair.after]),
  ].map((exception) => exception?.type);
  for (const type of types) {
    if (!isOneOf(type, EXCEPTION_TYPES)) {
      throw new Error(`ukjent meldingstype i changes: ${String(type)}`);
    }
  }
  for (const { direction } of pairs) {
    if (!isOneOf(direction, DIRECTIONS)) {
      throw new Error(`ukjent direction i changes: ${String(direction)}`);
    }
  }
  for (const { field } of changes?.cells ?? []) {
    if (!isOneOf(field, WEEK_FIELDS)) {
      throw new Error(`ukjent field i changes: ${String(field)}`);
    }
  }
}

/**
 * `run` med `changes` som API-et gir etter overgangen `pair`, for eksempel `"A-B"` for B etter
 * A (FR-17). Endringene er ekte svar fra `compare_runs`, lest fra
 * `testdata/mrp-run-changes-examples.json`. Backendtesten `{pair}-FR-17-eksempler` sjekker
 * fila mot `compare_runs`, så frontend regner aldri endringer selv, heller ikke i testene.
 */
export function withChanges(run: MrpRun, pair: ChangePair): MrpRun {
  const changes: unknown = structuredClone(changeExamples.examples[pair]);
  assertRunChanges(changes);
  return { ...run, changes };
}
