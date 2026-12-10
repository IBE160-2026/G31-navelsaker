/**
 * Kjøring av MRP og siste kjøring (FR-9, FR-16, FR-17).
 *
 * Typene følger resultatformen fra AD-2 med `snake_case`, uten omdøping. Kallene går med
 * `apiFetch` og relativ adresse, så de går gjennom Vite-proxyen og er `same-origin` for vernet
 * mot skrivende kall fra andre sider (AD-8, AD-11).
 */
import { apiFetch } from "./client";

export type Source = "make" | "purchase";

export type LotSizing = { rule: "L4L" } | { rule: "FOQ"; quantity: number };

export type PlannedOrder = {
  receipt_week: number;
  release_week: number;
  quantity: number;
};

/** Bidraget fra én forelders forfalte forslag til bruttobehovet i uke 1 (R11). */
export type PastDueRequirement = {
  parent: string;
  quantity: number;
};

/** Ukesarrayene, med indeks 0 = uke 1. */
export type WeekField =
  | "gross_requirements"
  | "scheduled_receipts"
  | "projected_on_hand"
  | "net_requirements"
  | "planned_order_receipts"
  | "planned_order_releases";

/**
 * Resultatet for én vare. `source`, `lead_time_weeks` og `lot_sizing` kom i story 3.2 og
 * `past_due_requirements` i story 3.4, så en kjøring lagret før det mangler dem.
 */
export type ItemResult = {
  name: string;
  source?: Source;
  unit: string;
  lead_time_weeks?: number;
  on_hand: number;
  lot_sizing?: LotSizing;
  low_level_code: number;
  gross_requirements: number[];
  scheduled_receipts: number[];
  projected_on_hand: number[];
  net_requirements: number[];
  planned_order_receipts: number[];
  planned_order_releases: number[];
  planned_orders: PlannedOrder[];
  past_due_requirements?: PastDueRequirement[];
};

export type LeadTimeExceedsHorizon = {
  type: "LEAD_TIME_EXCEEDS_HORIZON";
  item: string;
  lead_time_weeks: number;
  horizon_weeks: number;
};

export type PastDueRelease = {
  type: "PAST_DUE_RELEASE";
  item: string;
  quantity: number;
  receipt_week: number;
  release_week: number;
  weeks_past_due: number;
  earliest_receipt_week: number;
};

export type MrpException = LeadTimeExceedsHorizon | PastDueRelease;

/**
 * `items` er et objekt, så rekkefølgen backend sender varene i (AD-3), holder ikke: nøkler
 * som ser ut som heltall, kommer først. Visningene sorterer selv.
 */
export type MrpResult = {
  items: Record<string, ItemResult>;
  exceptions: MrpException[];
};

/** Et bestillingsforslag i `changes`, med identiteten fra FR-17. */
export type ChangedOrder = {
  item: string;
  quantity: number;
  receipt_week: number;
  release_week: number;
};

export type PairDirection = "worsened" | "improved" | "changed";

/** To meldinger av samme type for samme vare, ulike i minst ett felt. */
export type ExceptionPair = {
  before: MrpException;
  after: MrpException;
  direction: PairDirection;
};

/** En endret celle. Uke 0 er «Før u1» (AD-6). Brukes i story 5.3. */
export type ChangedCell = {
  item: string;
  field: WeekField;
  week: number;
  before: number;
  after: number;
};

/**
 * Endringene fra forrige kjøring til denne, `compare_runs` i backend uendret (FR-17, AD-6).
 * Uten forrige kjøring er alle listene tomme. Frontend regner aldri endringer selv.
 */
export type RunChanges = {
  planned_orders: { added: ChangedOrder[]; removed: ChangedOrder[] };
  exceptions: {
    added: MrpException[];
    resolved: MrpException[];
    paired: ExceptionPair[];
  };
  cells: ChangedCell[];
};

/** En lagret kjøring. `created_at` er UTC i ISO 8601. */
export type MrpRun = {
  id: number;
  created_at: string;
  result: MrpResult;
  changes: RunChanges;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Om et svar ser ut som en kjøring: tall `id`, tekst `created_at`, `result` med objektet
 * `items` og lista `exceptions`, og objektet `changes`. Hver vare og hver endring sjekkes ikke:
 * backend gir alltid hele kjøringer, og kontraktstestene i backend sjekker det. Sjekken fanger
 * bare svar som ikke er en kjøring i det hele tatt, som `index.html` fra en feil satt opp proxy.
 */
export function isMrpRun(value: unknown): value is MrpRun {
  return (
    isObject(value) &&
    typeof value.id === "number" &&
    typeof value.created_at === "string" &&
    isObject(value.result) &&
    isObject(value.result.items) &&
    Array.isArray(value.result.exceptions) &&
    isObject(value.changes)
  );
}

/**
 * Feilen når API-et svarer uten feil, men ikke med en kjøring, for eksempel `index.html` når
 * proxyen er feil satt opp. `errorText` gir den vanlige teksten om at serveren ikke svarte.
 */
function notARun(path: string): Error {
  return new Error(`${path} svarte ikke med en kjøring`);
}

/** Siste kjøring, eller `null` når det ikke finnes noen. Kaster hvis svaret er noe annet. */
export async function getLatestRun(): Promise<MrpRun | null> {
  const path = "/api/mrp-runs/latest";
  const latest = await apiFetch<unknown>(path);
  if (latest === null || isMrpRun(latest)) return latest;
  throw notARun(path);
}

/**
 * Kjører MRP på inndataene slik de er lagret nå, og gir den lagrede kjøringen (201). Kaster
 * hvis svaret ikke er en kjøring.
 */
export async function createRun(): Promise<MrpRun> {
  const path = "/api/mrp-runs";
  const run = await apiFetch<unknown>(path, { method: "POST" });
  if (isMrpRun(run)) return run;
  throw notARun(path);
}
