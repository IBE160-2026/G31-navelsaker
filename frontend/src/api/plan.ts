/**
 * Inndataene på `/plan`: hovedplan, åpne ordre og lagerbeholdning (FR-5, FR-6, FR-7).
 *
 * Typene følger API-et fra story 4.1 med `snake_case`. Nøklene i `Item` er låst i
 * `testdata/items-keys.json` (story 4.5, vedtak 5, `items.contract.test.ts`), og nøklene i
 * `MpsLine` og `ScheduledReceipt` i `testdata/mps-lines-keys.json` og
 * `testdata/scheduled-receipts-keys.json` (tiltak 20, `plan.contract.test.ts`). Tallfeltene i
 * kroppene kan være tekst, fordi det som ikke er et heltall, sendes som det ble skrevet, så
 * backend avgjør (FR-8, AD-7).
 * `PUT` erstatter hele raden, så `note` på en åpen ordre må sendes hver gang.
 */
import { apiFetch } from "./client";

export type Item = {
  id: string;
  name: string;
  source: string;
  unit: string;
  on_hand: number;
  lead_time_weeks: number;
  /** `"L4L"` eller `"FOQ"`. */
  lot_rule: string;
  /** Kvantumet ved FOQ, ellers `null`. */
  lot_quantity: number | null;
  /** Varen kan ha linjer i hovedplanen (vedtak 1 i story 4.2). */
  level_zero: boolean;
};

export type MpsLine = {
  id: number;
  item: string;
  week: number;
  quantity: number;
  hull_no: number;
};

export type ScheduledReceipt = {
  id: number;
  item: string;
  week: number;
  quantity: number;
  note: string;
};

/** Et tallfelt slik det sendes: heltall som tall, alt annet som teksten selv. */
export type IntInput = number | string;

export type MpsLineBody = {
  item: string;
  week: IntInput;
  quantity: IntInput;
  hull_no: IntInput;
};

export type ScheduledReceiptBody = {
  item: string;
  week: IntInput;
  quantity: IntInput;
  note: string;
};

const MPS = "/api/mps-lines";
const RECEIPTS = "/api/scheduled-receipts";
const ITEMS = "/api/items";

export function listItems(): Promise<Item[]> {
  return apiFetch<Item[]>(ITEMS);
}

export function patchOnHand(id: string, onHand: IntInput): Promise<Item> {
  return apiFetch<Item>(`${ITEMS}/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { on_hand: onHand },
  });
}

export function listMpsLines(): Promise<MpsLine[]> {
  return apiFetch<MpsLine[]>(MPS);
}

export function createMpsLine(body: MpsLineBody): Promise<MpsLine> {
  return apiFetch<MpsLine>(MPS, { method: "POST", body });
}

export function replaceMpsLine(
  id: number,
  body: MpsLineBody,
): Promise<MpsLine> {
  return apiFetch<MpsLine>(`${MPS}/${id}`, { method: "PUT", body });
}

export function deleteMpsLine(id: number): Promise<void> {
  return apiFetch<void>(`${MPS}/${id}`, { method: "DELETE" });
}

export function listScheduledReceipts(): Promise<ScheduledReceipt[]> {
  return apiFetch<ScheduledReceipt[]>(RECEIPTS);
}

export function createScheduledReceipt(
  body: ScheduledReceiptBody,
): Promise<ScheduledReceipt> {
  return apiFetch<ScheduledReceipt>(RECEIPTS, { method: "POST", body });
}

export function replaceScheduledReceipt(
  id: number,
  body: ScheduledReceiptBody,
): Promise<ScheduledReceipt> {
  return apiFetch<ScheduledReceipt>(`${RECEIPTS}/${id}`, {
    method: "PUT",
    body,
  });
}

export function deleteScheduledReceipt(id: number): Promise<void> {
  return apiFetch<void>(`${RECEIPTS}/${id}`, { method: "DELETE" });
}

/** Tilbakestiller alle inndata til scenario A og sletter kjøringene (FR-3). Svaret er 204. */
export function resetToFixture(): Promise<void> {
  return apiFetch<void>("/api/reset", { method: "POST" });
}
