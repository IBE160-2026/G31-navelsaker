/**
 * Tiltak 14 fra retrospektiven av epic 3 (R1): testdataene og typen `ItemResult` har de samme
 * nøklene som `testdata/mrp-run-keys.json`, og typene for `changes` og testdataene med endringer
 * de samme som `testdata/mrp-run-changes-keys.json` (PR #34). Backendtesten `{s}-FR-9-kontrakt` sjekker ekte
 * svar fra API-et mot den samme fila, så et feltnavn kan ikke endres i bare én ende.
 */
import { describe, expect, it } from "vitest";
import changeExamples from "../../../testdata/mrp-run-changes-examples.json";
import changesContract from "../../../testdata/mrp-run-changes-keys.json";
import contract from "../../../testdata/mrp-run-keys.json";
import {
  assertRunChanges,
  type ChangePair,
  scenarioARun,
  scenarioCRun,
  scenarioDRun,
  withChanges,
} from "../mrp/scenarios.testdata";
import {
  type ChangedCell,
  type ChangedOrder,
  type ExceptionPair,
  type ItemResult,
  isMrpRun,
  type MrpRun,
  type RunChanges,
} from "./mrp";

/**
 * Alle nøklene i `ItemResult`. `satisfies` gjør at typesjekken i `npm run build` (`tsc -b`)
 * og `npm test` feiler hvis typen får et felt som mangler her, eller omvendt. Testen under
 * binder lista til fila.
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

/** Nøklene i typene for `changes`, bundet til `mrp-run-changes-keys.json` på samme måte. */
const CHANGES_KEYS = {
  planned_orders: true,
  exceptions: true,
  cells: true,
} satisfies Record<keyof RunChanges, true>;
const PLANNED_ORDERS_KEYS = {
  added: true,
  removed: true,
} satisfies Record<keyof RunChanges["planned_orders"], true>;
const EXCEPTIONS_KEYS = {
  added: true,
  resolved: true,
  paired: true,
} satisfies Record<keyof RunChanges["exceptions"], true>;
const ORDER_KEYS = {
  item: true,
  quantity: true,
  receipt_week: true,
  release_week: true,
} satisfies Record<keyof ChangedOrder, true>;
const PAIR_KEYS = {
  before: true,
  after: true,
  direction: true,
} satisfies Record<keyof ExceptionPair, true>;
const CELL_KEYS = {
  item: true,
  field: true,
  week: true,
  before: true,
  after: true,
} satisfies Record<keyof ChangedCell, true>;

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

/**
 * Alle de ekte svarene fra `compare_runs` i `testdata/mrp-run-changes-examples.json`. C→B og
 * A→C har til sammen minst én oppføring i hver liste.
 */
function changedRuns(): MrpRun[] {
  return (Object.keys(changeExamples.examples) as ChangePair[]).map((pair) =>
    withChanges(scenarioARun(), pair),
  );
}

function changesDeviations(changes: RunChanges): string[] {
  const found: [string, string[], string[]][] = [
    ["changes", keys(changes), changesContract.changes],
    [
      "planned_orders",
      keys(changes.planned_orders),
      changesContract.planned_orders,
    ],
    ["exceptions", keys(changes.exceptions), changesContract.exceptions],
  ];
  for (const name of ["added", "removed"] as const) {
    for (const order of changes.planned_orders[name]) {
      found.push([
        `planned_orders.${name}`,
        keys(order),
        changesContract.order,
      ]);
    }
  }
  for (const pair of changes.exceptions.paired) {
    found.push(["exceptions.paired", keys(pair), changesContract.pair]);
  }
  for (const cell of changes.cells) {
    found.push(["cells", keys(cell), changesContract.cell]);
  }
  return found.flatMap(([where, actual, expected]) => {
    const missing = expected.filter((key) => !actual.includes(key));
    const extra = actual.filter((key) => !expected.includes(key));
    return missing.length || extra.length
      ? [`${where}: mangler [${missing}], ekstra [${extra}]`]
      : [];
  });
}

describe("FR-17: kontrakten for changes (testdata/mrp-run-changes-keys.json)", () => {
  it.each([
    ["changes", CHANGES_KEYS, changesContract.changes],
    ["planned_orders", PLANNED_ORDERS_KEYS, changesContract.planned_orders],
    ["exceptions", EXCEPTIONS_KEYS, changesContract.exceptions],
    ["order", ORDER_KEYS, changesContract.order],
    ["pair", PAIR_KEYS, changesContract.pair],
    ["cell", CELL_KEYS, changesContract.cell],
  ])("typen for %s har nøklene i fila", (_, typeKeys, fileKeys) => {
    expect(keys(typeKeys)).toEqual([...fileKeys].sort());
  });

  it("alle eksemplene fra compare_runs har nøklene i fila", () => {
    for (const run of changedRuns()) {
      expect(changesDeviations(run.changes)).toEqual([]);
    }
  });

  it("eksemplene har til sammen minst én oppføring i hver liste", () => {
    const lists = changedRuns().map(({ changes }) => [
      changes.planned_orders.added,
      changes.planned_orders.removed,
      changes.exceptions.added,
      changes.exceptions.resolved,
      changes.exceptions.paired,
      changes.cells,
    ]);
    for (let index = 0; index < 6; index++) {
      expect(lists.some((list) => list[index].length > 0)).toBe(true);
    }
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
    ["uten changes", without("changes")],
    ["changes som liste", { ...valid(), changes: [] }],
    ["result som liste", { ...valid(), result: [] }],
    ["items som liste", withResult({ items: [] })],
    ["items som null", withResult({ items: null })],
    ["uten exceptions", withResult({ exceptions: undefined })],
    ["exceptions som objekt", withResult({ exceptions: {} })],
  ])("avviser %s", (_, value) => {
    expect(isMrpRun(value)).toBe(false);
  });
});

describe("FR-17, R8: typevakten for changes i testdataene", () => {
  /** En kopi av eksemplet C-B, som har både meldingspar og celler. */
  const example = () => structuredClone(changeExamples.examples["C-B"]);

  it("godtar alle eksemplene fra compare_runs", () => {
    for (const pair of Object.keys(changeExamples.examples) as ChangePair[]) {
      expect(() =>
        assertRunChanges(structuredClone(changeExamples.examples[pair])),
      ).not.toThrow();
    }
  });

  it.each([
    [
      "direction: sideways",
      (changes: ReturnType<typeof example>) => {
        changes.exceptions.paired[0].direction = "sideways";
      },
      /direction.*sideways/,
    ],
    [
      "ukjent field i en celle",
      (changes: ReturnType<typeof example>) => {
        changes.cells[0].field = "on_hand";
      },
      /field.*on_hand/,
    ],
    [
      "ukjent type i et meldingspar",
      (changes: ReturnType<typeof example>) => {
        changes.exceptions.paired[0].after.type = "UNKNOWN";
      },
      /meldingstype.*UNKNOWN/,
    ],
  ])("kaster ved %s", (_, change, message) => {
    const changes = example();
    expect(changes.exceptions.paired.length).toBeGreaterThan(0);
    expect(changes.cells.length).toBeGreaterThan(0);
    change(changes);
    expect(() => assertRunChanges(changes)).toThrow(message);
  });

  it.each([
    [
      "ukjent type i en ny melding",
      (changes: ReturnType<typeof example>) => {
        (changes.exceptions.added as unknown[]).push({
          ...changes.exceptions.paired[0].after,
          type: "UNKNOWN",
        });
      },
      /meldingstype.*UNKNOWN/,
    ],
    [
      "ukjent type i en løst melding",
      (changes: ReturnType<typeof example>) => {
        (changes.exceptions.resolved as unknown[]).push({
          ...changes.exceptions.paired[0].before,
          type: "UNKNOWN",
        });
      },
      /meldingstype.*UNKNOWN/,
    ],
    [
      "ukjent type i before i et par",
      (changes: ReturnType<typeof example>) => {
        changes.exceptions.paired[0].before.type = "UNKNOWN";
      },
      /meldingstype.*UNKNOWN/,
    ],
  ])("kaster ved %s", (_, change, message) => {
    const changes = example();
    change(changes);
    expect(() => assertRunChanges(changes)).toThrow(message);
  });

  it.each([
    ["null", null, /exceptions\.added.*ikke en liste/],
    ["et tall", 3, /exceptions\.added.*ikke en liste/],
    ["et tomt objekt", {}, /exceptions\.added.*ikke en liste/],
    [
      "cells som ikke er en liste",
      { ...example(), cells: {} },
      /cells.*ikke en liste/,
    ],
  ])("kaster når changes er %s", (_, changes, message) => {
    expect(() => assertRunChanges(changes)).toThrow(message);
  });
});
