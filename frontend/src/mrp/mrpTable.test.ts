import { describe, expect, it } from "vitest";
import type { ItemResult } from "../api/mrp";
import {
  filterGroups,
  itemGroups,
  itemSummary,
  pastDueNote,
  pastDueNoteText,
  pastDueReleases,
  tableRows,
} from "./mrpTable";
import { scenarioAResult, scenarioDRun } from "./scenarios.testdata";

function syntheticItem(overrides: Partial<ItemResult> = {}): ItemResult {
  const zeros = [0, 0, 0, 0];
  return {
    name: "Syntetisk",
    unit: "stk",
    on_hand: 0,
    low_level_code: 1,
    gross_requirements: zeros,
    scheduled_receipts: zeros,
    projected_on_hand: zeros,
    net_requirements: zeros,
    planned_order_receipts: zeros,
    planned_order_releases: zeros,
    planned_orders: [],
    ...overrides,
  };
}

describe("FR-15: vareliste", () => {
  it("scenario A: én gruppe per lavnivåkode stigende, sortert på varenummer", () => {
    const groups = itemGroups(scenarioAResult());
    expect(groups.map((group) => group.label)).toEqual([
      "Nivå 0",
      "Nivå 1",
      "Nivå 2",
      "Nivå 3",
    ]);
    expect(groups.map((group) => group.items.map((item) => item.id))).toEqual([
      ["RBE-000"],
      ["DEK-300", "MAS-200", "SKR-100"],
      ["GIR-220", "MOT-210", "SEK-110", "STY-310"],
      ["PLT-900", "PRF-910", "VIN-920"],
    ]);
  });

  it("lavnivåkodene er ikke hardkodet: hull i nivåene gir bare gruppene som finnes", () => {
    const groups = itemGroups({
      items: {
        B: syntheticItem({ low_level_code: 5 }),
        A: syntheticItem({ low_level_code: 5 }),
        C: syntheticItem({ low_level_code: 0 }),
      },
      exceptions: [],
    });
    expect(groups.map((group) => group.label)).toEqual(["Nivå 0", "Nivå 5"]);
    expect(groups[1].items.map((item) => item.id)).toEqual(["A", "B"]);
  });

  it("tom eller manglende kjøring gir tom liste", () => {
    expect(itemGroups(null)).toEqual([]);
    expect(itemGroups(undefined)).toEqual([]);
  });

  it("søk på navn og nummer uten hensyn til bokstavstørrelse, og tomme grupper skjules", () => {
    const groups = itemGroups(scenarioAResult());
    const ids = (query: string) =>
      filterGroups(groups, query).map((group) => [
        group.label,
        group.items.map((item) => item.id),
      ]);
    expect(ids("PLATE")).toEqual([["Nivå 3", ["PLT-900"]]]);
    expect(ids("prf")).toEqual([["Nivå 3", ["PRF-910"]]]);
    expect(ids("xyz")).toEqual([]);
    expect(ids("  ")).toHaveLength(4);
  });
});

describe("FR-15: overskriftslinje", () => {
  it("scenario A: PLT-900 og RBE-000", () => {
    const items = scenarioAResult().items;
    expect(itemSummary(items["PLT-900"])).toBe(
      "Innkjøp · Ledetid 3 uker · FOQ 25 · Lavnivåkode 3",
    );
    expect(itemSummary(items["RBE-000"])).toBe(
      "Produksjon · Ledetid 2 uker · L4L · Lavnivåkode 0",
    );
  });

  it("eldre kjøring uten type, ledetid og partiregel gir «–»", () => {
    expect(itemSummary(syntheticItem({ low_level_code: 2 }))).toBe(
      "– · Ledetid – · – · Lavnivåkode 2",
    );
  });

  it("ledetid 1 gir entall", () => {
    expect(itemSummary(syntheticItem({ lead_time_weeks: 1 }))).toContain(
      "Ledetid 1 uke ·",
    );
  });
});

describe("FR-15: tabellrader og «Før u1»", () => {
  it("scenario A, PLT-900: seks rader lik fasiten, nuller tomme unntatt i beregnet lager", () => {
    const rows = tableRows(scenarioAResult().items["PLT-900"]);
    expect(rows.map((row) => row.label)).toEqual([
      "Bruttobehov",
      "Åpne ordre",
      "Beregnet lager",
      "Nettobehov",
      "Planlagt mottak",
      "Planlagt frigivelse",
    ]);
    expect(rows.map((row) => row.before)).toEqual(["", "", "20", "", "", ""]);
    expect(rows[0].cells.slice(0, 6)).toEqual(["", "", "", "", "18", "4"]);
    expect(rows[2].cells.slice(0, 6)).toEqual([
      "20",
      "20",
      "20",
      "20",
      "2",
      "23",
    ]);
    expect(rows[5].cells.slice(0, 6)).toEqual(["", "", "25", "", "", "25"]);
    for (const row of rows) expect(row.cells).toHaveLength(16);
  });

  it("scenario A, MOT-210: forfalt frigivelse i «Før u1», og beregnet lager 0 vises", () => {
    const rows = tableRows(scenarioAResult().items["MOT-210"]);
    expect(rows[5].before).toBe("1 (u−8)");
    expect(rows[2].before).toBe("0");
    expect(rows[2].cells.slice(0, 6)).toEqual(["0", "0", "0", "0", "0", "0"]);
    expect(rows[3].cells.slice(0, 6)).toEqual(["", "", "", "", "", ""]);
  });

  it("flere forfalte uker med u0: summen og ukene stigende, uten gyldige forslag", () => {
    const item = syntheticItem({
      planned_orders: [
        { receipt_week: 1, release_week: 0, quantity: 1 },
        { receipt_week: 2, release_week: -3, quantity: 1 },
        { receipt_week: 4, release_week: 1, quantity: 5 },
      ],
    });
    expect(pastDueReleases(item)).toBe("2 (u−3, u0)");
    expect(pastDueReleases(syntheticItem())).toBe("");
  });
});

describe("FR-15, R11: merknad om forfalte forslag hos foreldrene", () => {
  const withParents = (...quantities: number[]) =>
    syntheticItem({
      past_due_requirements: quantities.map((quantity, index) => ({
        parent: `P-${index + 1}`,
        quantity,
      })),
    });

  it("én, to og tre foreldre", () => {
    const text = (item: ItemResult) => {
      const note = pastDueNote(item);
      return note ? pastDueNoteText(note) : null;
    };
    expect(text(withParents(30))).toBe(
      "Bruttobehovet i uke 1 omfatter 30 fra forfalte forslag hos P-1 (30).",
    );
    expect(text(withParents(1, 2))).toBe(
      "Bruttobehovet i uke 1 omfatter 3 fra forfalte forslag hos P-1 (1) og P-2 (2).",
    );
    expect(text(withParents(8, 18, 4))).toBe(
      "Bruttobehovet i uke 1 omfatter 30 fra forfalte forslag hos P-1 (8), P-2 (18) og P-3 (4).",
    );
  });

  it("tom eller manglende liste gir ingen merknad", () => {
    expect(pastDueNote(withParents())).toBeNull();
    expect(pastDueNote(syntheticItem())).toBeNull();
  });

  it("scenario D, PLT-900: summen 30 er lik bruttobehovet i uke 1", () => {
    const item = scenarioDRun().result.items["PLT-900"];
    expect(pastDueNote(item)?.total).toBe(item.gross_requirements[0]);
  });
});
