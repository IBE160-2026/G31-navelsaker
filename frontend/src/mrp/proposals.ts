/**
 * Rene funksjoner for visningen av en MRP-kjøring (FR-16).
 *
 * Frontend regner aldri MRP. Funksjonene flater bare ut, sorterer og formaterer det backend
 * har beregnet.
 */
import { ApiError } from "../api/client";
import type { MrpResult, RunChanges, Source } from "../api/mrp";

export const SERVER_ERROR_TEXT =
  "Fikk ikke kontakt med serveren. Sjekk at backend kjører, og prøv igjen.";

/** Ekte minustegn (U+2212), ikke bindestrek. */
const MINUS = "−";

export type ProposalStatus = "same" | "new" | "removed";

export type ProposalRow = {
  /** Unik per rad: vare, antall, uker og status, med løpenummer for like forslag. */
  key: string;
  itemId: string;
  name: string;
  source: Source | undefined;
  quantity: number;
  releaseWeek: number;
  receiptWeek: number;
  /**
   * `"new"` når forslaget er i `changes.planned_orders.added`, `"removed"` for forslagene i
   * `changes.planned_orders.removed`, ellers `"same"` (FR-17).
   */
  status: ProposalStatus;
};

type Order = {
  item: string;
  quantity: number;
  receipt_week: number;
  release_week: number;
};

function sameOrder(a: Order, b: Order): boolean {
  return (
    a.item === b.item &&
    a.quantity === b.quantity &&
    a.receipt_week === b.receipt_week &&
    a.release_week === b.release_week
  );
}

function ordersIn(value: unknown): Order[] {
  return Array.isArray(value) ? (value as Order[]) : [];
}

/**
 * Alle `planned_orders` i kjøringen som én liste, og de fjernede fra `changes`, sortert på
 * frigivelsesuke, vare-id og mottaksuke (FR-16, vedtak 4 i 5.2). Et forslag er nytt når det er
 * likt et forslag i `changes.planned_orders.added` på (vare, antall, mottaksuke,
 * frigivelsesuke). Like duplikater tas i rekkefølge. Navn og type for fjernede forslag hentes
 * fra varene i kjøringen. `null` og `undefined` gir en tom liste.
 */
export function proposalRows(
  result: MrpResult | null | undefined,
  changes?: RunChanges | null,
): ProposalRow[] {
  if (!result?.items) return [];
  const items = result.items;
  const added = [...ordersIn(changes?.planned_orders?.added)];
  const rows: Omit<ProposalRow, "key">[] = [];
  const push = (order: Order, status: ProposalStatus) => {
    const item = Object.hasOwn(items, order.item)
      ? items[order.item]
      : undefined;
    rows.push({
      itemId: order.item,
      name: item?.name ?? "",
      source: item?.source,
      quantity: order.quantity,
      releaseWeek: order.release_week,
      receiptWeek: order.receipt_week,
      status,
    });
  };
  for (const [itemId, item] of Object.entries(items)) {
    for (const planned of item.planned_orders ?? []) {
      const order = { item: itemId, ...planned };
      const index = added.findIndex((candidate) => sameOrder(candidate, order));
      if (index >= 0) added.splice(index, 1);
      push(order, index >= 0 ? "new" : "same");
    }
  }
  for (const order of ordersIn(changes?.planned_orders?.removed)) {
    push(order, "removed");
  }
  rows.sort(
    (a, b) =>
      a.releaseWeek - b.releaseWeek ||
      compareText(a.itemId, b.itemId) ||
      a.receiptWeek - b.receiptWeek,
  );
  const seen = new Map<string, number>();
  return rows.map((row) => {
    const base = `${row.itemId}|${row.quantity}|${row.receiptWeek}|${row.releaseWeek}|${row.status}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return { ...row, key: `${base}|${count}` };
  });
}

/** Sammenligning på kodepunkter, som sorteringen i backend (AD-3). */
export function compareText(a: string, b: string): number {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

/** Uke som i tabeller: «u3», «u0» og «u−8» med ekte minustegn. */
export function weekLabel(week: number): string {
  return week < 0 ? `u${MINUS}${-week}` : `u${week}`;
}

/** Ukeantall med riktig tall: «1 uke», «9 uker». */
export function weeks(count: number): string {
  return count === 1 ? "1 uke" : `${count} uker`;
}

/** Et forslag er forfalt når frigivelsesuka er før første planuke (≤ 0). */
export function isPastDue(releaseWeek: number): boolean {
  return releaseWeek <= 0;
}

/** «Produksjon» for `make`, «Innkjøp» for `purchase`, og «–» for alt annet. */
export function sourceLabel(source: unknown): string {
  if (source === "make") return "Produksjon";
  if (source === "purchase") return "Innkjøp";
  return "–";
}

/**
 * Teksten i feillinjen for et kall som feilet. `null` for 401, der `AuthProvider` sender
 * brukeren til innlogging. 403 og 422 har norsk `detail` fra backend. Alt annet, også 500 og
 * `NetworkError`, gir standardteksten.
 */
export function errorText(error: unknown): string | null {
  if (error instanceof ApiError) {
    if (error.status === 401) return null;
    if ((error.status === 403 || error.status === 422) && error.detail) {
      return error.detail;
    }
  }
  return SERVER_ERROR_TEXT;
}

/** Tallet med ledende nuller: `pad(5)` gir «05». */
export function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}

/** Klokkeslett i lokal tid, «10:42». */
export function clockTime(createdAt: string): string {
  const date = new Date(createdAt);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Tidspunktet for en kjøring i lokal tid: «i dag kl. 10:42» samme dag som `now`, ellers
 * «30.11.2026 kl. 10:42».
 */
export function formatRunTime(createdAt: string, now: Date): string {
  const date = new Date(createdAt);
  const time = `kl. ${clockTime(createdAt)}`;
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) return `i dag ${time}`;
  const day = `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${pad(date.getFullYear(), 4)}`;
  return `${day} ${time}`;
}
