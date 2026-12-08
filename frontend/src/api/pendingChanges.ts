/**
 * Antall lagrede endringer som ikke er tatt med i siste kjøring (AD-6, UX-DR16, story 4.6).
 * Nøklene i `PendingChanges` er låst i `testdata/pending-changes-keys.json`
 * (`pendingChanges.contract.test.ts`).
 */
import { apiFetch } from "./client";

export type PendingChanges = {
  count: number;
};

/** Gir antallet fra `GET /api/pending-changes`. Kaster hvis svaret ikke har et heltall. */
export async function getPendingChanges(): Promise<number> {
  const path = "/api/pending-changes";
  const body = await apiFetch<unknown>(path);
  const count = (body as Partial<PendingChanges> | null)?.count;
  if (typeof count === "number" && Number.isInteger(count) && count >= 0) {
    return count;
  }
  throw new Error(`Uventet svar fra ${path}.`);
}
