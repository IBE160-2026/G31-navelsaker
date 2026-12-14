import { describe, expect, it } from "vitest";
import expected from "../../../testdata/testfartoy-v1/expected.json";
import input from "../../../testdata/testfartoy-v1/input.json";
import {
  csvText,
  mrpTableCsv,
  mrpTableFileName,
  proposalsCsv,
  proposalsFileName,
} from "./csv";
import { proposalRows } from "./proposals";
import {
  scenarioAResult,
  scenarioBRun,
  withChanges,
} from "./scenarios.testdata";

const BOM = String.fromCharCode(0xfeff);
const A = expected.scenarios.A.items;

/** Radene i fila som felt, uten BOM og uten tom rest etter siste CRLF. */
function lines(text: string): string[][] {
  expect(text.startsWith(BOM)).toBe(true);
  const body = text.slice(BOM.length);
  expect(body.endsWith("\r\n")).toBe(true);
  return body
    .slice(0, -2)
    .split("\r\n")
    .map((line) => line.split(";"));
}

function local(
  year: number,
  month: number,
  day: number,
  hours: number,
  minutes: number,
): string {
  return new Date(year, month - 1, day, hours, minutes).toISOString();
}

describe("FR-19: formatet", () => {
  it("BOM først, semikolon mellom feltene og CRLF etter hver rad", () => {
    expect(
      csvText([
        ["a", 1],
        ["b", -8],
      ]),
    ).toBe(`${BOM}a;1\r\nb;-8\r\n`);
  });

  it('felt med ; " eller linjeskift står i anførselstegn, med "" for "', () => {
    expect(csvText([["x;y", 'si "hei"', "to\nlinjer", "vanlig"]])).toBe(
      `${BOM}"x;y";"si ""hei""";"to\nlinjer";vanlig\r\n`,
    );
  });

  it("felt med bare \\r står også i anførselstegn (tiltak 26, R4)", () => {
    expect(csvText([["a\rb", "c"]])).toBe(`${BOM}"a\rb";c\r\n`);
  });
});

describe("FR-19: bestillingsforslag, scenario A", () => {
  it("overskrift og 19 rader i samme rekkefølge som tabellen", () => {
    const rows = proposalRows(scenarioAResult());
    const fasitCount = Object.values(A).reduce(
      (sum, item) => sum + item.planned_orders.length,
      0,
    );
    const file = lines(proposalsCsv(rows));
    expect(file[0]).toEqual([
      "Vare",
      "Navn",
      "Type",
      "Antall",
      "Frigivelsesuke",
      "Mottaksuke",
      "Forfalt",
    ]);
    expect(file).toHaveLength(fasitCount + 1);
    expect(fasitCount).toBe(19);
    expect(file.slice(1).map((line) => line[0])).toEqual(
      rows.map((row) => row.itemId),
    );
  });

  it("MOT-210 (-8) og VIN-920 (0) er forfalt, med vanlig bindestrek som minus", () => {
    const file = lines(proposalsCsv(proposalRows(scenarioAResult())));
    const pastDue = file.slice(1).filter((line) => line[6] === "Ja");
    const name = (id: string) => input.items.find((raw) => raw.id === id)?.name;
    // Tiltak 26 (R3): hele raden for VIN-920, så «0» står i kolonnen Frigivelsesuke.
    const released = A["VIN-920"].planned_orders.filter(
      (order) => order.release_week === 0,
    );
    expect(released).toHaveLength(1);
    const [vin] = released;
    expect(pastDue).toEqual([
      ["MOT-210", name("MOT-210"), "Innkjøp", "1", "-8", "12", "Ja"],
      [
        "VIN-920",
        name("VIN-920"),
        "Innkjøp",
        String(vin.quantity),
        "0",
        String(vin.receipt_week),
        "Ja",
      ],
    ]);
    expect(
      file.slice(1).every((line) => line[6] === "Ja" || line[6] === "Nei"),
    ).toBe(true);
    expect(file.flat().join("")).not.toContain("−");
  });

  it("B etter A: bare forslagene i B, ingen av de 11 borte (vedtak 3)", () => {
    const run = withChanges(scenarioBRun(2), "A-B");
    const rows = proposalRows(run.result, run.changes);
    expect(rows.filter((row) => row.status === "removed")).toHaveLength(11);
    const current = rows.filter((row) => row.status !== "removed");
    const file = lines(proposalsCsv(current));
    expect(file.every((line) => line.length === 7)).toBe(true);
    // Radene er nøyaktig forslagene i fasitens B (vare, antall, frigivelse, mottak).
    const key = (parts: (string | number)[]) => parts.join("|");
    const fasitB = Object.entries(expected.scenarios.B.items)
      .flatMap(([id, item]) =>
        item.planned_orders.map((order) =>
          key([id, order.quantity, order.release_week, order.receipt_week]),
        ),
      )
      .sort();
    expect(
      file
        .slice(1)
        .map((line) => key([line[0], line[3], line[4], line[5]]))
        .sort(),
    ).toEqual(fasitB);
    expect(fasitB).toHaveLength(19);
  });

  it("antallene summerer til det samme som fasitens forslag i A (testplanen, steg 5)", () => {
    const file = lines(proposalsCsv(proposalRows(scenarioAResult())));
    const sum = file
      .slice(1)
      .reduce((total, line) => total + Number(line[3]), 0);
    const fasitSum = Object.values(A)
      .flatMap((item) => item.planned_orders)
      .reduce((total, order) => total + order.quantity, 0);
    expect(sum).toBe(fasitSum);
    expect(sum).toBe(106);
  });

  it('tegn i navn: ; og " gir felt i anførselstegn, og alle rader har like mange felt', () => {
    const result = scenarioAResult();
    result.items["MOT-210"].name = 'Motor; "stor"';
    const text = proposalsCsv(proposalRows(result));
    expect(text).toContain('MOT-210;"Motor; ""stor""";Innkjøp;1;-8;12;Ja\r\n');
    const records = text
      .slice(BOM.length, -2)
      .split("\r\n")
      .map((line) => line.replace(/"(?:[^"]|"")*"/g, "x").split(";").length);
    expect(new Set(records)).toEqual(new Set([7]));
  });
});

describe("FR-19: MRP-tabell, scenario A", () => {
  const FIELDS = [
    "gross_requirements",
    "scheduled_receipts",
    "projected_on_hand",
    "net_requirements",
    "planned_order_receipts",
    "planned_order_releases",
  ] as const;

  it("PLT-900: overskrift, seks rader med fasitens tall, 0 for null og «Før u1» som i vedtak 2", () => {
    const item = scenarioAResult().items["PLT-900"];
    const file = lines(mrpTableCsv(item));
    expect(file[0]).toEqual([
      "Rad",
      "Før u1",
      ...Array.from({ length: 16 }, (_, index) => `Uke ${index + 1}`),
    ]);
    expect(file.slice(1).map((line) => line[0])).toEqual([
      "Bruttobehov",
      "Åpne ordre",
      "Beregnet lager",
      "Nettobehov",
      "Planlagt mottak",
      "Planlagt frigivelse",
    ]);
    const onHand = input.items.find((raw) => raw.id === "PLT-900")?.on_hand;
    FIELDS.forEach((field, index) => {
      const line = file[index + 1];
      expect(line.slice(2)).toEqual(A["PLT-900"][field].map(String));
      const before =
        field === "projected_on_hand"
          ? String(onHand)
          : field === "planned_order_releases"
            ? "0"
            : "";
      expect(line[1]).toBe(before);
    });
    expect(file.slice(1).flatMap((line) => line.slice(2))).toContain("0");
  });

  it("MOT-210: «Før u1» i planlagt frigivelse er summen av de forfalte forslagene", () => {
    const item = scenarioAResult().items["MOT-210"];
    const sum = A["MOT-210"].planned_orders
      .filter((order) => order.release_week <= 0)
      .reduce((total, order) => total + order.quantity, 0);
    const file = lines(mrpTableCsv(item));
    expect(file[6][0]).toBe("Planlagt frigivelse");
    expect(file[6][1]).toBe(String(sum));
    expect(sum).toBe(1);
  });
});

describe("FR-19: filnavn med tidspunktet for kjøringen i lokal tid (vedtak 4)", () => {
  it("bestillingsforslag og MRP-tabell", () => {
    const createdAt = local(2026, 12, 11, 10, 42);
    expect(proposalsFileName(createdAt)).toBe(
      "bestillingsforslag-2026-12-11-1042.csv",
    );
    expect(mrpTableFileName("PLT-900", createdAt)).toBe(
      "mrp-tabell-PLT-900-2026-12-11-1042.csv",
    );
  });

  it("tiltak 26 (R2): UTC fra API-et gir norsk tid, også med TZ=UTC (låst i vite.config.ts)", () => {
    // vite.config.ts låser TZ til Europe/Oslo, så `TZ=UTC npm test` gir samme svar. Bruker
    // `runStamp` UTC, blir timen 09 og testen feiler.
    expect(proposalsFileName("2026-12-11T09:42:00Z")).toBe(
      "bestillingsforslag-2026-12-11-1042.csv",
    );
  });

  it("ledende nuller i måned, dag, time og minutt", () => {
    expect(proposalsFileName(local(2027, 1, 2, 3, 4))).toBe(
      "bestillingsforslag-2027-01-02-0304.csv",
    );
  });
});
