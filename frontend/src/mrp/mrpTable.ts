/**
 * Rene funksjoner for MRP-tabellen per vare (FR-15, FR-17, UX-DR9, UX-DR10, UX-DR11).
 *
 * Frontend regner ikke MRP, og sammenligner aldri kjøringer selv: endrede celler slås opp i
 * `changes.cells` fra API-et. Funksjonene grupperer, filtrerer og formaterer det backend har
 * beregnet. Det eneste som summeres, er de forfalte forslagene i kolonnen «Før u1»
 * (`pastDueTotal`).
 */
import type {
  ChangedCell,
  ItemResult,
  MrpResult,
  PastDueRequirement,
  WeekField,
} from "../api/mrp";
import {
  compareText,
  isPastDue,
  sourceLabel,
  weekLabel,
  weeks,
} from "./proposals";

export type ListItem = { id: string; name: string };

/** Adressen til MRP-tabellen for en vare. */
export function itemPath(id: string): string {
  return `/mrp/${encodeURIComponent(id)}`;
}

/** Én gruppe i varelista: «Nivå N» for lavnivåkode N. */
export type ItemGroup = { level: number; label: string; items: ListItem[] };

export type TableRow = {
  label: string;
  /** Cellen i «Før u1». Tom tekst når den ikke fylles. */
  before: string;
  /**
   * Én celle per uke, indeks 0 er uke 1. Nuller er tom tekst, unntatt i beregnet lager og i
   * endrede celler (vedtak 1 i story 5.3).
   */
  cells: string[];
  /** Verdien fra forrige kjøring i «Før u1» (uke 0), `null` når cellen er uendret. */
  previousBefore: number | null;
  /** Verdien fra forrige kjøring per uke, indeks 0 er uke 1, `null` når cellen er uendret. */
  previous: (number | null)[];
};

/** De seks radene i tabellen og i CSV-fila (FR-15, FR-19), med feltnavnene fra fasiten. */
export const ROWS: { field: WeekField; label: string }[] = [
  { field: "gross_requirements", label: "Bruttobehov" },
  { field: "scheduled_receipts", label: "Åpne ordre" },
  { field: "projected_on_hand", label: "Beregnet lager" },
  { field: "net_requirements", label: "Nettobehov" },
  { field: "planned_order_receipts", label: "Planlagt mottak" },
  { field: "planned_order_releases", label: "Planlagt frigivelse" },
];

/**
 * Varene i kjøringen, én gruppe per lavnivåkode stigende, sortert på varenummer i gruppen.
 * `null` og `undefined` gir en tom liste.
 */
export function itemGroups(result: MrpResult | null | undefined): ItemGroup[] {
  const byLevel = new Map<number, ListItem[]>();
  for (const [id, item] of Object.entries(result?.items ?? {})) {
    const level = item.low_level_code;
    const group = byLevel.get(level) ?? [];
    group.push({ id, name: item.name });
    byLevel.set(level, group);
  }
  return [...byLevel.entries()]
    .sort(([a], [b]) => a - b)
    .map(([level, items]) => ({
      level,
      label: `Nivå ${level}`,
      items: items.sort((a, b) => compareText(a.id, b.id)),
    }));
}

/**
 * Gruppene med bare varene der nummer eller navn inneholder `query`, uten hensyn til store og
 * små bokstaver. Tomme grupper tas ikke med. Tomt søk gir alle.
 */
export function filterGroups(groups: ItemGroup[], query: string): ItemGroup[] {
  const needle = query.trim().toLocaleLowerCase("nb");
  if (needle === "") return groups;
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.id.toLocaleLowerCase("nb").includes(needle) ||
          item.name.toLocaleLowerCase("nb").includes(needle),
      ),
    }))
    .filter((group) => group.items.length > 0);
}

/** Overskriftslinja: «Innkjøp · Ledetid 3 uker · FOQ 25 · Lavnivåkode 3», «–» for det som mangler. */
export function itemSummary(item: ItemResult): string {
  const leadTime =
    typeof item.lead_time_weeks === "number"
      ? weeks(item.lead_time_weeks)
      : "–";
  return [
    sourceLabel(item.source),
    `Ledetid ${leadTime}`,
    lotSizingLabel(item.lot_sizing),
    `Lavnivåkode ${item.low_level_code}`,
  ].join(" · ");
}

function lotSizingLabel(lotSizing: ItemResult["lot_sizing"]): string {
  if (lotSizing?.rule === "L4L") return "L4L";
  if (lotSizing?.rule === "FOQ") return `FOQ ${lotSizing.quantity}`;
  return "–";
}

function pastDueOrders(item: ItemResult) {
  return (item.planned_orders ?? []).filter((order) =>
    isPastDue(order.release_week),
  );
}

/**
 * Summen av de forfalte forslagene for varen, 0 uten forfalte. Dette er det eneste frontend
 * summerer, og både skjermen (`pastDueReleases`) og CSV-fila (FR-19) bruker det.
 */
export function pastDueTotal(item: ItemResult): number {
  return pastDueOrders(item).reduce((sum, order) => sum + order.quantity, 0);
}

/**
 * «Før u1» i planlagt frigivelse: summen av de forfalte forslagene, så frigivelsesukene
 * stigende i parentes, for eksempel «2 (u−3, u0)». Tom tekst uten forfalte forslag.
 */
export function pastDueReleases(item: ItemResult): string {
  const pastDue = pastDueOrders(item);
  if (pastDue.length === 0) return "";
  const total = pastDueTotal(item);
  const releaseWeeks = [
    ...new Set(pastDue.map((order) => order.release_week)),
  ].sort((a, b) => a - b);
  return `${total} (${releaseWeeks.map(weekLabel).join(", ")})`;
}

/** De endrede cellene for varen `id` (FR-17). Tom liste når `cells` er tom eller mangler. */
export function itemChangedCells(
  cells: ChangedCell[] | null | undefined,
  id: string,
): ChangedCell[] {
  return (cells ?? []).filter((cell) => cell.item === id);
}

/**
 * De seks radene i tabellen. Antall uker følger arraylengden. `changed` er de endrede cellene
 * for varen (`itemChangedCells`): uke 0 er «Før u1», uke n er indeks n−1 (FR-17).
 */
export function tableRows(
  item: ItemResult,
  changed: ChangedCell[] = [],
): TableRow[] {
  return ROWS.map(({ field, label }) => {
    const previousByWeek = new Map<number, number>();
    for (const cell of changed) {
      if (cell.field === field) previousByWeek.set(cell.week, cell.before);
    }
    const keepZero = field === "projected_on_hand";
    const previousBefore = previousByWeek.get(0) ?? null;
    let before = "";
    if (keepZero) before = String(item.on_hand);
    if (field === "planned_order_releases") {
      before = pastDueReleases(item);
      if (before === "" && previousBefore !== null) before = "0";
    }
    const values = item[field] ?? [];
    const previous = values.map(
      (_, index) => previousByWeek.get(index + 1) ?? null,
    );
    return {
      label,
      before,
      cells: values.map((value, index) =>
        value === 0 && !keepZero && previous[index] === null
          ? ""
          : String(value),
      ),
      previousBefore,
      previous,
    };
  });
}

/** Antall ukekolonner: lengden på den lengste ukesarrayen. */
export function weekCount(item: ItemResult): number {
  return Math.max(0, ...ROWS.map(({ field }) => item[field]?.length ?? 0));
}

/** Merknaden under tabellen (R11): summen og bidraget per forelder. */
export type PastDueNote = { total: number; parents: PastDueRequirement[] };

/**
 * Merknaden om bruttobehov i uke 1 fra forfalte forslag hos foreldrene (vedtak 1 i story 3.4).
 * `null` når lista er tom eller mangler (eldre kjøring).
 */
export function pastDueNote(item: ItemResult): PastDueNote | null {
  const parents = item.past_due_requirements ?? [];
  if (parents.length === 0) return null;
  const total = parents.reduce((sum, parent) => sum + parent.quantity, 0);
  return { total, parents };
}

/** Skilletegnet foran element nummer `index` av `count`: «», «, » eller « og » foran det siste. */
export function listSeparator(index: number, count: number): string {
  if (index === 0) return "";
  return index === count - 1 ? " og " : ", ";
}
