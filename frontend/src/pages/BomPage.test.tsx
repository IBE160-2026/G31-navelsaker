// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { scenarioABom } from "../bom/bom.testdata";
import { SERVER_ERROR_TEXT } from "../mrp/proposals";
import { BomPage } from "./BomPage";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function stubFetch(respond: () => Response) {
  const fetchMock = vi.fn(async (_input: RequestInfo | URL) => respond());
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function renderPage() {
  render(
    <MemoryRouter initialEntries={["/bom"]}>
      <Routes>
        <Route path="/bom" element={<BomPage />} />
      </Routes>
    </MemoryRouter>,
  );
  return screen.findByRole("tree", { name: "Produktstruktur" });
}

/** Noden med et gitt varenummer, den `n`-te i leserekkefølge (PLT-900 står tre steder). */
function node(id: string, n = 0): HTMLElement {
  return screen
    .getAllByRole("treeitem")
    .filter((item) => label(item).startsWith(`${id} `))[n];
}

/** Teksten i linja `aria-labelledby` peker på, uten det som er `aria-hidden` (foldepila). */
function label(item: HTMLElement): string {
  const line = document.getElementById(
    item.getAttribute("aria-labelledby") ?? "",
  );
  const copy = line?.cloneNode(true) as HTMLElement | undefined;
  for (const hidden of copy?.querySelectorAll('[aria-hidden="true"]') ?? [])
    hidden.remove();
  return copy?.textContent ?? "";
}

function press(key: string) {
  fireEvent.keyDown(document.activeElement ?? document.body, { key });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("FR-4: siden /bom", () => {
  it("viser hele treet utfoldet med 13 noder og undertittelen", async () => {
    const fetchMock = stubFetch(() => json(200, scenarioABom()));
    await renderPage();
    expect(fetchMock.mock.calls[0][0]).toBe("/api/bom");
    expect(screen.getAllByRole("treeitem")).toHaveLength(13);
    expect(screen.getByText("11 varer · 12 BOM-linjer")).toBeTruthy();
    for (const item of screen.getAllByRole("treeitem")) {
      if (item.querySelector('[role="group"]'))
        expect(item.getAttribute("aria-expanded")).toBe("true");
      else expect(item.hasAttribute("aria-expanded")).toBe(false);
    }
  });

  it("PLT-900 står under SEK-110, STY-310 og DEK-300 med mengde, type, ledetid og LLC", async () => {
    stubFetch(() => json(200, scenarioABom()));
    await renderPage();
    const labels = [0, 1, 2].map((n) => label(node("PLT-900", n)));
    expect(labels).toEqual([
      "PLT-900 Stålplate 8 mm, 2000x6000 × 8 Innkjøp · LT 3 · LLC 3",
      "PLT-900 Stålplate 8 mm, 2000x6000 × 4 Innkjøp · LT 3 · LLC 3",
      "PLT-900 Stålplate 8 mm, 2000x6000 × 6 Innkjøp · LT 3 · LLC 3",
    ]);
    const parents = [0, 1, 2].map(
      (n) =>
        label(
          node("PLT-900", n).parentElement?.closest(
            '[role="treeitem"]',
          ) as HTMLElement,
        ).split(" ")[0],
    );
    expect(parents).toEqual(["DEK-300", "STY-310", "SEK-110"]);
    expect(label(node("RBE-000"))).toBe(
      "RBE-000 Testfartøy RBE Service 15 (komplett fartøy) Produksjon · LT 2 · LLC 0",
    );
  });

  it("navnet til en node er bare dens egen linje, ikke barna", async () => {
    stubFetch(() => json(200, scenarioABom()));
    await renderPage();
    const id = node("RBE-000").getAttribute("aria-labelledby") ?? "";
    expect(
      document.getElementById(id)?.querySelector('[role="treeitem"]'),
    ).toBeNull();
  });

  it("henting som feiler gir feillinje med «Prøv igjen», som henter på nytt", async () => {
    let fail = true;
    const fetchMock = stubFetch(() =>
      fail ? json(500, { detail: "Intern feil" }) : json(200, scenarioABom()),
    );
    render(
      <MemoryRouter initialEntries={["/bom"]}>
        <Routes>
          <Route path="/bom" element={<BomPage />} />
        </Routes>
      </MemoryRouter>,
    );
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(SERVER_ERROR_TEXT);
    fail = false;
    fireEvent.click(within(alert).getByRole("button", { name: "Prøv igjen" }));
    await screen.findByRole("tree");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("UX-DR12: tastatur og valg i treet", () => {
  it("treet er ett Tab-stopp, på rotnoden når ingen er valgt", async () => {
    stubFetch(() => json(200, scenarioABom()));
    await renderPage();
    const stops = screen
      .getAllByRole("treeitem")
      .filter((item) => item.tabIndex === 0);
    expect(stops).toEqual([node("RBE-000")]);
    expect(
      screen
        .getAllByRole("treeitem")
        .some((item) => item.getAttribute("aria-selected") === "true"),
    ).toBe(false);
  });

  it("piltastene flytter fokus og valget, og valgt node er markert", async () => {
    stubFetch(() => json(200, scenarioABom()));
    await renderPage();
    node("RBE-000").focus();
    press("ArrowDown");
    const dek = node("DEK-300");
    expect(document.activeElement).toBe(dek);
    expect(dek.getAttribute("aria-selected")).toBe("true");
    expect(dek.tabIndex).toBe(0);
    expect(node("RBE-000").tabIndex).toBe(-1);
    expect(dek.querySelector(".bom-node--selected")).toBeTruthy();
    press("End");
    expect(document.activeElement).toBe(node("PRF-910"));
    press("Home");
    expect(document.activeElement).toBe(node("RBE-000"));
  });

  it("← folder inn og → folder ut, og ← på et blad går til forelderen", async () => {
    stubFetch(() => json(200, scenarioABom()));
    await renderPage();
    node("MAS-200").focus();
    press("ArrowLeft");
    const mas = node("MAS-200");
    expect(mas.getAttribute("aria-expanded")).toBe("false");
    expect(node("GIR-220")).toBeUndefined();
    expect(screen.getAllByRole("treeitem")).toHaveLength(11);
    press("ArrowRight");
    expect(mas.getAttribute("aria-expanded")).toBe("true");
    press("ArrowRight");
    expect(document.activeElement).toBe(node("GIR-220"));
    press("ArrowLeft");
    expect(document.activeElement).toBe(node("MAS-200"));
  });

  it("taster med Ctrl, Alt, Meta eller Shift gjør ingenting", async () => {
    stubFetch(() => json(200, scenarioABom()));
    await renderPage();
    node("RBE-000").focus();
    fireEvent.keyDown(node("RBE-000"), { key: "ArrowDown", ctrlKey: true });
    expect(document.activeElement).toBe(node("RBE-000"));
  });

  it("klikk velger noden, og klikk på foldepila folder inn med fokus på noden", async () => {
    stubFetch(() => json(200, scenarioABom()));
    await renderPage();
    fireEvent.click(screen.getAllByText("Stålplate 8 mm, 2000x6000")[2]);
    const plate = node("PLT-900", 2);
    expect(document.activeElement).toBe(plate);
    expect(plate.getAttribute("aria-selected")).toBe("true");
    expect(node("SEK-110").getAttribute("aria-selected")).toBe("false");

    const toggle = node("SKR-100").querySelector(
      ".bom-node__toggle",
    ) as HTMLElement;
    fireEvent.click(toggle);
    const skr = node("SKR-100");
    expect(skr.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(skr);
    expect(skr.getAttribute("aria-selected")).toBe("true");
    expect(skr.tabIndex).toBe(0);
  });

  it("Enter velger noden med fokus og åpner ingenting (vedtak 4)", async () => {
    stubFetch(() => json(200, scenarioABom()));
    await renderPage();
    node("RBE-000").focus();
    press("Enter");
    expect(node("RBE-000").getAttribute("aria-selected")).toBe("true");
    expect(screen.queryByRole("link")).toBeNull();
  });
});
