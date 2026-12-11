import { useState } from "react";
import { Link } from "react-router";
import { ChangeTag } from "../mrp/ChangeTag";
import { proposalsCsv, proposalsFileName } from "../mrp/csv";
import { DownloadCsvButton } from "../mrp/DownloadCsvButton";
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
import { useRunPage } from "../mrp/RunProvider";
import "./ProposalsPage.css";

const TITLE = "Bestillingsforslag og meldinger";
const TABLE_ID = "proposals-table";

/**
 * Bestillingsforslag og meldinger, `/forslag` (FR-16, FR-17, UX-DR6, UX-DR8, UX-DR20).
 * Meldingene (FR-13, FR-14) står over forslagene. Endringene fra forrige kjøring kommer fra
 * `changes` i kjøringen og vises så lenge kjøringen er siste (vedtak 5).
 */
export function ProposalsPage() {
  const { latest, pending, feedback } = useRunPage();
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
            <MessagesSection result={run.result} changes={run.changes} />
            <ProposalsSection
              rows={proposalRows(run.result, run.changes)}
              createdAt={run.created_at}
            />
          </>
        )}
      </RunContent>
    </div>
  );
}

/**
 * Forslagene i siste kjøring, med de fjernede bak «Vis N forslag som er borte siden forrige
 * kjøring» (vedtak 4). Valget nullstilles ved sidebesøk og står gjennom en ny kjøring.
 * «Last ned som CSV» står ved overskriften når det finnes forslag, og fila har bare forslagene
 * i siste kjøring, ikke de borte (FR-19, vedtak 3 og 5 i story 7.1).
 */
function ProposalsSection({
  rows,
  createdAt,
}: {
  rows: ProposalRow[];
  createdAt: string;
}) {
  const [showRemoved, setShowRemoved] = useState(false);
  const current = rows.filter((row) => row.status !== "removed");
  const removedCount = rows.length - current.length;
  const visible = showRemoved ? rows : current;
  const toggle = removedCount > 0 && (
    <p className="proposals__toggle">
      <button
        type="button"
        className="button-text"
        aria-expanded={showRemoved}
        aria-controls={visible.length > 0 ? TABLE_ID : undefined}
        onClick={() => setShowRemoved((value) => !value)}
      >
        {showRemoved ? "Skjul" : "Vis"}{" "}
        {removedCount === 1
          ? "1 forslag som er borte siden forrige kjøring"
          : `${removedCount} forslag som er borte siden forrige kjøring`}
      </button>
    </p>
  );
  return (
    <section aria-labelledby="proposals-heading">
      <div className="proposals__header">
        <h2 id="proposals-heading" className="section-title">
          Bestillingsforslag ({current.length})
        </h2>
        {current.length > 0 && (
          <DownloadCsvButton
            fileName={proposalsFileName(createdAt)}
            csv={() => proposalsCsv(current)}
            describedBy="proposals-heading"
          />
        )}
      </div>
      {current.length === 0 ? (
        <>
          <div className="empty-state">
            <p>Ingen bestillingsforslag fra siste kjøring.</p>
          </div>
          {toggle}
          {visible.length > 0 && <ProposalsTable rows={visible} />}
        </>
      ) : (
        <>
          {toggle}
          <ProposalsTable rows={visible} />
        </>
      )}
    </section>
  );
}

function ChangeCell({ status }: { status: ProposalRow["status"] }) {
  if (status === "same") return null;
  return (
    <ChangeTag
      change={{ text: status === "new" ? "ny" : "borte", tone: null }}
    />
  );
}

/**
 * Frigivelsesuka. Forfalt gir rød merkelapp (UX-DR19), men ikke på et forslag som er borte:
 * der står «forfalt» som tekst, dempet og gjennomstreket som resten av raden (tiltak 23,
 * vedtak 2).
 */
function ReleaseWeek({ row }: { row: ProposalRow }) {
  const week = weekLabel(row.releaseWeek);
  if (!isPastDue(row.releaseWeek)) return week;
  if (row.status === "removed") return `${week} forfalt`;
  return <span className="tag tag--danger">{week} forfalt</span>;
}

function ProposalsTable({ rows }: { rows: ProposalRow[] }) {
  return (
    <table id={TABLE_ID} className="data-table">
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
          <tr
            key={row.key}
            className={
              row.status === "removed" ? "proposals__removed" : undefined
            }
          >
            <td className="proposals__change">
              <ChangeCell status={row.status} />
            </td>
            <td>
              <Link to={itemPath(row.itemId)}>
                <strong>{row.itemId}</strong> {row.name}
              </Link>
            </td>
            <td>{sourceLabel(row.source)}</td>
            <td className="numeric">{row.quantity}</td>
            <td>
              <ReleaseWeek row={row} />
            </td>
            <td>{weekLabel(row.receiptWeek)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
