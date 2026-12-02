import { type KeyboardEvent, useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { KEEP_FOCUS } from "../components/navigation";
import { filterGroups, type ItemGroup, itemPath } from "./mrpTable";

type ItemListProps = {
  groups: ItemGroup[];
  /** Valgt vare, eller `undefined` når adressen ikke viser en vare i kjøringen. */
  selected: string | undefined;
};

/**
 * Varelista på MRP-tabellen (FR-15, UX-DR9, UX-DR22): søkefelt og én gruppe per lavnivåkode.
 *
 * Lista har ett Tab-stopp (valgt vare hvis den synes, ellers første synlige). Pil opp/ned
 * flytter fokus og valget til forrige/neste synlige vare, med `replace`. Valg i lista flytter
 * ikke fokus til H1 (`KEEP_FOCUS`).
 */
export function ItemList({ groups, selected }: ItemListProps) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const links = useRef(new Map<string, HTMLAnchorElement>());
  const searchId = useId();

  const visible = filterGroups(groups, query);
  const order = visible.flatMap((group) => group.items.map((item) => item.id));
  const tabStop =
    selected !== undefined && order.includes(selected) ? selected : order[0];

  function handleKeyDown(event: KeyboardEvent<HTMLAnchorElement>, id: string) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    // Med Alt, Ctrl, Meta eller Shift er det snarveier i nettleser og skjermleser.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    event.preventDefault();
    const index = order.indexOf(id);
    const next = order[index + (event.key === "ArrowDown" ? 1 : -1)];
    if (index < 0 || next === undefined) return;
    links.current.get(next)?.focus();
    navigate(itemPath(next), { replace: true, state: KEEP_FOCUS });
  }

  return (
    <aside className="item-list" aria-label="Varer">
      <label className="item-list__label" htmlFor={searchId}>
        Søk etter vare
      </label>
      <input
        id={searchId}
        className="item-list__search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        autoComplete="off"
      />
      {visible.length === 0 ? (
        <p className="item-list__empty muted">Ingen varer passer søket.</p>
      ) : (
        visible.map((group) => (
          <div key={group.level} className="item-list__group">
            <h2 className="item-list__level" id={`${searchId}-${group.level}`}>
              {group.label}
            </h2>
            <ul aria-labelledby={`${searchId}-${group.level}`}>
              {group.items.map((item) => {
                const isSelected = item.id === selected;
                return (
                  <li key={item.id}>
                    <Link
                      ref={(element) => {
                        if (element) links.current.set(item.id, element);
                        else links.current.delete(item.id);
                      }}
                      className="item-list__item"
                      to={itemPath(item.id)}
                      state={KEEP_FOCUS}
                      aria-current={isSelected ? "page" : undefined}
                      tabIndex={item.id === tabStop ? 0 : -1}
                      onKeyDown={(event) => handleKeyDown(event, item.id)}
                    >
                      <strong>{item.id}</strong>{" "}
                      <span className="item-list__name">{item.name}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
    </aside>
  );
}
