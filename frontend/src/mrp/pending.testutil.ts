/**
 * Testhjelper for `GET /api/pending-changes` (story 4.6). Sidetestene svarer på adressen her,
 * utenfor kallogger og `fetch`-mocker, så testene fra før 4.6 sjekker det de ble skrevet for.
 * `count` styrer antallet, `fail` gir 500, og `fetches` teller hentingene.
 */
export const PENDING_PATH = "/api/pending-changes";

export type PendingStub = { count: number; fail: boolean; fetches: number };

export function pendingStub(count = 0): PendingStub {
  return { count, fail: false, fetches: 0 };
}

/** Svaret på `GET /api/pending-changes`, eller `null` for alle andre adresser. */
export function servePending(
  input: RequestInfo | URL,
  stub: PendingStub,
): Response | null {
  if (String(input) !== PENDING_PATH) return null;
  stub.fetches++;
  const [status, body] = stub.fail
    ? [500, { detail: "Intern feil" }]
    : [200, { count: stub.count }];
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
