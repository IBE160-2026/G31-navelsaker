import { describe, expect, it } from "vitest";
import type { MrpException, MrpResult } from "../api/mrp";
import { messageCards, messagesHeading, messageText } from "./messages";
import {
  emptyChanges,
  scenarioAResult,
  scenarioCResult,
} from "./scenarios.testdata";

function summary(result: MrpResult | null | undefined) {
  return messageCards(result).map((card) => [card.tag, card.itemId]);
}

function pastDue(
  item: string,
  receipt_week: number,
  weeks_past_due = 2,
  earliest_receipt_week = 5,
) {
  return {
    type: "PAST_DUE_RELEASE",
    item,
    quantity: 1,
    receipt_week,
    release_week: receipt_week - 3,
    weeks_past_due,
    earliest_receipt_week,
  };
}

function leadTime(item: string, lead_time_weeks = 20, horizon_weeks = 16) {
  return {
    type: "LEAD_TIME_EXCEEDS_HORIZON",
    item,
    lead_time_weeks,
    horizon_weeks,
  };
}

function result(exceptions: unknown, names: Record<string, string> = {}) {
  const items = Object.fromEntries(
    Object.entries(names).map(([id, name]) => [id, { name }]),
  );
  return { items, exceptions } as unknown as MrpResult;
}

describe("FR-13, FR-14: rekkefølgen på meldingene", () => {
  it("scenario A: E2 MOT-210, E2 VIN-920, så E1 MOT-210", () => {
    expect(summary(scenarioAResult())).toEqual([
      ["Forfalt", "MOT-210"],
      ["Forfalt", "VIN-920"],
      ["Obs", "MOT-210"],
    ]);
  });

  it("scenario C: GIR-220 først blant E2, også når exceptions står i fasitens rekkefølge", () => {
    const c = scenarioCResult();
    expect(c.exceptions.map((e) => e.item)).toEqual([
      "MOT-210",
      "MOT-210",
      "GIR-220",
      "VIN-920",
    ]);
    expect(summary(c)).toEqual([
      ["Forfalt", "GIR-220"],
      ["Forfalt", "MOT-210"],
      ["Forfalt", "VIN-920"],
      ["Obs", "MOT-210"],
    ]);
  });

  it("alle E2 før alle E1, innenfor en type på vare-id og så mottaksuke", () => {
    const cards = messageCards(
      result([
        leadTime("B-2"),
        pastDue("B-2", 9, 2, 19),
        leadTime("A-1"),
        pastDue("A-1", 8, 2, 18),
        pastDue("B-2", 4, 2, 14),
        pastDue("A-1", 3, 2, 13),
      ]),
    );
    expect(cards.map((card) => [card.tag, card.itemId])).toEqual([
      ["Forfalt", "A-1"],
      ["Forfalt", "A-1"],
      ["Forfalt", "B-2"],
      ["Forfalt", "B-2"],
      ["Obs", "A-1"],
      ["Obs", "B-2"],
    ]);
    // Mottaksuke innenfor hver vare: A-1 uke 3 før 8, B-2 uke 4 før 9.
    expect(
      cards.slice(0, 4).map((card) => card.rest.match(/uke (\d+)\./)?.[1]),
    ).toEqual(["13", "18", "14", "19"]);
    expect(cards.map((card) => card.key).length).toBe(
      new Set(cards.map((card) => card.key)).size,
    );
  });
});

describe("FR-13, FR-14: teksten", () => {
  it("scenario A: varen som «navn (varenummer)» og tallene fra meldingen", () => {
    const [motor, windows, leadTimeCard] = messageCards(scenarioAResult());
    const motorText = messageText(motor);
    expect(motorText).toContain("Hovedmotor (import) (MOT-210)");
    expect(motorText).toContain("9 uker");
    expect(motorText).toContain("uke 21");
    expect(motor.tone).toBe("danger");

    const windowsText = messageText(windows);
    expect(windowsText).toContain("(VIN-920)");
    expect(windowsText).toMatch(/\b1 uke\b(?!r)/);
    expect(windowsText).toContain("uke 7");

    const leadTimeText = messageText(leadTimeCard);
    expect(leadTimeText).toContain("Hovedmotor (import) (MOT-210)");
    expect(leadTimeText).toContain("20 uker");
    expect(leadTimeText).toContain("16 uker");
    expect(leadTimeCard.tone).toBe("warning");
  });

  it("scenario C: GIR-220 er 1 uke forfalt og kommer tidligst i uke 9", () => {
    const [gear] = messageCards(scenarioCResult());
    const text = messageText(gear);
    expect(text).toContain("(GIR-220)");
    expect(text).toMatch(/\b1 uke\b(?!r)/);
    expect(text).toContain("uke 9");
  });

  it("1 i hvert ukefelt gir entall", () => {
    const [e2, e1] = messageCards(
      result([pastDue("X-1", 3, 1, 4), leadTime("X-1", 1, 1)], { "X-1": "X" }),
    );
    expect(messageText(e2)).toContain("for 1 uke siden");
    expect(messageText(e1)).toContain("ledetid 1 uke,");
    expect(messageText(e1)).toContain("horisonten på 1 uke.");
    expect(messageText(e1)).not.toContain("uker");
  });

  it("tekstene har ikke utropstegn", () => {
    for (const card of messageCards(scenarioCResult())) {
      expect(messageText(card)).not.toContain("!");
    }
  });
});

describe("FR-13, FR-14: avvik i data", () => {
  it("vare som mangler i items gir varenummeret alene", () => {
    const [card] = messageCards(result([pastDue("UKJ-1", 3)]));
    expect(card.itemLabel).toBe("UKJ-1");
    expect(card.itemId).toBe("UKJ-1");
  });

  it("arvede egenskaper regnes ikke som varer («constructor»)", () => {
    const [card] = messageCards(result([pastDue("constructor", 3)]));
    expect(card.itemLabel).toBe("constructor");
  });

  it("ukjent type utelates og telles ikke", () => {
    const cards = messageCards(
      result([{ type: "NOE_ANNET", item: "X-1" }, pastDue("X-1", 3), null]),
    );
    expect(cards).toHaveLength(1);
    expect(cards[0].tag).toBe("Forfalt");
  });

  it("manglende exceptions, null og undefined gir en tom liste", () => {
    expect(messageCards(result(undefined))).toEqual([]);
    expect(messageCards({ items: {} } as unknown as MrpResult)).toEqual([]);
    expect(messageCards(null)).toEqual([]);
    expect(messageCards(undefined)).toEqual([]);
  });
});

describe("FR-17: endringer på meldingene (story 5.2)", () => {
  it("like duplikater tas i rekkefølge: bare én av to like meldinger er «ny»", () => {
    const result = scenarioAResult();
    const extra = pastDue("GIR-220", 8) as MrpException;
    result.exceptions.push(extra, { ...extra });
    const changes = emptyChanges();
    changes.exceptions.added = [{ ...extra }];
    const marked = messageCards(result, changes).filter(
      (card) => card.change?.kind === "added",
    );
    expect(marked).toHaveLength(1);
  });

  it("en melding er bare endret når alle feltene er like: et ekstra felt gir ingen merkelapp", () => {
    const result = scenarioAResult();
    const changes = emptyChanges();
    changes.exceptions.added = [{ ...result.exceptions[0], extra: 1 } as never];
    expect(messageCards(result, changes).some((card) => card.change)).toBe(
      false,
    );
  });

  it("E2 med samme antall uker, men andre tall: «Endret» uten farge, kortet beholder rødt", () => {
    const result = scenarioAResult();
    const [, before] = result.exceptions;
    if (before.type !== "PAST_DUE_RELEASE") throw new Error("uventet fasit");
    const after = { ...before, quantity: 2 };
    result.exceptions[1] = after;
    const changes = emptyChanges();
    changes.exceptions.paired = [{ before, after, direction: "changed" }];
    const card = messageCards(result, changes).find((c) => c.change);
    expect(card?.change).toEqual({
      kind: "changed",
      text: "Endret",
      tone: null,
    });
    expect(card?.tone).toBe("danger");
  });

  it("overskriften: bare typene som finnes, i rekkefølgen ny, forverret, forbedret, endret, løst", () => {
    const card = (kind?: "added" | "worsened" | "improved" | "changed") =>
      ({
        key: "",
        tone: "danger",
        tag: "",
        itemId: "",
        itemLabel: "",
        rest: "",
        change: kind ? { kind, text: "", tone: null } : undefined,
      }) as const;
    expect(messagesHeading([card(), card()], 0)).toBe("Meldinger (2)");
    expect(
      messagesHeading(
        [card("changed"), card("added"), card("improved"), card("added")],
        2,
      ),
    ).toBe("Meldinger (4: 2 nye, 1 forbedret, 1 endret, 2 løst)");
    expect(messagesHeading([card("added"), card()], 0)).toBe(
      "Meldinger (2: 1 ny)",
    );
  });
});
