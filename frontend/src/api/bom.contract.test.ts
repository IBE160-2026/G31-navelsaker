/**
 * Vedtak 5 i story 4.4: typene for `GET /api/bom` og testdataene har de samme nøklene som
 * `testdata/bom-keys.json`. Backendtesten `test_fr4_keys_match_contract` sjekker et ekte svar
 * mot den samme fila, så et feltnavn kan ikke endres i bare én ende. Typen for svaret fra
 * `PATCH /api/bom-lines` er bundet til `bom_line_edit` (tiltak 20, R10), som
 * `test_fr18_edit_response_keys_match_contract` også sjekker.
 */
import { describe, expect, it } from "vitest";
import contract from "../../../testdata/bom-keys.json";
import { scenarioABom } from "../bom/bom.testdata";
import type { Bom, BomItem, BomLine, BomLineEdit } from "./bom";

/**
 * Alle nøklene i typene. `satisfies` gjør at typesjekken i `npm run build` feiler hvis en type
 * får et felt som mangler her, eller omvendt. Testene under binder listene til fila.
 */
const BOM_KEYS = { items: true, lines: true } satisfies Record<keyof Bom, true>;
const ITEM_KEYS = {
  id: true,
  name: true,
  source: true,
  lead_time_weeks: true,
  lot_rule: true,
  lot_quantity: true,
  low_level_code: true,
} satisfies Record<keyof BomItem, true>;
const LINE_KEYS = {
  parent: true,
  child: true,
  qty_per: true,
} satisfies Record<keyof BomLine, true>;
/** Svaret fra `PATCH /api/bom-lines` (tiltak 20, R10). `line` og `item` sjekkes over. */
const LINE_EDIT_KEYS = {
  line: true,
  item: true,
} satisfies Record<keyof BomLineEdit, true>;

const keys = (value: object) => Object.keys(value).sort();

describe("FR-4: kontrakten for BOM-treet (testdata/bom-keys.json)", () => {
  it("typene har nøklene i fila", () => {
    expect(keys(BOM_KEYS)).toEqual([...contract.bom].sort());
    expect(keys(ITEM_KEYS)).toEqual([...contract.item].sort());
    expect(keys(LINE_KEYS)).toEqual([...contract.line].sort());
    expect(keys(LINE_EDIT_KEYS)).toEqual([...contract.bom_line_edit].sort());
  });

  it("testdataene for scenario A har nøklene i fila", () => {
    const bom = scenarioABom();
    expect(keys(bom)).toEqual([...contract.bom].sort());
    for (const item of bom.items)
      expect(keys(item)).toEqual([...contract.item].sort());
    for (const line of bom.lines)
      expect(keys(line)).toEqual([...contract.line].sort());
  });
});
