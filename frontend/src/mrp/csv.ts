/**
 * CSV-filer for norsk Excel (FR-19): bestillingsforslagene på `/forslag` og MRP-tabellen for én
 * vare på `/mrp/:vare`, fra siste kjøring.
 *
 * Fila lages i nettleseren fra de samme dataene som tabellene (vedtak 1 i story 7.1). Frontend
 * regner ikke MRP: radene kommer fra `proposalRows` og ukesarrayene i kjøringen, og det eneste
 * som summeres, er de forfalte forslagene (`pastDueTotal`).
 *
 * Format: semikolon mellom feltene, CRLF mellom radene og BOM først, så Excel leser UTF-8.
 * Tall skrives med vanlig bindestrek som minus (`-8`), så Excel kan regne med dem.
 */
import type { ItemResult } from "../api/mrp";
import { pastDueTotal, ROWS, weekCount } from "./mrpTable";
import { isPastDue, type ProposalRow, pad, sourceLabel } from "./proposals";

/** Byte order mark (U+FEFF). Uten den leser Excel fila som Windows-1252 og ødelegger æøå. */
const BOM = String.fromCharCode(0xfeff);

type Field = string | number;

/** Ett felt: i anførselstegn, med `""` for `"`, når det har `;`, `"` eller linjeskift. */
function csvField(value: Field): string {
  const text = String(value);
  return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Hele fila: BOM, så radene med semikolon mellom feltene og CRLF etter hver rad. */
export function csvText(rows: Field[][]): string {
  return `${BOM}${rows.map((row) => `${row.map(csvField).join(";")}\r\n`).join("")}`;
}

const PROPOSAL_HEADER = [
  "Vare",
  "Navn",
  "Type",
  "Antall",
  "Frigivelsesuke",
  "Mottaksuke",
  "Forfalt",
];

/**
 * Bestillingsforslagene som CSV (vedtak 2 og 3): radene slik tabellen viser dem, uten
 * endringsmarkeringer. Kalleren sender bare forslagene i siste kjøring, ikke de borte.
 */
export function proposalsCsv(rows: ProposalRow[]): string {
  return csvText([
    PROPOSAL_HEADER,
    ...rows.map((row) => [
      row.itemId,
      row.name,
      sourceLabel(row.source),
      row.quantity,
      row.releaseWeek,
      row.receiptWeek,
      isPastDue(row.releaseWeek) ? "Ja" : "Nei",
    ]),
  ]);
}

/**
 * MRP-tabellen for én vare som CSV (vedtak 2): «Rad», «Før u1» og én kolonne per uke etter
 * `weekCount`. Null skrives som `0`. «Før u1» er lagerbeholdningen i beregnet lager og summen av
 * de forfalte forslagene i planlagt frigivelse, og tom i de andre radene.
 */
export function mrpTableCsv(item: ItemResult): string {
  const count = weekCount(item);
  const header = [
    "Rad",
    "Før u1",
    ...Array.from({ length: count }, (_, index) => `Uke ${index + 1}`),
  ];
  const rows = ROWS.map(({ field, label }) => {
    let before: Field = "";
    if (field === "projected_on_hand") before = item.on_hand;
    if (field === "planned_order_releases") before = pastDueTotal(item);
    const values = item[field] ?? [];
    return [
      label,
      before,
      ...Array.from({ length: count }, (_, index) => values[index] ?? 0),
    ];
  });
  return csvText([header, ...rows]);
}

/** Tidspunktet for kjøringen i lokal tid til filnavnet: «2026-12-11-1042» (vedtak 4). */
function runStamp(createdAt: string): string {
  const date = new Date(createdAt);
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`;
}

/** «bestillingsforslag-2026-12-11-1042.csv» (vedtak 4). */
export function proposalsFileName(createdAt: string): string {
  return `bestillingsforslag-${runStamp(createdAt)}.csv`;
}

/** «mrp-tabell-PLT-900-2026-12-11-1042.csv». Varenummeret brukes som det er (vedtak 4). */
export function mrpTableFileName(itemId: string, createdAt: string): string {
  return `mrp-tabell-${itemId}-${runStamp(createdAt)}.csv`;
}
