import { Fragment } from "react";
import { Link } from "react-router";
import type { ItemResult } from "../api/mrp";
import { itemPath } from "./ItemList";
import {
  itemSummary,
  listSeparator,
  pastDueNote,
  tableRows,
  weekCount,
} from "./mrpTable";

/**
 * MRP-tabellen for én vare (FR-15, UX-DR10): overskrift, seks rader per uke med «Før u1»
 * først, og merknaden om behov i uke 1 fra forfalte forslag hos foreldrene (R11).
 */
export function MrpItemTable({ id, item }: { id: string; item: ItemResult }) {
  const rows = tableRows(item);
  const count = weekCount(item);
  const note = pastDueNote(item);
  const headingId = `mrp-item-${id}`;

  return (
    <section className="mrp-item" aria-labelledby={headingId}>
      <div className="mrp-item__header">
        <h2 id={headingId} className="section-title mrp-item__title">
          {id} {item.name}
        </h2>
        <p className="mrp-item__summary">{itemSummary(item)}</p>
      </div>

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
                <td className="numeric mrp-table__before">{row.before}</td>
                {Array.from({ length: count }, (_, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: kolonnene er ukene, og indeksen er uka.
                  <td key={index} className="numeric">
                    {row.cells[index] ?? ""}
                  </td>
                ))}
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
