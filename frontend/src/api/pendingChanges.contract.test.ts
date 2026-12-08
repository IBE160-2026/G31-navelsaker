/**
 * Vedtak 1 i story 4.6: typen for svaret fra `GET /api/pending-changes` har de samme nøklene som
 * `testdata/pending-changes-keys.json`. Backendtesten `test_ad6_keys_match_contract` sjekker et
 * ekte svar mot den samme fila.
 */
import { describe, expect, it } from "vitest";
import contract from "../../../testdata/pending-changes-keys.json";
import type { PendingChanges } from "./pendingChanges";

/** `satisfies` gjør at `npm run build` feiler hvis typen og lista ikke har de samme nøklene. */
const PENDING_CHANGES_KEYS = { count: true } satisfies Record<
  keyof PendingChanges,
  true
>;

describe("AD-6: kontrakten for ikke-kjørte endringer (testdata/pending-changes-keys.json)", () => {
  it("typen har nøklene i fila", () => {
    expect(Object.keys(PENDING_CHANGES_KEYS).sort()).toEqual(
      [...contract.pending_changes].sort(),
    );
  });
});
