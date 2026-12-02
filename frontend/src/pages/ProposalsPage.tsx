import { useState } from "react";
import { Link } from "react-router";
import type { MrpRun } from "../api/mrp";
import { PageTitle } from "../components/PageTitle";
import { MessagesSection } from "../mrp/MessagesSection";
import {
  clockTime,
  formatRunTime,
  isPastDue,
  type ProposalRow,
  proposalRows,
  sourceLabel,
  weekLabel,
} from "../mrp/proposals";
import { RunMrpButton } from "../mrp/RunMrpButton";
import { useLatestRun } from "../mrp/useLatestRun";
import "./ProposalsPage.css";

const TITLE = "Bestillingsforslag og meldinger";

/**
 * Bestillingsforslag og meldinger, `/forslag` (FR-16, UX-DR6, UX-DR8, UX-DR20).
 * Meldingene (FR-13, FR-14) står over forslagene. Endringskolonnen fylles i epic 5.
 */
export function ProposalsPage() {
  const latest = useLatestRun();
  const [runError, setRunError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);

  function handleStart() {
    setRunError(null);
    setConfirmation(null);
  }

  function handleSuccess(run: MrpRun) {
    latest.showRun(run);
    setConfirmation(`MRP er kjørt kl. ${clockTime(run.created_at)}.`);
  }

  function handleError(message: string | null) {
    setConfirmation(null);
    setRunError(message);
  }

  const { run } = latest;
  const showRetry = latest.error !== null;
  const error = runError ?? latest.error;

  return (
    <div className="page proposals">
      <div className="page-header">
        <div>
          <PageTitle title={TITLE} />
          {run && (
            <p className="page-header__status">
              Siste kjøring: {formatRunTime(run.created_at, new Date())}
            </p>
          )}
        </div>
        <RunMrpButton
          onStart={handleStart}
          onSuccess={handleSuccess}
          onError={handleError}
        />
      </div>

      <div className="proposals__live" aria-live="assertive">
        {error && (
          <div className="error-banner error-banner--with-action">
            <p>{error}</p>
            {showRetry && (
              <button
                className="button-secondary"
                type="button"
                onClick={latest.reload}
              >
                Prøv igjen
              </button>
            )}
          </div>
        )}
      </div>

      <div className="proposals__live" aria-live="polite">
        {confirmation && <p className="card">{confirmation}</p>}
      </div>

      <ProposalsContent run={run} failed={latest.error !== null} />
    </div>
  );
}

function ProposalsContent({
  run,
  failed,
}: {
  run: MrpRun | null | undefined;
  failed: boolean;
}) {
  if (run === undefined) {
    return failed ? null : <p className="muted">Henter …</p>;
  }
  if (run == null) {
    return (
      <div className="empty-state">
        <p>
          <strong>Ingen MRP-kjøring ennå.</strong> Trykk Kjør MRP for å beregne.
        </p>
      </div>
    );
  }
  const rows = proposalRows(run.result);
  return (
    <>
      <MessagesSection result={run.result} />
      <ProposalsSection rows={rows} />
    </>
  );
}

function ProposalsSection({ rows }: { rows: ProposalRow[] }) {
  return (
    <section aria-labelledby="proposals-heading">
      <h2 id="proposals-heading" className="section-title">
        Bestillingsforslag ({rows.length})
      </h2>
      {rows.length === 0 ? (
        <div className="empty-state">
          <p>Ingen bestillingsforslag fra siste kjøring.</p>
        </div>
      ) : (
        <ProposalsTable rows={rows} />
      )}
    </section>
  );
}

function ProposalsTable({ rows }: { rows: ProposalRow[] }) {
  return (
    <table className="data-table">
      <thead>
        <tr>
          <th scope="col" className="proposals__change">
            <span className="visually-hidden">Endring</span>
          </th>
          <th scope="col">Vare</th>
          <th scope="col">Type</th>
          <th scope="col" className="numeric">
            Antall
          </th>
          <th scope="col">Frigivelse</th>
          <th scope="col">Mottak</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={`${row.itemId}|${row.receiptWeek}|${row.releaseWeek}`}>
            <td className="proposals__change" />
            <td>
              <Link to={`/mrp/${encodeURIComponent(row.itemId)}`}>
                <strong>{row.itemId}</strong> {row.name}
              </Link>
            </td>
            <td>{sourceLabel(row.source)}</td>
            <td className="numeric">{row.quantity}</td>
            <td>
              {isPastDue(row.releaseWeek) ? (
                <span className="tag tag--danger">
                  {weekLabel(row.releaseWeek)} forfalt
                </span>
              ) : (
                weekLabel(row.releaseWeek)
              )}
            </td>
            <td>{weekLabel(row.receiptWeek)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
