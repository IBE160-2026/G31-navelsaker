import { describe, expect, it } from "vitest";
import { ApiError, NetworkError } from "../api/client";
import type { ItemResult, MrpResult } from "../api/mrp";
import {
  clockTime,
  errorText,
  formatRunTime,
  isPastDue,
  proposalRows,
  SERVER_ERROR_TEXT,
  sourceLabel,
  weekLabel,
  weeks,
} from "./proposals";
import {
  emptyChanges,
  scenarioARun as runA,
  scenarioARun,
} from "./scenarios.testdata";

function item(
  name: string,
  orders: [receipt: number, release: number][],
): ItemResult {
  return {
    name,
    source: "purchase",
    unit: "stk",
    on_hand: 0,
    low_level_code: 0,
    gross_requirements: [],
    scheduled_receipts: [],
    projected_on_hand: [],
    net_requirements: [],
    planned_order_receipts: [],
    planned_order_releases: [],
    planned_orders: orders.map(([receipt_week, release_week]) => ({
      receipt_week,
      release_week,
      quantity: 1,
    })),
  };
}

/** Lokal tid, så testene gir samme svar i alle tidssoner. */
function local(
  year: number,
  month: number,
  day: number,
  hours: number,
  minutes: number,
): Date {
  return new Date(year, month - 1, day, hours, minutes);
}

describe("FR-16: bestillingsforslagene i én liste", () => {
  it("sorterer på frigivelsesuke, så vare-id, så mottaksuke", () => {
    const result: MrpResult = {
      items: {
        "B-2": item("B", [
          [9, 5],
          [6, 2],
        ]),
        "A-1": item("A", [
          [8, 5],
          [7, 5],
        ]),
      },
      exceptions: [],
    };
    expect(
      proposalRows(result).map((r) => [r.releaseWeek, r.itemId, r.receiptWeek]),
    ).toEqual([
      [2, "B-2", 6],
      [5, "A-1", 7],
      [5, "A-1", 8],
      [5, "B-2", 9],
    ]);
  });

  it("scenario A gir 19 forslag fra MOT-210 i u−8 til RBE-000 i u14", () => {
    const rows = proposalRows(scenarioARun().result);
    expect(rows).toHaveLength(19);
    expect(rows.slice(0, 3).map((r) => [r.itemId, r.releaseWeek])).toEqual([
      ["MOT-210", -8],
      ["VIN-920", 0],
      ["PLT-900", 3],
    ]);
    expect(rows.at(-1)).toMatchObject({
      itemId: "RBE-000",
      releaseWeek: 14,
      receiptWeek: 16,
      source: "make",
      name: "Testfartøy RBE Service 15 (komplett fartøy)",
    });
  });

  it("null, undefined og varer uten planned_orders gir ingen rader", () => {
    expect(proposalRows(null)).toEqual([]);
    expect(proposalRows(undefined)).toEqual([]);
    const broken = {
      items: { "X-1": { name: "X" } },
      exceptions: [],
    } as unknown as MrpResult;
    expect(proposalRows(broken)).toEqual([]);
  });
});

describe("FR-16: ukeetikett og forfalte forslag", () => {
  it.each([
    [3, "u3"],
    [12, "u12"],
    [0, "u0"],
    [-8, "u−8"],
  ])("uke %i vises som %s", (week, label) => {
    expect(weekLabel(week)).toBe(label);
  });

  it("bruker ekte minustegn, ikke bindestrek", () => {
    expect(weekLabel(-8)).not.toContain("-");
  });

  it.each([
    [-8, true],
    [0, true],
    [1, false],
  ])("frigivelse i uke %i er forfalt: %s", (week, pastDue) => {
    expect(isPastDue(week)).toBe(pastDue);
  });
});

describe("FR-13, FR-14, FR-15: ukeantall", () => {
  it.each([
    [0, "0 uker"],
    [1, "1 uke"],
    [2, "2 uker"],
    [20, "20 uker"],
  ])("weeks(%i) gir %s", (count, text) => {
    expect(weeks(count)).toBe(text);
  });
});

describe("FR-16: type", () => {
  it.each([
    ["make", "Produksjon"],
    ["purchase", "Innkjøp"],
    ["MAKE", "–"],
    ["", "–"],
    [null, "–"],
    [undefined, "–"],
  ])("%s gir %s", (source, label) => {
    expect(sourceLabel(source)).toBe(label);
  });
});

describe("FR-9: feiltekst", () => {
  it("401 gir ingen tekst, fordi AuthProvider sender til innlogging", () => {
    expect(errorText(new ApiError(401, "Du er ikke logget inn."))).toBeNull();
  });

  it.each([
    [403, "Forespørselen kom fra en annen side."],
    [422, "Inndataene kan ikke kjøres: uke 99 er utenfor horisonten."],
  ])("%i viser detail fra backend", (status, detail) => {
    expect(errorText(new ApiError(status, detail))).toBe(detail);
  });

  it.each([
    ["500", new ApiError(500, "Internal Server Error")],
    ["403 uten detail", new ApiError(403, "")],
    ["NetworkError", new NetworkError()],
    ["ukjent feil", new Error("noe")],
  ])("%s gir standardteksten", (_name, error) => {
    expect(errorText(error)).toBe(SERVER_ERROR_TEXT);
  });
});

describe("FR-16: tidspunktet for kjøringen", () => {
  it("samme dag gir «i dag kl. HH:MM» med to sifre", () => {
    const createdAt = local(2026, 12, 1, 9, 5).toISOString();
    expect(formatRunTime(createdAt, local(2026, 12, 1, 15, 0))).toBe(
      "i dag kl. 09:05",
    );
  });

  it("en annen dag gir dato og klokkeslett", () => {
    const createdAt = local(2026, 11, 30, 10, 42).toISOString();
    expect(formatRunTime(createdAt, local(2026, 12, 1, 10, 42))).toBe(
      "30.11.2026 kl. 10:42",
    );
  });

  it("like før midnatt, sett like etter midnatt, er i går", () => {
    const createdAt = local(2026, 11, 30, 23, 59).toISOString();
    expect(formatRunTime(createdAt, local(2026, 12, 1, 0, 1))).toBe(
      "30.11.2026 kl. 23:59",
    );
  });

  it("like etter midnatt, sett senere samme dag, er i dag", () => {
    const createdAt = local(2026, 12, 1, 0, 1).toISOString();
    expect(formatRunTime(createdAt, local(2026, 12, 1, 23, 59))).toBe(
      "i dag kl. 00:01",
    );
  });

  it("samme dato i et annet år er ikke i dag", () => {
    const createdAt = local(2025, 12, 1, 8, 0).toISOString();
    expect(formatRunTime(createdAt, local(2026, 12, 1, 8, 0))).toBe(
      "01.12.2025 kl. 08:00",
    );
  });

  it("klokkeslettet er lokal tid", () => {
    expect(clockTime(local(2026, 12, 1, 7, 3).toISOString())).toBe("07:03");
  });
});

describe("FR-17: proposalRows med changes (story 5.2)", () => {
  it("like duplikater tas i rekkefølge: to like forslag og ett i added gir én «ny», og nøkkelen er unik", () => {
    const result = runA().result;
    const plate = result.items["PLT-900"];
    const [first] = plate.planned_orders;
    plate.planned_orders = [...plate.planned_orders, { ...first }];
    const changes = emptyChanges();
    changes.planned_orders.added = [{ item: "PLT-900", ...first }];
    const rows = proposalRows(result, changes).filter(
      (row) =>
        row.itemId === "PLT-900" &&
        row.receiptWeek === first.receipt_week &&
        row.releaseWeek === first.release_week,
    );
    expect(rows.map((row) => row.status).sort()).toEqual(["new", "same"]);
    expect(new Set(rows.map((row) => row.key)).size).toBe(2);
  });

  it("fjernede forslag får navn og type fra varene i siste kjøring", () => {
    const result = runA().result;
    const changes = emptyChanges();
    changes.planned_orders.removed = [
      { item: "PLT-900", quantity: 25, receipt_week: 15, release_week: 12 },
    ];
    const removed = proposalRows(result, changes).filter(
      (row) => row.status === "removed",
    );
    expect(removed).toHaveLength(1);
    expect(removed[0].name).toBe(result.items["PLT-900"].name);
    expect(removed[0].source).toBe("purchase");
  });

  it("manglende eller ødelagt changes gir bare uendrede rader", () => {
    const result = runA().result;
    expect(
      proposalRows(result, null).every((row) => row.status === "same"),
    ).toBe(true);
    expect(
      proposalRows(result, {} as never).every((row) => row.status === "same"),
    ).toBe(true);
  });
});
