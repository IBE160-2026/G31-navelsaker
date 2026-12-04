/**
 * Hjelpere for radredigeringen på `/plan` (FR-8, UX-DR15): verdien som sendes, og fordelingen
 * av feil på felt og rad. Frontend sjekker ingen grenser. Backend er fasit (AD-7).
 */
import { ApiError, type ValidationError } from "../api/client";
import type { IntInput } from "../api/plan";
import { SERVER_ERROR_TEXT } from "../mrp/proposals";

/** Et heltall sendes som tall. Alt annet sendes som teksten selv, så backend gir meldingen. */
export function intInput(value: string): IntInput {
  const trimmed = value.trim();
  return /^-?\d+$/.test(trimmed) ? Number(trimmed) : value;
}

export type SaveErrors = {
  /** Meldingen per felt, for elementer med `loc` `["body", felt]` der feltet finnes i raden. */
  fields: Record<string, string>;
  /** Feillinjen i raden, eller `null`. */
  row: string | null;
};

/**
 * Fordeler feilen fra en lagring eller sletting. 401 gir ingen tekst, fordi `AuthProvider`
 * sender til innlogging. 403, 404 og 422 har norsk tekst fra backend. Alt annet, også
 * nettverksfeil, gir standardteksten.
 */
export function saveErrors(
  error: unknown,
  fields: readonly string[],
): SaveErrors {
  if (!(error instanceof ApiError)) {
    return { fields: {}, row: SERVER_ERROR_TEXT };
  }
  if (error.status === 401) {
    return { fields: {}, row: null };
  }
  const byField: Record<string, string> = {};
  const rest: ValidationError[] = [];
  for (const item of error.errors) {
    const field = fieldOf(item, fields);
    if (field !== null && !(field in byField)) {
      byField[field] = item.msg;
    } else {
      rest.push(item);
    }
  }
  if (error.errors.length > 0) {
    const row = rest.map((item) => item.msg).join(" ");
    return { fields: byField, row: row || null };
  }
  const known = [403, 404, 422].includes(error.status) && error.detail;
  return { fields: {}, row: known ? error.detail : SERVER_ERROR_TEXT };
}

function fieldOf(
  error: ValidationError,
  fields: readonly string[],
): string | null {
  const [where, field] = error.loc;
  return error.loc.length === 2 &&
    where === "body" &&
    typeof field === "string" &&
    fields.includes(field)
    ? field
    : null;
}
