/**
 * BOM-treet fra `GET /api/bom` (FR-4, AD-7, story 4.4).
 *
 * Svaret er flatt (vedtak 1): varene med lavnivåkoden fra `rbe.mrp` og BOM-linjene, begge sortert
 * på varenummer (vedtak 3). Frontend bygger treet av linjene, men regner aldri LLC selv.
 * Nøklene er låst i `testdata/bom-keys.json` (vedtak 5, `bom.contract.test.ts`).
 */
import { apiFetch } from "./client";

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
