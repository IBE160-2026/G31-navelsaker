import { useState } from "react";
import { Link } from "react-router";
import type { MrpResult, RunChanges } from "../api/mrp";
import {
  type MessageChange,
  messageCards,
  messagesHeading,
  resolvedMessages,
} from "./messages";
import { itemPath } from "./mrpTable";
import "./MessagesSection.css";

const LIST_ID = "messages-list";
const RESOLVED_ID = "messages-resolved";

/** Merkelappen for endringen fra forrige kjøring (UX-DR19). Nøytral uten farge. */
export function ChangeTag({ change }: { change: MessageChange }) {
  const tone = change.tone ? `tag--${change.tone}` : "tag--change";
  return <span className={`tag ${tone}`}>{change.text}</span>;
}

/**
 * Meldingene fra siste kjøring, over forslagstabellen på `/forslag` (FR-13, FR-14, FR-17,
 * UX-DR7, UX-DR19). Endringen fra forrige kjøring står som en egen merkelapp etter
 * typemerkelappen, og løste meldinger står i grønt under meldingene. Overskriften teller
 * endringene, så de synes også når seksjonen er skjult (vedtak 2). Seksjonen er åpen når
 * siden åpnes. Valget om å skjule huskes ikke mellom sidebesøk, men står gjennom en ny
 * kjøring.
 */
export function MessagesSection({
  result,
  changes,
}: {
  result: MrpResult;
  changes?: RunChanges | null;
}) {
  const [open, setOpen] = useState(true);
  const cards = messageCards(result, changes);
  const resolved = resolvedMessages(result, changes);
  const hasCards = cards.length > 0;

  return (
    <section aria-labelledby="messages-heading" className="messages">
      <div className="messages__header">
        <h2 id="messages-heading" className="section-title">
          {messagesHeading(cards, resolved.length)}
        </h2>
        {hasCards && (
          <button
            type="button"
            className="button-text"
            aria-expanded={open}
            aria-controls={
              resolved.length > 0 ? `${LIST_ID} ${RESOLVED_ID}` : LIST_ID
            }
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Skjul" : "Vis"}{" "}
            <span className="visually-hidden">meldinger</span>
          </button>
        )}
      </div>
      {hasCards ? (
        <ul id={LIST_ID} className="messages__cards" hidden={!open}>
          {cards.map((card) => (
            <li key={card.key} className={`card card--${card.tone}`}>
              <span className="messages__tags">
                <span className={`tag tag--${card.tone}`}>{card.tag}</span>
                {card.change && <ChangeTag change={card.change} />}
              </span>
              <p>
                <Link to={itemPath(card.itemId)}>
                  <strong>{card.itemLabel}</strong>
                </Link>{" "}
                {card.rest}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty-state">
          <p>Ingen meldinger fra siste kjøring.</p>
        </div>
      )}
      {resolved.length > 0 && (
        <ul
          id={RESOLVED_ID}
          className="messages__resolved"
          hidden={hasCards && !open}
        >
          {resolved.map((message) => (
            <li key={message.key} className="card card--success">
              {message.text}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
