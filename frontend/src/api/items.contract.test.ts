/**
 * Vedtak 5 i story 4.5: typen for varene fra `GET` og `PATCH /api/items` har de samme nøklene
 * som `testdata/items-keys.json`. Backendtesten `test_fr6_keys_match_contract` sjekker et ekte
 * svar mot den samme fila, så et feltnavn som `level_zero` kan ikke endres i bare én ende
 * (Thobias sin observasjon i PR #27).
 */
import { describe, expect, it } from "vitest";
import contract from "../../../testdata/items-keys.json";
import type { Item } from "./plan";

/**
 * Alle nøklene i typen. `satisfies` gjør at typesjekken i `npm run build` feiler hvis typen
 * får et felt som mangler her, eller omvendt. Testen under binder lista til fila.
 */
const ITEM_KEYS = {
  id: true,
  name: true,
  source: true,
  unit: true,
  on_hand: true,
  lead_time_weeks: true,
  lot_rule: true,
  lot_quantity: true,
  level_zero: true,
} satisfies Record<keyof Item, true>;

describe("FR-6: kontrakten for varene (testdata/items-keys.json)", () => {
  it("typen har nøklene i fila", () => {
    expect(Object.keys(ITEM_KEYS).sort()).toEqual([...contract.item].sort());
  });
});
