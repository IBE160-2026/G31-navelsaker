import { type ReactNode, useRef } from "react";
import type { MrpRun } from "../api/mrp";
import { PageTitle } from "../components/PageTitle";
import { PendingLine } from "./PendingLine";
import { formatRunTime } from "./proposals";
import { RunMrpButton } from "./RunMrpButton";
import type { LatestRun } from "./useLatestRun";
import type { PendingChanges } from "./usePendingChanges";
import type { RunFeedback } from "./useRunFeedback";
import "./RunPanel.css";

export const STALE_INPUT = "Inndata er endret etter siste kjøring.";

/** Feillinjen (`assertive`, med «Prøv igjen» når `onRetry` er gitt) og bekreftelsen (`polite`). */
export function RunMessages({
  error,
  onRetry,
  confirmation,
}: {
  error: string | null;
  onRetry?: () => void;
  confirmation: string | null;
}) {
  return (
    <>
      <div className="run-panel__live" aria-live="assertive">
        {error && (
          <div className="error-banner error-banner--with-action">
            <p>{error}</p>
            {onRetry && (
              <button
                className="button-secondary"
                type="button"
                onClick={onRetry}
              >
                Prøv igjen
              </button>
            )}
          </div>
        )}
      </div>

      <div className="run-panel__live" aria-live="polite">
        {confirmation && <p className="card">{confirmation}</p>}
      </div>
    </>
  );
}

type RunPanelProps = {
  /** Sidens H1. */
  title: string;
  /** Dokumenttittelen, se `PageTitle`. */
  documentTitle?: string;
  /** Siste kjøring fra `useLatestRun`, som siden selv eier. */
  latest: LatestRun;
  /** Antallet ikke-kjørte endringer fra `usePendingChanges`, som siden selv eier. */
  pending: PendingChanges;
  /** Kjøringen fra `usePageRun`, som siden selv eier (vedtak 3 i tiltak 19). */
  feedback: RunFeedback;
  /**
   * `"line"` på `/plan`: linjen om ikke-kjørte endringer med en liten «Kjør MRP».
   * `"status"` på resultatsidene: statuslinjen «Inndata er endret etter siste kjøring.»
   * (UX-DR16, story 4.6).
   */
  notice: "line" | "status";
};

/**
 * Den felles toppen på sidene med «Kjør MRP» (FR-9, UX-DR6, UX-DR8, UX-DR16): H1 med siste
 * kjøring, knappen, linjen eller statuslinjen om ikke-kjørte endringer, feillinjen med
 * «Prøv igjen» og bekreftelsen «MRP er kjørt kl. HH:MM.».
 */
export function RunPanel({
  title,
  documentTitle,
  latest,
  pending,
  feedback,
  notice,
}: RunPanelProps) {
  const topButton = useRef<HTMLButtonElement>(null);
  const { runError, confirmation } = feedback;
  const button = { running: feedback.running, onRun: feedback.run };

  const { run } = latest;
  const stale = notice === "status" && run && (pending.count ?? 0) > 0;

  return (
    <>
      <div className="page-header">
        <div>
          <PageTitle title={title} documentTitle={documentTitle} />
          {run && (
            <p className="page-header__status">
              Siste kjøring: {formatRunTime(run.created_at, new Date())}
            </p>
          )}
          {stale && <p className="page-header__status">{STALE_INPUT}</p>}
        </div>
        <RunMrpButton {...button} ref={topButton} />
      </div>

      {notice === "line" && (
        <PendingLine
          count={pending.count}
          {...button}
          onFocusLost={() => topButton.current?.focus()}
        />
      )}

      <RunMessages
        error={runError ?? latest.error}
        onRetry={latest.error !== null ? latest.reload : undefined}
        confirmation={confirmation}
      />
    </>
  );
}

/**
 * Innholdet etter `RunPanel`: «Henter …» til `latest` har svart (ingenting hvis den feilet),
 * tom tilstand uten kjøring, og ellers `children` med kjøringen.
 */
export function RunContent({
  latest,
  children,
}: {
  latest: LatestRun;
  children: (run: MrpRun) => ReactNode;
}) {
  const { run } = latest;
  if (run === undefined) {
    return latest.error !== null ? null : <p className="muted">Henter …</p>;
  }
  if (run === null) {
    return (
      <div className="empty-state">
        <p>
          <strong>Ingen MRP-kjøring ennå.</strong> Trykk Kjør MRP for å beregne.
        </p>
      </div>
    );
  }
  return children(run);
}
