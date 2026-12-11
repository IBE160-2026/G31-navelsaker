import { Fragment, useId } from "react";
import { Link } from "react-router";
import type { ChangedCell, ItemResult } from "../api/mrp";
import { mrpTableCsv, mrpTableFileName } from "./csv";
import { DownloadCsvButton } from "./DownloadCsvButton";
import {
  itemPath,
  itemSummary,
  listSeparator,
  pastDueNote,
  tableRows,
  weekCount,
} from "./mrpTable";

/**
 * Innholdet i én celle. En endret celle (FR-17, UX-DR11) har tallet uthevet, verktøytipset
 * «Forrige kjøring: …» på cellen og skjult tekst for skjermleser. Med `showPrevious` står
 * forrige verdi dempet etter tallet, skjult for skjermleser, som da har den skjulte teksten.
 */
function CellContent({
  text,
  previous,
  showPrevious,
}: {
  text: string;
  previous: number | null;
  showPrevious: boolean;
}) {
  if (previous === null) return text;
  return (
    <>
      <span className="changed-cell">{text}</span>
      <span className="visually-hidden">, endret fra {previous}</span>
      {showPrevious && (
        <span className="mrp-table__previous" aria-hidden="true">
          {" "}
          ← {previous}
        </span>
      )}
    </>
  );
}

/** Verktøytipset for en endret celle, `undefined` for en uendret. */
function previousTitle(previous: number | null): string | undefined {
  return previous === null ? undefined : `Forrige kjøring: ${previous}`;
}

/**
 * MRP-tabellen for én vare (FR-15, UX-DR10): overskrift, seks rader per uke med «Før u1»
 * først, og merknaden om behov i uke 1 fra forfalte forslag hos foreldrene (R11). Cellene i
 * `changedCells` markeres (FR-17, UX-DR11), og avkrysningsboksen «Vis verdier fra forrige
 * kjøring» vises bare når varen har endrede celler (vedtak 3 i story 5.3). Tilstanden til
 * boksen eies av siden, så den står ved varebytte (vedtak 2). «Last ned som CSV» står i
 * overskriftslinja (FR-19, vedtak 5 i story 7.1).
 */
export function MrpItemTable({
  id,
  item,
  createdAt,
  changedCells = [],
  showPrevious,
  onShowPreviousChange,
}: {
  id: string;
  item: ItemResult;
  /** Tidspunktet for kjøringen, til filnavnet i «Last ned som CSV» (FR-19, vedtak 4). */
  createdAt: string;
  changedCells?: ChangedCell[];
  showPrevious: boolean;
  onShowPreviousChange: (show: boolean) => void;
}) {
  const rows = tableRows(item, changedCells);
  const count = weekCount(item);
  const note = pastDueNote(item);
  const headingId = useId();
  const hasChanges = changedCells.length > 0;

  return (
    <section className="mrp-item" aria-labelledby={headingId}>
      <div className="mrp-item__header">
        <div>
          <h2 id={headingId} className="section-title mrp-item__title">
            {id} {item.name}
          </h2>
          <p className="mrp-item__summary">{itemSummary(item)}</p>
        </div>
        <DownloadCsvButton
          fileName={mrpTableFileName(id, createdAt)}
          csv={() => mrpTableCsv(item)}
          describedBy={headingId}
        />
      </div>

      {hasChanges && (
        <label className="checkbox mrp-item__previous-toggle">
          <input
            type="checkbox"
            checked={showPrevious}
            onChange={(event) => onShowPreviousChange(event.target.checked)}
          />
          Vis verdier fra forrige kjøring
        </label>
      )}

      {/* biome-ignore lint/a11y/useSemanticElements: rulleområdet er en navngitt region rundt tabellen, ikke en egen seksjon. */}
      <div
        className="mrp-item__scroll"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: rulleområdet må kunne rulles med tastaturet (UX-DR10).
        tabIndex={0}
        role="region"
        aria-label={`MRP-tabell for ${id}`}
      >
        <table className="data-table mrp-table">
          <thead>
            <tr>
              <td />
              <th scope="col" className="mrp-table__before">
                Før u1
              </th>
              {Array.from({ length: count }, (_, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: kolonnene er ukene, og indeksen er uka.
                <th key={index} scope="col" className="numeric">
                  <span className="visually-hidden">Uke </span>
                  {index + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td
                  className="numeric mrp-table__before"
                  title={previousTitle(row.previousBefore)}
                >
                  <CellContent
                    text={row.before}
                    previous={row.previousBefore}
                    showPrevious={showPrevious}
                  />
                </td>
                {Array.from({ length: count }, (_, index) => {
                  const previous = row.previous[index] ?? null;
                  return (
                    <td
                      // biome-ignore lint/suspicious/noArrayIndexKey: kolonnene er ukene, og indeksen er uka.
                      key={index}
                      className="numeric"
                      title={previousTitle(previous)}
                    >
                      <CellContent
                        text={row.cells[index] ?? ""}
                        previous={previous}
                        showPrevious={showPrevious}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {note && (
        <p className="mrp-item__note">
          Bruttobehovet i uke 1 omfatter {note.total} fra forfalte forslag hos{" "}
          {note.parents.map((parent, index) => (
            <Fragment key={parent.parent}>
              {listSeparator(index, note.parents.length)}
              <Link to={itemPath(parent.parent)}>{parent.parent}</Link> (
              {parent.quantity})
            </Fragment>
          ))}
          .
        </p>
      )}
    </section>
  );
}
