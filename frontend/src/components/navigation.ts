/**
 * Skiller første lasting av dokumentet fra sidebytter i appen (UX-DR21).
 *
 * `App` melder fra om første adresse den ser. Så lenge brukeren står på den,
 * flyttes ikke fokus, så «Hopp til innhold» blir første Tab-stopp.
 * Etter første sidebytte flyttes fokus ved hvert sidebytte, også tilbake hit.
 */
let initialKey: string | null = null;
let hasNavigated = false;

export function rememberInitialLocation(key: string): void {
  if (initialKey === null) initialKey = key;
}

/** Sann når denne adressen er et sidebytte i appen, ikke første lasting. */
export function isInAppNavigation(key: string): boolean {
  if (!hasNavigated && key === initialKey) return false;
  hasNavigated = true;
  return true;
}

/**
 * `location.state` for et sidebytte innenfor samme side som ikke skal flytte fokus til H1,
 * som valg i varelista og omdirigeringen fra `/mrp` (UX-DR21, story 3.4).
 */
export const KEEP_FOCUS = { keepFocus: true } as const;

/** Sann når `state` er `KEEP_FOCUS` (eller har samme flagg). */
export function keepsFocus(state: unknown): boolean {
  return (
    typeof state === "object" &&
    state !== null &&
    (state as { keepFocus?: unknown }).keepFocus === true
  );
}
