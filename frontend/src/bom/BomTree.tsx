import {
  type KeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Bom } from "../api/bom";
import {
  buildTree,
  keyAction,
  nodeMeta,
  type TreeNode,
  visibleNodes,
} from "./tree";

/**
 * BOM-treet (FR-4, UX-DR12, story 4.4): hele treet utfoldet ved start, med tre-semantikk etter
 * ARIA-mønsteret for tre. Treet er ett Tab-stopp (valgt node, ellers første rotnode). Valget
 * følger fokus: piltastene, Home, End, klikk og Enter gjør noden valgt og markert (vedtak 4).
 * Klikk og Enter åpner i tillegg redigeringspanelet med `onOpen`, mens piltastene bare flytter
 * valget (story 4.5, vedtak 7). `focusRequest` gir fokus tilbake til noden når panelet lukkes.
 */
export function BomTree({
  bom,
  onOpen,
  focusRequest,
}: {
  bom: Bom;
  onOpen: (key: string) => void;
  /** Et nytt objekt for hver forespørsel, så fokus flyttes også til samme node igjen. */
  focusRequest: { key: string } | null;
}) {
  const roots = useMemo(() => buildTree(bom), [bom]);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
  const [selected, setSelected] = useState<string | undefined>(undefined);
  const elements = useRef(new Map<string, HTMLDivElement>());
  const idPrefix = useId();

  const visible = visibleNodes(roots, collapsed);
  const tabStop =
    selected !== undefined &&
    visible.some((entry) => entry.node.key === selected)
      ? selected
      : visible[0]?.node.key;

  /** Noden et element hører til, så tasten gjelder noden med fokus. */
  function keyOf(target: EventTarget): string | undefined {
    for (const [key, element] of elements.current) {
      if (element === target) return key;
    }
    return undefined;
  }

  function select(key: string) {
    setSelected(key);
    elements.current.get(key)?.focus();
  }

  // Er noden skjult fordi en forfar er foldet inn, går fokus til nærmeste synlige forfar.
  useEffect(() => {
    if (!focusRequest) return;
    const path = focusRequest.key.split("/");
    for (let length = path.length; length > 0; length--) {
      const key = path.slice(0, length).join("/");
      const element = elements.current.get(key);
      if (element) {
        setSelected(key);
        element.focus();
        return;
      }
    }
  }, [focusRequest]);

  function setFolded(key: string, folded: boolean) {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (folded) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Med Alt, Ctrl, Meta eller Shift er det snarveier i nettleser og skjermleser.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const current = keyOf(event.target);
    if (current === undefined) return;
    if (event.key === "Enter") {
      event.preventDefault();
      select(current);
      onOpen(current);
      return;
    }
    const action = keyAction(event.key, current, visible, collapsed);
    if (action === null) return;
    event.preventDefault();
    if (action.type === "move") select(action.key);
    else {
      setFolded(action.key, action.type === "collapse");
      select(action.key);
    }
  }

  function renderNode(node: TreeNode, depth: number) {
    const hasChildren = node.children.length > 0;
    const expanded = hasChildren && !collapsed.has(node.key);
    const isSelected = node.key === selected;
    const labelId = `${idPrefix}-${node.key}`;
    return (
      // biome-ignore lint/a11y/useKeyWithClickEvents: tastaturet håndteres av treet (`handleKeyDown`), etter ARIA-mønsteret for tre.
      <div
        key={node.key}
        ref={(element) => {
          if (element) elements.current.set(node.key, element);
          else elements.current.delete(node.key);
        }}
        role="treeitem"
        aria-labelledby={labelId}
        aria-expanded={hasChildren ? expanded : undefined}
        aria-selected={isSelected}
        tabIndex={node.key === tabStop ? 0 : -1}
        className="bom-tree__item"
        onClick={(event) => {
          // Noden lengst inne får klikket. Foldepila folder i tillegg til å velge.
          event.stopPropagation();
          const onToggle = (event.target as Element).closest(
            ".bom-node__toggle",
          );
          if (onToggle && hasChildren) {
            setFolded(node.key, expanded);
            select(node.key);
            return;
          }
          select(node.key);
          onOpen(node.key);
        }}
      >
        <div
          id={labelId}
          className={`bom-node${isSelected ? " bom-node--selected" : ""}`}
          style={{ paddingLeft: `calc(var(--space-3) + ${depth} * 24px)` }}
        >
          <span className="bom-node__toggle" aria-hidden="true">
            {hasChildren ? (expanded ? "▾" : "▸") : ""}
          </span>
          <strong className="bom-node__id">{node.item.id}</strong>{" "}
          <span className="bom-node__name">{node.item.name}</span>
          {node.qtyPer !== undefined && (
            <span className="bom-node__qty"> × {node.qtyPer}</span>
          )}
          <span className="bom-node__meta"> {nodeMeta(node.item)}</span>
        </div>
        {expanded && (
          // biome-ignore lint/a11y/useSemanticElements: `group` er barna til en node i ARIA-mønsteret for tre, ikke et skjema.
          <div role="group" className="bom-tree__group">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      role="tree"
      aria-label="Produktstruktur"
      className="bom-tree"
      onKeyDown={handleKeyDown}
    >
      {roots.map((root) => renderNode(root, 0))}
    </div>
  );
}
