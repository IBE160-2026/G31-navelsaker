/**
 * Rene funksjoner for meldingene fra en MRP-kjøring (FR-13, FR-14, FR-17, UX-DR7, UX-DR19).
 *
 * Kjernen gir meldingene som `type` + tallfelt, og endringene fra forrige kjøring i `changes`.
 * Her lages bare den norske teksten, merkelappene for endringene og rekkefølgen i visningen:
 * røde kort, så rav og så grønne, og innenfor en farge på vare-id og så mottaksuke. Frontend
 * regner aldri endringer: en melding får en endring bare når den er lik en melding i
 * `changes` i alle feltene. Inndataene sjekkes defensivt, så ukjent `type` utelates og
 * manglende `exceptions` eller `changes` gir tomme lister.
 */
import type { MrpException, MrpResult, RunChanges } from "../api/mrp";
import type { ChangeLabel } from "./ChangeTag";
import { compareText, weeks } from "./proposals";

export type MessageTone = "danger" | "warning" | "success";

/** Endringen fra forrige kjøring, med typen som telles i overskriften. */
export type MessageChange = ChangeLabel & {
  kind: "added" | "worsened" | "improved" | "changed";
};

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
  /** Endringen fra forrige kjøring, eller `undefined` for en uendret melding. */
  change?: MessageChange;
};

/** En melding fra forrige kjøring som ikke finnes lenger, med «Løst: » foran teksten. */
export type ResolvedMessage = { key: string; text: string };

type Built = { card: MessageCard; receiptWeek: number };

type Items = MrpResult["items"];

/** Hele setningen, varen og resten. */
export function messageText(card: MessageCard): string {
  return `${card.itemLabel} ${card.rest}`;
}

/** Kortet for én melding, eller `null` for ukjent `type`. */
function buildCard(raw: unknown, items: Items): Built | null {
  if (typeof raw !== "object" || raw === null) return null;
  const exception = raw as Record<string, unknown>;
  const itemId = String(exception.item ?? "");
  const name = Object.hasOwn(items, itemId) ? items[itemId]?.name : undefined;
  const itemLabel = name ? `${name} (${itemId})` : itemId;
  if (exception.type === "PAST_DUE_RELEASE") {
    const receiptWeek = Number(exception.receipt_week);
    return {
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
    };
  }
  if (exception.type === "LEAD_TIME_EXCEEDS_HORIZON") {
    return {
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
    };
  }
  return null;
}

/** Om to meldinger er like i alle feltene. */
function sameFields(a: unknown, b: unknown): boolean {
  if (typeof a !== "object" || a === null) return false;
  if (typeof b !== "object" || b === null) return false;
  const left = Object.entries(a);
  const right = b as Record<string, unknown>;
  return (
    left.length === Object.keys(right).length &&
    left.every(
      ([key, value]) => Object.hasOwn(right, key) && right[key] === value,
    )
  );
}

/** Tar ut og gir første oppføring i `list` som er lik `exception`, så like duplikater tas i rekkefølge. */
function take<T>(list: T[], exception: unknown, field: (entry: T) => unknown) {
  const index = list.findIndex((entry) => sameFields(field(entry), exception));
  return index < 0 ? undefined : list.splice(index, 1)[0];
}

function arrayOf<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

/** Teksten for et par, fra `before` og `after` (UX-DR19). */
function pairChange(
  before: MrpException,
  after: MrpException,
  direction: unknown,
): MessageChange {
  if (before.type === "PAST_DUE_RELEASE" && after.type === "PAST_DUE_RELEASE") {
    const span = `${before.weeks_past_due} → ${after.weeks_past_due} uker`;
    if (direction === "worsened") {
      return {
        kind: "worsened",
        arrow: "▲",
        text: `Forverret: ${span}`,
        tone: "danger",
      };
    }
    if (direction === "improved") {
      return {
        kind: "improved",
        arrow: "▼",
        text: `Forbedret: ${span}`,
        tone: "success",
      };
    }
  }
  if (
    before.type === "LEAD_TIME_EXCEEDS_HORIZON" &&
    after.type === "LEAD_TIME_EXCEEDS_HORIZON" &&
    before.lead_time_weeks !== after.lead_time_weeks
  ) {
    return {
      kind: "changed",
      text: `Endret: ledetid ${before.lead_time_weeks} → ${after.lead_time_weeks} uker`,
      tone: null,
    };
  }
  return { kind: "changed", text: "Endret", tone: null };
}

const TONE_RANK: Record<MessageTone, number> = {
  danger: 0,
  warning: 1,
  success: 2,
};

/**
 * Meldingene fra kjøringen i visningsrekkefølge, med endringen fra `changes` (FR-17). En
 * forbedret melding får hele kortet grønt og står etter de rav (vedtak 3). Ukjent `type`
 * utelates.
 */
export function messageCards(
  result: MrpResult | null | undefined,
  changes?: RunChanges | null,
): MessageCard[] {
  const exceptions: unknown = result?.exceptions;
  if (!Array.isArray(exceptions)) return [];
  const items = result?.items ?? {};
  const added = [...arrayOf<MrpException>(changes?.exceptions?.added)];
  const paired = [
    ...arrayOf<RunChanges["exceptions"]["paired"][number]>(
      changes?.exceptions?.paired,
    ),
  ];
  const built: Built[] = [];
  for (const raw of exceptions as unknown[]) {
    const entry = buildCard(raw, items);
    if (!entry) continue;
    const pair = take(paired, raw, (candidate) => candidate?.after);
    if (pair) {
      entry.card.change = pairChange(pair.before, pair.after, pair.direction);
      if (entry.card.change.kind === "improved") entry.card.tone = "success";
    } else if (take(added, raw, (candidate) => candidate)) {
      entry.card.change = { kind: "added", text: "ny", tone: null };
    }
    built.push(entry);
  }
  built.sort(
    (a, b) =>
      TONE_RANK[a.card.tone] - TONE_RANK[b.card.tone] ||
      compareText(a.card.itemId, b.card.itemId) ||
      a.receiptWeek - b.receiptWeek,
  );
  // Nøkkelen gjøres unik også om to meldinger skulle være like.
  return built.map(({ card }, index) => ({
    ...card,
    key: `${card.key}|${index}`,
  }));
}

/**
 * Meldingene i `changes.exceptions.resolved` som «Løst: » + teksten, med navnet fra varene i
 * siste kjøring (varer kan ikke slettes i v1). Rekkefølgen er den fra `changes`.
 */
export function resolvedMessages(
  result: MrpResult | null | undefined,
  changes?: RunChanges | null,
): ResolvedMessage[] {
  const items = result?.items ?? {};
  const resolved: ResolvedMessage[] = [];
  for (const raw of arrayOf<unknown>(changes?.exceptions?.resolved)) {
    const entry = buildCard(raw, items);
    if (!entry) continue;
    resolved.push({
      key: `${entry.card.key}|${resolved.length}`,
      text: `Løst: ${messageText(entry.card)}`,
    });
  }
  return resolved;
}

// Bare «ny» bøyes etter antallet (tiltak 23, vedtak 3). De andre ordene, og «løst» under, er
// de samme som merkelappene på kortene og «Løst: …», og står likt i entall og flertall.
const SUMMARY: [MessageChange["kind"], (count: number) => string][] = [
  ["added", (count) => (count === 1 ? "ny" : "nye")],
  ["worsened", () => "forverret"],
  ["improved", () => "forbedret"],
  ["changed", () => "endret"],
];

/**
 * Overskriften for meldingene (vedtak 2): «Meldinger (3)», eller «Meldinger (3: 1 forverret,
 * 1 løst)» med bare typene som finnes, i rekkefølgen ny/nye, forverret, forbedret, endret, løst.
 * Tallet er meldingene i siste kjøring. Løste telles bare i parentesen.
 */
export function messagesHeading(
  cards: MessageCard[],
  resolvedCount: number,
): string {
  const parts: string[] = [];
  for (const [kind, word] of SUMMARY) {
    const count = cards.filter((card) => card.change?.kind === kind).length;
    if (count > 0) parts.push(`${count} ${word(count)}`);
  }
  if (resolvedCount > 0) parts.push(`${resolvedCount} løst`);
  const detail = parts.length > 0 ? `: ${parts.join(", ")}` : "";
  return `Meldinger (${cards.length}${detail})`;
}
