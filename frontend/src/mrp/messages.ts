/**
 * Rene funksjoner for meldingene fra en MRP-kjøring (FR-13, FR-14, UX-DR7).
 *
 * Kjernen gir meldingene som `type` + tallfelt. Her lages bare den norske teksten og
 * rekkefølgen i visningen: alle E2 før alle E1, og innenfor en type på vare-id og så
 * mottaksuke. Inndataene sjekkes defensivt, så ukjent `type` utelates og manglende
 * `exceptions` gir en tom liste.
 */
import type { MrpResult } from "../api/mrp";

export type MessageTone = "danger" | "warning";

export type MessageCard = {
  key: string;
  tone: MessageTone;
  /** Merkelappen i tekst: «Forfalt» for E2, «Obs» for E1. */
  tag: string;
  itemId: string;
  /** «navn (varenummer)», eller varenummeret alene når varen mangler i `items`. */
  itemLabel: string;
  /** Resten av setningen etter varen. */
  rest: string;
};

type Sortable = { card: MessageCard; rank: number; receiptWeek: number };

/** Ukeantall med riktig tall: «1 uke», «9 uker». */
export function weeks(count: number): string {
  return count === 1 ? "1 uke" : `${count} uker`;
}

/** Hele setningen, varen og resten. */
export function messageText(card: MessageCard): string {
  return `${card.itemLabel} ${card.rest}`;
}

/** Meldingene fra kjøringen i visningsrekkefølge. Ukjent `type` utelates. */
export function messageCards(
  result: MrpResult | null | undefined,
): MessageCard[] {
  const exceptions: unknown = result?.exceptions;
  if (!Array.isArray(exceptions)) return [];
  const items = result?.items ?? {};
  const sortable: Sortable[] = [];
  for (const raw of exceptions as unknown[]) {
    if (typeof raw !== "object" || raw === null) continue;
    const exception = raw as Record<string, unknown>;
    const itemId = String(exception.item ?? "");
    const name = Object.hasOwn(items, itemId) ? items[itemId]?.name : undefined;
    const itemLabel = name ? `${name} (${itemId})` : itemId;
    if (exception.type === "PAST_DUE_RELEASE") {
      const receiptWeek = Number(exception.receipt_week);
      sortable.push({
        rank: 0,
        receiptWeek,
        card: {
          key: `E2|${itemId}|${receiptWeek}|${exception.release_week}`,
          tone: "danger",
          tag: "Forfalt",
          itemId,
          itemLabel,
          rest:
            `skulle vært bestilt for ${weeks(Number(exception.weeks_past_due))} siden. ` +
            `Bestilles den nå, kommer den tidligst i uke ${exception.earliest_receipt_week}.`,
        },
      });
    } else if (exception.type === "LEAD_TIME_EXCEEDS_HORIZON") {
      sortable.push({
        rank: 1,
        receiptWeek: 0,
        card: {
          key: `E1|${itemId}`,
          tone: "warning",
          tag: "Obs",
          itemId,
          itemLabel,
          rest:
            `har ledetid ${weeks(Number(exception.lead_time_weeks))}, ` +
            `som er lengre enn horisonten på ${weeks(Number(exception.horizon_weeks))}.`,
        },
      });
    }
  }
  sortable.sort(
    (a, b) =>
      a.rank - b.rank ||
      compareText(a.card.itemId, b.card.itemId) ||
      a.receiptWeek - b.receiptWeek,
  );
  // Nøkkelen gjøres unik også om to meldinger skulle være like.
  return sortable.map(({ card }, index) => ({
    ...card,
    key: `${card.key}|${index}`,
  }));
}

function compareText(a: string, b: string): number {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}
