import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from "react";
import { useLocation, useNavigationType } from "react-router";
import type { MrpRun } from "../api/mrp";
import { type LatestRun, useLatestRun } from "./useLatestRun";
import { type PendingChanges, usePendingChanges } from "./usePendingChanges";
import { type RunFeedback, useRunFeedback } from "./useRunFeedback";

export type RunState = {
  latest: LatestRun;
  pending: PendingChanges;
  feedback: RunFeedback;
};

const RunContext = createContext<RunState | null>(null);

/**
 * Kjørestatusen over rutene (tiltak 16): siste kjøring, antallet ikke-kjørte endringer og
 * kjøringen fra «Kjør MRP» med vakten, «Kjører …», feillinjen og bekreftelsen. Ligger i
 * `AppLayout`, så en kjøring som er startet på én side, fortsetter når brukeren går til en
 * annen, og svaret vises der.
 *
 * Når kjøringen lykkes, vises den nye kjøringen med en gang, og antallet settes til 0 før det
 * hentes på nytt, så statuslinjen ikke blinker (tiltak 21).
 *
 * Bekreftelsen og feillinjen fjernes når stien endres, også til en annen vare på `/mrp`, men
 * ikke ved videresendingen fra `/mrp` til første vare (vedtak 1). En lenke til siden brukeren
 * står på, endrer ikke stien, og `/mrp/` regnes som `/mrp` (tiltak 23, R6).
 */
export function RunProvider({ children }: { children: ReactNode }) {
  const latest = useLatestRun();
  const pending = usePendingChanges();
  const { showRun } = latest;
  const { settle } = pending;
  const onRun = useCallback(
    (run: MrpRun) => {
      showRun(run);
      settle();
    },
    [showRun, settle],
  );
  const feedback = useRunFeedback(onRun);
  const { clear } = feedback;

  const path = withoutTrailingSlash(useLocation().pathname);
  const navigationType = useNavigationType();
  const previous = useRef(path);
  useEffect(() => {
    const from = previous.current;
    if (from === path) return;
    previous.current = path;
    const redirectFromMrp = from === "/mrp" && navigationType === "REPLACE";
    if (!redirectFromMrp) clear();
  }, [path, navigationType, clear]);

  const value = useMemo(
    () => ({ latest, pending, feedback }),
    [latest, pending, feedback],
  );
  return <RunContext.Provider value={value}>{children}</RunContext.Provider>;
}

function withoutTrailingSlash(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

/** Kjørestatusen fra `RunProvider`. Kaster utenfor provideren. */
export function useRun(): RunState {
  const state = useContext(RunContext);
  if (!state) throw new Error("useRun må brukes inne i RunProvider");
  return state;
}

/**
 * Kjørestatusen for en side. Når siden monteres, hentes siste kjøring og antallet ikke-kjørte
 * endringer på nytt (tiltak 16). Et varebytte på `/mrp` monterer ikke siden på nytt og henter
 * ingenting.
 */
export function useRunPage(): RunState {
  const state = useRun();
  const reloadLatest = state.latest.reload;
  const reloadPending = state.pending.reload;
  // Bare ved montering: `reload` endres ikke.
  useEffect(() => {
    reloadLatest();
    reloadPending();
  }, [reloadLatest, reloadPending]);
  return state;
}
