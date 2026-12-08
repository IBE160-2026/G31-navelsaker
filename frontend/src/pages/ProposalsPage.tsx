import { Link } from "react-router";
import { MessagesSection } from "../mrp/MessagesSection";
import { itemPath } from "../mrp/mrpTable";
import {
  isPastDue,
  type ProposalRow,
  proposalRows,
  sourceLabel,
  weekLabel,
} from "../mrp/proposals";
import { RunContent, RunPanel } from "../mrp/RunPanel";
import { useLatestRun } from "../mrp/useLatestRun";
import { usePendingChanges } from "../mrp/usePendingChanges";
import { usePageRun } from "../mrp/useRunFeedback";
import "./ProposalsPage.css";

const TITLE = "Bestillingsforslag og meldinger";

/**
 * Bestillingsforslag og meldinger, `/forslag` (FR-16, UX-DR6, UX-DR8, UX-DR20).
 * Meldingene (FR-13, FR-14) står over forslagene. Endringskolonnen fylles i epic 5.
 */
export function ProposalsPage() {
  const latest = useLatestRun();
  const pending = usePendingChanges();
  const feedback = usePageRun(latest, pending);
  return (
    <div className="page proposals">
      <RunPanel
        title={TITLE}
        latest={latest}
        pending={pending}
        feedback={feedback}
        notice="status"
      />
      <RunContent latest={latest}>
        {(run) => (
          <>
            <MessagesSection result={run.result} />
            <ProposalsSection rows={proposalRows(run.result)} />
          </>
        )}
      </RunContent>
    </div>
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
              <Link to={itemPath(row.itemId)}>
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
