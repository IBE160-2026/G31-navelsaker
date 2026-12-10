/**
 * Testdata: kjøringer på scenario A–E slik backend gir dem, bygd fra fasiten i
 * `testdata/testfartoy-v1/` (fasitfeltene fra `expected.json`, varefeltene fra `input.json`).
 * Brukes bare av testene. Frontend regner ikke MRP, så fasiten er svaret fra API-et.
 */
import expected from "../../../testdata/testfartoy-v1/expected.json";
import input from "../../../testdata/testfartoy-v1/input.json";
import type {
  ChangedCell,
  ChangedOrder,
  ExceptionPair,
  ItemResult,
  MrpException,
  MrpResult,
  MrpRun,
  RunChanges,
  WeekField,
} from "../api/mrp";
import { compareText } from "./proposals";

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

/**
 * `latest` med `changes` fra `previous`, som API-et gir den etter to kjøringer (FR-17).
 *
 * `changes` lages av `testChanges`, en kopi av regelen i `compare_runs` som bare finnes i
 * testdataene, så sidetestene får realistiske endringer for A–E. Appen regner aldri endringer
 * selv. Backendtestene `A-B-FR-17-api` m.fl. sjekker at API-et gir `compare_runs` uendret, og
 * fasittestene i `test_compare.py` sjekker selve regelen.
 */
export function runAfter(previous: MrpRun, latest: MrpRun): MrpRun {
  return { ...latest, changes: testChanges(previous.result, latest.result) };
}

function orderKey(order: ChangedOrder): string {
  return `${order.item}|${order.quantity}|${order.receipt_week}|${order.release_week}`;
}

function orders(result: MrpResult): ChangedOrder[] {
  return Object.entries(result.items).flatMap(([item, values]) =>
    values.planned_orders.map((order) => ({
      item,
      quantity: order.quantity,
      receipt_week: order.receipt_week,
      release_week: order.release_week,
    })),
  );
}

/** `from` minus `minus` som multimengder. */
function without<T>(from: T[], minus: T[], key: (value: T) => string): T[] {
  const left = new Map<string, number>();
  for (const value of minus)
    left.set(key(value), (left.get(key(value)) ?? 0) + 1);
  return from.filter((value) => {
    const count = left.get(key(value)) ?? 0;
    if (count === 0) return true;
    left.set(key(value), count - 1);
    return false;
  });
}

function exceptionKey(exception: MrpException): string {
  return JSON.stringify(Object.entries(exception).sort());
}

function receiptWeek(exception: MrpException): number {
  return exception.type === "PAST_DUE_RELEASE" ? exception.receipt_week : 0;
}

function byException(a: MrpException, b: MrpException): number {
  return (
    compareText(a.type, b.type) ||
    compareText(a.item, b.item) ||
    receiptWeek(a) - receiptWeek(b)
  );
}

function direction(
  before: MrpException,
  after: MrpException,
): ExceptionPair["direction"] {
  if (before.type === "PAST_DUE_RELEASE" && after.type === "PAST_DUE_RELEASE") {
    if (after.weeks_past_due > before.weeks_past_due) return "worsened";
    if (after.weeks_past_due < before.weeks_past_due) return "improved";
  }
  return "changed";
}

const WEEK_FIELDS: WeekField[] = [
  "gross_requirements",
  "scheduled_receipts",
  "projected_on_hand",
  "net_requirements",
  "planned_order_receipts",
  "planned_order_releases",
];

function weekValues(item: ItemResult, field: WeekField): (number | null)[] {
  let first: number | null = null;
  if (field === "projected_on_hand") first = item.on_hand;
  if (field === "planned_order_releases") {
    first = item.planned_orders
      .filter((order) => order.release_week < 1)
      .reduce((sum, order) => sum + order.quantity, 0);
  }
  return [first, ...item[field]];
}

function testChanges(previous: MrpResult, latest: MrpResult): RunChanges {
  const byOrder = (a: ChangedOrder, b: ChangedOrder) =>
    compareText(a.item, b.item) || a.receipt_week - b.receipt_week;
  const added = without(orders(latest), orders(previous), orderKey).sort(
    byOrder,
  );
  const removed = without(orders(previous), orders(latest), orderKey).sort(
    byOrder,
  );

  const before = without(previous.exceptions, latest.exceptions, exceptionKey);
  const after = without(latest.exceptions, previous.exceptions, exceptionKey);
  const exceptions: RunChanges["exceptions"] = {
    added: [],
    resolved: [],
    paired: [],
  };
  const groups = new Set(
    [...before, ...after].map(
      (exception) => `${exception.type}|${exception.item}`,
    ),
  );
  for (const group of groups) {
    const inGroup = (list: MrpException[]) =>
      list
        .filter((exception) => `${exception.type}|${exception.item}` === group)
        .sort(byException);
    const old = inGroup(before);
    const next = inGroup(after);
    for (let index = 0; index < Math.max(old.length, next.length); index++) {
      const [was, is] = [old[index], next[index]];
      if (was === undefined) exceptions.added.push(is);
      else if (is === undefined) exceptions.resolved.push(was);
      else
        exceptions.paired.push({
          before: was,
          after: is,
          direction: direction(was, is),
        });
    }
  }
  exceptions.added.sort(byException);
  exceptions.resolved.sort(byException);
  exceptions.paired.sort((a, b) => byException(a.after, b.after));

  const cells: ChangedCell[] = [];
  for (const itemId of Object.keys(previous.items).sort()) {
    const was = previous.items[itemId];
    const is = latest.items[itemId];
    if (!is) continue;
    for (const field of WEEK_FIELDS) {
      const old = weekValues(was, field);
      const next = weekValues(is, field);
      next.forEach((value, week) => {
        if (value !== old[week] && value !== null && old[week] !== null) {
          cells.push({
            item: itemId,
            field,
            week,
            before: old[week],
            after: value,
          });
        }
      });
    }
  }
  return { planned_orders: { added, removed }, exceptions, cells };
}
