/**
 * Svaret fra `GET /api/bom` for scenario A, slik backend gir det: varene og linjene sortert på
 * varenummer (vedtak 3), med LLC fra `expected.json` og partireglene fra `input.json` (bare
 * PLT-900 har FOQ 25). Nøklene sjekkes mot `testdata/bom-keys.json` i `bom.contract.test.ts`.
 */
import type { Bom, BomItem } from "../api/bom";

function item(
  id: string,
  name: string,
  source: "make" | "purchase",
  lead_time_weeks: number,
  low_level_code: number,
  lot_quantity: number | null = null,
): BomItem {
  return {
    id,
    name,
    source,
    lead_time_weeks,
    lot_rule: lot_quantity === null ? "L4L" : "FOQ",
    lot_quantity,
    low_level_code,
  };
}

export function scenarioABom(): Bom {
  return {
    items: [
      item("DEK-300", "Dekk og overbygg", "make", 2, 1),
      item("GIR-220", "Gir og propellanlegg", "purchase", 8, 2),
      item("MAS-200", "Maskinpakke, installert", "make", 2, 1),
      item("MOT-210", "Hovedmotor (import)", "purchase", 20, 2),
      item("PLT-900", "Stålplate 8 mm, 2000x6000", "purchase", 3, 3, 25),
      item("PRF-910", "Profil/spant, 6 m", "purchase", 2, 3),
      item(
        "RBE-000",
        "Testfartøy RBE Service 15 (komplett fartøy)",
        "make",
        2,
        0,
      ),
      item("SEK-110", "Skrogseksjon (blokk)", "make", 2, 2),
      item("SKR-100", "Skrog, sammenstilt", "make", 3, 1),
      item("STY-310", "Styrehus", "make", 2, 2),
      item("VIN-920", "Vinduspakke styrehus", "purchase", 6, 3),
    ],
    lines: [
      { parent: "DEK-300", child: "PLT-900", qty_per: 8 },
      { parent: "DEK-300", child: "STY-310", qty_per: 1 },
      { parent: "MAS-200", child: "GIR-220", qty_per: 1 },
      { parent: "MAS-200", child: "MOT-210", qty_per: 1 },
      { parent: "RBE-000", child: "DEK-300", qty_per: 1 },
      { parent: "RBE-000", child: "MAS-200", qty_per: 1 },
      { parent: "RBE-000", child: "SKR-100", qty_per: 1 },
      { parent: "SEK-110", child: "PLT-900", qty_per: 6 },
      { parent: "SEK-110", child: "PRF-910", qty_per: 10 },
      { parent: "SKR-100", child: "SEK-110", qty_per: 4 },
      { parent: "STY-310", child: "PLT-900", qty_per: 4 },
      { parent: "STY-310", child: "VIN-920", qty_per: 1 },
    ],
  };
}
