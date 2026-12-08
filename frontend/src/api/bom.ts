/**
 * BOM-treet fra `GET /api/bom` (FR-4, AD-7, story 4.4).
 *
 * Svaret er flatt (vedtak 1): varene med lavnivåkoden fra `rbe.mrp` og BOM-linjene, begge sortert
 * på varenummer (vedtak 3). Frontend bygger treet av linjene, men regner aldri LLC selv.
 * Nøklene er låst i `testdata/bom-keys.json` (vedtak 5, `bom.contract.test.ts`).
 */
import { apiFetch } from "./client";
import type { IntInput, Item } from "./plan";

export type BomItem = {
  id: string;
  name: string;
  source: string;
  lead_time_weeks: number;
  /** `"L4L"` eller `"FOQ"`. */
  lot_rule: string;
  /** Kvantumet ved FOQ, ellers `null`. */
  lot_quantity: number | null;
  low_level_code: number;
};

export type BomLine = {
  parent: string;
  child: string;
  qty_per: number;
};

export type Bom = {
  items: BomItem[];
  lines: BomLine[];
};

export function fetchBom(): Promise<Bom> {
  return apiFetch<Bom>("/api/bom");
}

/**
 * Varedataene som sendes fra redigeringspanelet (FR-18, story 4.5). Tallfeltene kan være tekst,
 * fordi det som ikke er et heltall, sendes som det ble skrevet, så backend avgjør (FR-8, AD-7).
 * `lot_quantity` er `null` ved L4L og ved FOQ uten kvantum, så backend gir meldingen.
 */
export type ItemDataBody = {
  lead_time_weeks: IntInput;
  lot_rule: string;
  lot_quantity: IntInput | null;
};

export type BomLineBody = ItemDataBody & { qty_per: IntInput };

/** Svaret fra `PATCH /api/bom-lines`: linjen og barnet i formen fra `GET /api/bom`. */
export type BomLineEdit = { line: BomLine; item: BomItem };

/**
 * Mengde per og varedataene for barnet i ett kall og én transaksjon (vedtak 1). Panelet sender
 * bare feltene som er endret (vedtak 1 i tiltak 19).
 */
export function patchBomLine(
  parent: string,
  child: string,
  body: Partial<BomLineBody>,
): Promise<BomLineEdit> {
  const path = `/api/bom-lines/${encodeURIComponent(parent)}/${encodeURIComponent(child)}`;
  return apiFetch<BomLineEdit>(path, { method: "PATCH", body });
}

/** Varedataene for en vare uten BOM-linje over seg, altså rotnoden (vedtak 1). */
export function patchItemData(
  id: string,
  body: Partial<ItemDataBody>,
): Promise<Item> {
  return apiFetch<Item>(`/api/items/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body,
  });
}
