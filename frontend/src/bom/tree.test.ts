import { describe, expect, it } from "vitest";
import { scenarioABom } from "./bom.testdata";
import {
  bomSummary,
  buildTree,
  findNode,
  keyAction,
  nodeMeta,
  usesOf,
  visibleNodes,
} from "./tree";

const roots = buildTree(scenarioABom());
const keysOf = (collapsed: Set<string> = new Set()) =>
  visibleNodes(roots, collapsed).map((entry) => entry.node.key);

describe("FR-4: treet bygd av linjene", () => {
  it("roten er RBE-000, og alle 12 linjene er noder i rekkefølgen fra backend", () => {
    expect(roots.map((root) => root.key)).toEqual(["RBE-000"]);
    expect(keysOf()).toEqual([
      "RBE-000",
      "RBE-000/DEK-300",
      "RBE-000/DEK-300/PLT-900",
      "RBE-000/DEK-300/STY-310",
      "RBE-000/DEK-300/STY-310/PLT-900",
      "RBE-000/DEK-300/STY-310/VIN-920",
      "RBE-000/MAS-200",
      "RBE-000/MAS-200/GIR-220",
      "RBE-000/MAS-200/MOT-210",
      "RBE-000/SKR-100",
      "RBE-000/SKR-100/SEK-110",
      "RBE-000/SKR-100/SEK-110/PLT-900",
      "RBE-000/SKR-100/SEK-110/PRF-910",
    ]);
  });

  it("PLT-900 står under tre foreldre med mengden fra hver linje og samme LLC", () => {
    const plates = visibleNodes(roots, new Set())
      .filter((entry) => entry.node.item.id === "PLT-900")
      .map((entry) => [
        entry.parentKey,
        entry.node.qtyPer,
        entry.node.item.low_level_code,
      ]);
    expect(plates).toEqual([
      ["RBE-000/DEK-300", 8, 3],
      ["RBE-000/DEK-300/STY-310", 4, 3],
      ["RBE-000/SKR-100/SEK-110", 6, 3],
    ]);
  });

  it("rotnoden har ingen mengde per", () => {
    expect(roots[0].qtyPer).toBeUndefined();
  });

  it("en sykel i svaret gir ikke et uendelig tre", () => {
    const bom = scenarioABom();
    bom.lines.push({ parent: "PLT-900", child: "SEK-110", qty_per: 1 });
    expect(() => buildTree(bom)).not.toThrow();
  });

  it("barna til en innfoldet node synes ikke", () => {
    expect(keysOf(new Set(["RBE-000/DEK-300", "RBE-000/SKR-100"]))).toEqual([
      "RBE-000",
      "RBE-000/DEK-300",
      "RBE-000/MAS-200",
      "RBE-000/MAS-200/GIR-220",
      "RBE-000/MAS-200/MOT-210",
      "RBE-000/SKR-100",
    ]);
  });

  it("teksten i noden og undertittelen", () => {
    const [plate] = scenarioABom().items.filter(
      (item) => item.id === "PLT-900",
    );
    expect(nodeMeta(plate)).toBe("Innkjøp · LT 3 · LLC 3");
    expect(bomSummary(scenarioABom())).toBe("11 varer · 12 BOM-linjer");
    expect(bomSummary({ items: [plate], lines: [] })).toBe(
      "1 vare · 0 BOM-linjer",
    );
  });
});

describe("UX-DR12: tastene i treet", () => {
  const all = visibleNodes(roots, new Set());
  const act = (key: string, current: string, collapsed = new Set<string>()) =>
    keyAction(key, current, visibleNodes(roots, collapsed), collapsed);

  it("↓ og ↑ flytter til neste og forrige synlige node og stopper i endene", () => {
    expect(act("ArrowDown", "RBE-000")).toEqual({
      type: "move",
      key: "RBE-000/DEK-300",
    });
    expect(act("ArrowUp", "RBE-000/DEK-300")).toEqual({
      type: "move",
      key: "RBE-000",
    });
    expect(act("ArrowUp", "RBE-000")).toBeNull();
    expect(act("ArrowDown", all[all.length - 1].node.key)).toBeNull();
  });

  it("Home og End går til første og siste synlige node", () => {
    expect(act("Home", "RBE-000/MAS-200")).toEqual({
      type: "move",
      key: "RBE-000",
    });
    expect(act("End", "RBE-000")).toEqual({
      type: "move",
      key: "RBE-000/SKR-100/SEK-110/PRF-910",
    });
    expect(act("End", "RBE-000", new Set(["RBE-000/SKR-100"]))).toEqual({
      type: "move",
      key: "RBE-000/SKR-100",
    });
  });

  it("← folder inn en utfoldet node, og går ellers til forelderen", () => {
    expect(act("ArrowLeft", "RBE-000/MAS-200")).toEqual({
      type: "collapse",
      key: "RBE-000/MAS-200",
    });
    const folded = new Set(["RBE-000/MAS-200"]);
    expect(act("ArrowLeft", "RBE-000/MAS-200", folded)).toEqual({
      type: "move",
      key: "RBE-000",
    });
    expect(act("ArrowLeft", "RBE-000/MAS-200/GIR-220")).toEqual({
      type: "move",
      key: "RBE-000/MAS-200",
    });
    expect(act("ArrowLeft", "RBE-000", new Set(["RBE-000"]))).toBeNull();
  });

  it("→ folder ut en innfoldet node, går til første barn, og gjør ingenting på et blad", () => {
    const folded = new Set(["RBE-000/MAS-200"]);
    expect(act("ArrowRight", "RBE-000/MAS-200", folded)).toEqual({
      type: "expand",
      key: "RBE-000/MAS-200",
    });
    expect(act("ArrowRight", "RBE-000/MAS-200")).toEqual({
      type: "move",
      key: "RBE-000/MAS-200/GIR-220",
    });
    expect(act("ArrowRight", "RBE-000/MAS-200/GIR-220")).toBeNull();
  });

  it("andre taster og en ukjent node gir ingenting", () => {
    expect(act("a", "RBE-000")).toBeNull();
    expect(act("ArrowDown", "FINNES-IKKE")).toBeNull();
  });
});

describe("FR-18: noden til redigeringspanelet", () => {
  it("findNode gir noden og forelderen, også når forelderen er foldet inn", () => {
    const found = findNode(roots, "RBE-000/SKR-100/SEK-110/PLT-900");
    expect(found?.node.qtyPer).toBe(6);
    expect(found?.parent?.item.id).toBe("SEK-110");
    expect(findNode(roots, "RBE-000")?.parent).toBeUndefined();
    expect(findNode(roots, "RBE-000/XYZ")).toBeUndefined();
  });

  it("usesOf teller linjene varen er barn i", () => {
    const bom = scenarioABom();
    expect(usesOf(bom, "PLT-900")).toBe(3);
    expect(usesOf(bom, "GIR-220")).toBe(1);
    expect(usesOf(bom, "RBE-000")).toBe(0);
  });
});
