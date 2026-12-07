/**
 * Treet bygd av det flate svaret fra `GET /api/bom` (FR-4, UX-DR12, story 4.4).
 *
 * Hver BOM-linje er én node under forelderen, så en vare med flere foreldre står under hver av
 * dem. Nøkkelen til en node er stien fra roten (`RBE-000/SKR-100/SEK-110/PLT-900`). Rekkefølgen
 * er den backend gir (vedtak 3). Lavnivåkoden kommer fra backend (AD-7).
 */
import type { Bom, BomItem } from "../api/bom";
import { sourceLabel } from "../mrp/proposals";

export type TreeNode = {
  key: string;
  item: BomItem;
  /** Mengde per på linjen fra forelderen, `undefined` for en rotnode. */
  qtyPer: number | undefined;
  children: TreeNode[];
};

/** En synlig node i leserekkefølge, med forelderen som ← går til. */
export type VisibleNode = {
  node: TreeNode;
  parentKey: string | undefined;
};

/**
 * Rotnodene: varene som ikke er barn i noen linje (nivå 0), i rekkefølgen fra backend.
 * En vare som allerede står på stien, tas ikke med igjen, så en sykel ikke gir et uendelig tre
 * (backend avviser sykler, så det skal ikke skje).
 */
export function buildTree(bom: Bom): TreeNode[] {
  const byId = new Map(bom.items.map((item) => [item.id, item]));
  const childIds = new Set(bom.lines.map((line) => line.child));

  function node(
    item: BomItem,
    qtyPer: number | undefined,
    path: string[],
  ): TreeNode {
    const here = [...path, item.id];
    const children = bom.lines.flatMap((line) => {
      const child = byId.get(line.child);
      if (line.parent !== item.id || !child || here.includes(child.id))
        return [];
      return [node(child, line.qty_per, here)];
    });
    return { key: here.join("/"), item, qtyPer, children };
  }

  return bom.items
    .filter((item) => !childIds.has(item.id))
    .map((item) => node(item, undefined, []));
}

/** Nodene som synes, i leserekkefølge. Barna til en node i `collapsed` er skjult. */
export function visibleNodes(
  roots: TreeNode[],
  collapsed: ReadonlySet<string>,
): VisibleNode[] {
  const result: VisibleNode[] = [];
  function walk(nodes: TreeNode[], parentKey?: string) {
    for (const node of nodes) {
      result.push({ node, parentKey });
      if (!collapsed.has(node.key)) walk(node.children, node.key);
    }
  }
  walk(roots);
  return result;
}

/** Hva en tast gjør med treet: flytte til en node, folde inn eller ut, eller ingenting. */
export type TreeAction =
  | { type: "move"; key: string }
  | { type: "collapse"; key: string }
  | { type: "expand"; key: string }
  | null;

/**
 * Tastene i ARIA-mønsteret for tre: ↓ og ↑ til neste og forrige synlige node, Home og End til
 * første og siste, → folder ut eller går til første barn, ← folder inn eller går til forelderen.
 */
export function keyAction(
  key: string,
  current: string,
  visible: VisibleNode[],
  collapsed: ReadonlySet<string>,
): TreeAction {
  const index = visible.findIndex((entry) => entry.node.key === current);
  if (index < 0) return null;
  const { node, parentKey } = visible[index];
  const hasChildren = node.children.length > 0;
  const moveTo = (target: VisibleNode | undefined): TreeAction =>
    target ? { type: "move", key: target.node.key } : null;

  switch (key) {
    case "ArrowDown":
      return moveTo(visible[index + 1]);
    case "ArrowUp":
      return moveTo(visible[index - 1]);
    case "Home":
      return moveTo(visible[0]);
    case "End":
      return moveTo(visible[visible.length - 1]);
    case "ArrowRight":
      if (!hasChildren) return null;
      if (collapsed.has(node.key)) return { type: "expand", key: node.key };
      return { type: "move", key: node.children[0].key };
    case "ArrowLeft":
      if (hasChildren && !collapsed.has(node.key))
        return { type: "collapse", key: node.key };
      return parentKey === undefined ? null : { type: "move", key: parentKey };
    default:
      return null;
  }
}

/** «Produksjon · LT 2 · LLC 0», til høyre i noden. */
export function nodeMeta(item: BomItem): string {
  return `${sourceLabel(item.source)} · LT ${item.lead_time_weeks} · LLC ${item.low_level_code}`;
}

/** Antall varer og BOM-linjer til undertittelen: «11 varer · 12 BOM-linjer». */
export function bomSummary(bom: Bom): string {
  const items = bom.items.length;
  const lines = bom.lines.length;
  return `${items} ${items === 1 ? "vare" : "varer"} · ${lines} ${lines === 1 ? "BOM-linje" : "BOM-linjer"}`;
}

/** En node funnet på nøkkelen, med forelderen, eller `undefined` for en rotnode. */
export type FoundNode = { node: TreeNode; parent: TreeNode | undefined };

/** Noden med nøkkelen `key` i treet, også når en forfar er foldet inn (story 4.5). */
export function findNode(
  roots: TreeNode[],
  key: string,
): FoundNode | undefined {
  function search(
    nodes: TreeNode[],
    parent: TreeNode | undefined,
  ): FoundNode | undefined {
    for (const node of nodes) {
      if (node.key === key) return { node, parent };
      const found = search(node.children, node);
      if (found) return found;
    }
    return undefined;
  }
  return search(roots, undefined);
}

/** Hvor mange BOM-linjer varen er barn i, altså hvor mange steder varedataene gjelder. */
export function usesOf(bom: Bom, itemId: string): number {
  return bom.lines.filter((line) => line.child === itemId).length;
}
