import { useState } from "react";
import { Link } from "react-router";
import type { MrpResult } from "../api/mrp";
import { messageCards } from "./messages";
import { itemPath } from "./mrpTable";
import "./MessagesSection.css";

const LIST_ID = "messages-list";

/**
 * Meldingene fra siste kjøring, over forslagstabellen på `/forslag` (FR-13, FR-14, UX-DR7,
 * UX-DR19). Seksjonen er åpen når siden åpnes. Valget om å skjule huskes ikke mellom
 * sidebesøk, men står gjennom en ny kjøring.
 */
export function MessagesSection({ result }: { result: MrpResult }) {
  const [open, setOpen] = useState(true);
  const cards = messageCards(result);

  return (
    <section aria-labelledby="messages-heading" className="messages">
      <div className="messages__header">
        <h2 id="messages-heading" className="section-title">
          Meldinger ({cards.length})
        </h2>
        {cards.length > 0 && (
          <button
            type="button"
            className="button-text"
            aria-expanded={open}
            aria-controls={LIST_ID}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Skjul" : "Vis"}{" "}
            <span className="visually-hidden">meldinger</span>
          </button>
        )}
      </div>
      {cards.length === 0 ? (
        <div className="empty-state">
          <p>Ingen meldinger fra siste kjøring.</p>
        </div>
      ) : (
        <ul id={LIST_ID} className="messages__cards" hidden={!open}>
          {cards.map((card) => (
            <li key={card.key} className={`card card--${card.tone}`}>
              <span className={`tag tag--${card.tone}`}>{card.tag}</span>
              <p>
                <Link to={itemPath(card.itemId)}>
                  <strong>{card.itemLabel}</strong>
                </Link>{" "}
                {card.rest}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
