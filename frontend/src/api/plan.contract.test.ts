/**
 * Tiltak 20 fra retrospektiven av epic 4 (R9): typene for hovedplanen og de åpne ordrene har de
 * samme nøklene som `testdata/mps-lines-keys.json` og `testdata/scheduled-receipts-keys.json`.
 * Backendtestene `test_fr5_keys_match_contract` og `test_fr7_keys_match_contract` sjekker ekte
 * svar mot de samme filene. Stubbene i `PlanPage.test.tsx` er typet med disse typene, så et
 * omdøpt felt som `hull_no` kan ikke endres i bare én ende.
 */
import { describe, expect, it } from "vitest";
import mpsContract from "../../../testdata/mps-lines-keys.json";
import receiptsContract from "../../../testdata/scheduled-receipts-keys.json";
import type { MpsLine, ScheduledReceipt } from "./plan";

/**
 * Alle nøklene i typene. `satisfies` gjør at typesjekken i `npm run build` feiler hvis en type
 * får et felt som mangler her, eller omvendt. Testene under binder listene til filene.
 */
const MPS_LINE_KEYS = {
  id: true,
  item: true,
  week: true,
  quantity: true,
  hull_no: true,
} satisfies Record<keyof MpsLine, true>;
const SCHEDULED_RECEIPT_KEYS = {
  id: true,
  item: true,
  week: true,
  quantity: true,
  note: true,
} satisfies Record<keyof ScheduledReceipt, true>;

const keys = (value: object) => Object.keys(value).sort();

describe("FR-5, FR-7: kontraktene for hovedplan og åpne ordre", () => {
  it("MpsLine har nøklene i mps-lines-keys.json", () => {
    expect(keys(MPS_LINE_KEYS)).toEqual([...mpsContract.mps_line].sort());
  });

  it("ScheduledReceipt har nøklene i scheduled-receipts-keys.json", () => {
    expect(keys(SCHEDULED_RECEIPT_KEYS)).toEqual(
      [...receiptsContract.scheduled_receipt].sort(),
    );
  });
});
