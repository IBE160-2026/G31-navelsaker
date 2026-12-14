// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Bom } from "../api/bom";
import { scenarioABom } from "../bom/bom.testdata";
import { NO_CHANGES } from "../bom/EditPanel";
import { pendingStub, servePending } from "../mrp/pending.testutil";
import { SERVER_ERROR_TEXT } from "../mrp/proposals";
import { renderWithRun } from "../mrp/run.testutil";
import { scenarioARun } from "../mrp/scenarios.testdata";
import { BomPage } from "./BomPage";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

let pending = pendingStub();

/**
 * Antallet ikke-kjørte endringer fra `pending`, og `null` fra `latest`, som siden henter når den
 * monteres (tiltak 16). Ingen av dem er med i kallogger og `fetch`-mocker.
 */
function serveStatus(input: RequestInfo | URL): Response | null {
  if (String(input) === "/api/mrp-runs/latest") return json(200, null);
  return servePending(input, pending);
}

/** `fetch` som svarer med `respond`. Antallet ikke-kjørte endringer kommer fra `pending`, og
 * hentingene av det er ikke med i `fetchMock`. */
function stubFetch(respond: () => Response) {
  pending = pendingStub();
  const fetchMock = vi.fn(async (_input: RequestInfo | URL) => respond());
  vi.stubGlobal(
    "fetch",
    async (input: RequestInfo | URL) => serveStatus(input) ?? fetchMock(input),
  );
  return fetchMock;
}

async function renderPage() {
  renderWithRun(
    <Routes>
      <Route path="/bom" element={<BomPage />} />
    </Routes>,
    ["/bom"],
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

/** Redigeringspanelet, eller `null` når det er lukket. */
function panel(): HTMLElement | null {
  return document.querySelector(".bom-panel");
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
    renderWithRun(
      <Routes>
        <Route path="/bom" element={<BomPage />} />
      </Routes>,
      ["/bom"],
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

  it("klikk velger noden og åpner panelet, og klikk på foldepila folder inn uten å åpne", async () => {
    stubFetch(() => json(200, scenarioABom()));
    await renderPage();
    fireEvent.click(screen.getAllByText("Stålplate 8 mm, 2000x6000")[2]);
    const plate = node("PLT-900", 2);
    expect(plate.getAttribute("aria-selected")).toBe("true");
    expect(node("SEK-110").getAttribute("aria-selected")).toBe("false");
    expect(document.activeElement).toBe(
      screen.getByRole("textbox", { name: "Mengde per SEK-110" }),
    );
    fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });

    const toggle = node("SKR-100").querySelector(
      ".bom-node__toggle",
    ) as HTMLElement;
    fireEvent.click(toggle);
    const skr = node("SKR-100");
    expect(skr.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(skr);
    expect(skr.getAttribute("aria-selected")).toBe("true");
    expect(skr.tabIndex).toBe(0);
    expect(panel()).toBeNull();
  });

  it("Enter velger noden og åpner panelet, piltastene åpner ingenting (vedtak 7)", async () => {
    stubFetch(() => json(200, scenarioABom()));
    await renderPage();
    node("RBE-000").focus();
    press("ArrowDown");
    expect(panel()).toBeNull();
    press("Enter");
    expect(node("DEK-300").getAttribute("aria-selected")).toBe("true");
    expect(panel()?.getAttribute("aria-labelledby")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Vis MRP-tabell" })).toBeTruthy();
  });
});

type Call = { url: string; method: string; body: unknown };

/**
 * Stubbet `fetch` som svarer etter adresse og metode, og husker kallene. `bomAfter` er treet
 * etter en vellykket lagring, og `failGetAfterSave` gir 500 på hentingen etter lagringen.
 */
function stubApi(
  respondToPatch: (call: Call) => Response | Promise<Response>,
  {
    bomAfter,
    failGetAfterSave = false,
  }: { bomAfter?: Bom; failGetAfterSave?: boolean } = {},
) {
  const calls: Call[] = [];
  let saved = false;
  pending = pendingStub();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const served = serveStatus(input);
      if (served) return served;
      const call = {
        url: String(input),
        method: init?.method ?? "GET",
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      };
      calls.push(call);
      if (call.method === "GET") {
        if (saved && failGetAfterSave)
          return json(500, { detail: "Intern feil" });
        return json(200, saved && bomAfter ? bomAfter : scenarioABom());
      }
      const response = await respondToPatch(call);
      if (response.ok) saved = true;
      return response;
    }),
  );
  return calls;
}

const patches = (calls: Call[]) => calls.filter((c) => c.method === "PATCH");
const gets = (calls: Call[]) => calls.filter((c) => c.method === "GET");
const field = (name: string) =>
  within(panel() as HTMLElement).getByLabelText(name) as
    | HTMLInputElement
    | HTMLSelectElement;
/**
 * Svaret backend gir på en lagring, i formen fra `GET /api/bom`: feltene i kroppen, og
 * verdiene fra scenario A for feltene som ikke er sendt (vedtak 1 i tiltak 19).
 */
function ok(call: Call): Response {
  const body = call.body as Record<string, unknown>;
  const parts = call.url.split("/").map(decodeURIComponent);
  const id = parts[parts.length - 1];
  const bom = scenarioABom();
  const item = { ...bom.items.find((row) => row.id === id) };
  for (const key of ["lead_time_weeks", "lot_rule", "lot_quantity"] as const)
    if (key in body) Object.assign(item, { [key]: body[key] });
  if (call.url.startsWith("/api/bom-lines/")) {
    const line = bom.lines.find((l) => l.parent === parts[3] && l.child === id);
    return json(200, {
      line: { ...line, ...("qty_per" in body && { qty_per: body.qty_per }) },
      item,
    });
  }
  return json(200, { ...item, unit: "stk", on_hand: 0, level_zero: false });
}

/** Åpner panelet for den `n`-te noden med varenummeret, med klikk. */
async function openPanel(id: string, n = 0) {
  await renderPage();
  fireEvent.click(
    within(node(id, n)).getAllByText(id, { selector: "strong" })[0],
  );
  return panel() as HTMLElement;
}

describe("UX-DR13: redigeringspanelet", () => {
  it("PLT-900 under SEK-110 viser linjen, varedataene, stedene og lenken, med fokus i mengde per", async () => {
    stubApi(ok);
    const opened = await openPanel("PLT-900", 2);
    expect(
      within(opened).getByRole("heading", {
        name: "PLT-900 Stålplate 8 mm, 2000x6000",
      }),
    ).toBeTruthy();
    expect(opened.textContent).toContain(
      "Valgt under SEK-110 Skrogseksjon (blokk)",
    );
    expect(
      within(opened).getByRole("group", { name: "Denne BOM-linjen" }),
    ).toBeTruthy();
    expect(
      within(opened).getByRole("group", {
        name: "Varedata (gjelder alle 3 steder varen brukes)",
      }),
    ).toBeTruthy();
    expect(document.activeElement).toBe(field("Mengde per SEK-110"));
    expect(field("Mengde per SEK-110").value).toBe("6");
    expect(field("Ledetid (uker)").value).toBe("3");
    expect(field("Partiregel").value).toBe("FOQ");
    expect(field("Kvantum").value).toBe("25");
    expect(
      within(opened)
        .getByRole("link", { name: "Vis MRP-tabell" })
        .getAttribute("href"),
    ).toBe("/mrp/PLT-900");
  });

  it("rotnoden viser bare varedataene, og en vare brukt ett sted får ingen tekst om stedene (vedtak 8)", async () => {
    stubApi(ok);
    const opened = await openPanel("RBE-000");
    expect(opened.textContent).not.toContain("Valgt under");
    expect(
      within(opened).queryByRole("group", { name: "Denne BOM-linjen" }),
    ).toBeNull();
    expect(
      within(opened).getByRole("group", { name: "Varedata" }),
    ).toBeTruthy();
    expect(document.activeElement).toBe(field("Ledetid (uker)"));
    fireEvent.click(within(node("GIR-220")).getByText("GIR-220"));
    expect(
      within(panel() as HTMLElement).getByRole("group", { name: "Varedata" }),
    ).toBeTruthy();
  });

  it("kvantum vises bare ved FOQ, og er der igjen når regelen byttes tilbake før lagring (R7, tiltak 19e)", async () => {
    stubApi(ok);
    await openPanel("PLT-900", 2);
    fireEvent.change(field("Partiregel"), { target: { value: "L4L" } });
    expect(
      within(panel() as HTMLElement).queryByLabelText("Kvantum"),
    ).toBeNull();
    fireEvent.change(field("Partiregel"), { target: { value: "FOQ" } });
    expect(field("Kvantum").value).toBe("25");
  });

  it("etter lagring med L4L er kvantum tomt når regelen byttes til FOQ (tiltak 19e)", async () => {
    stubApi(ok);
    await openPanel("PLT-900", 2);
    fireEvent.change(field("Partiregel"), { target: { value: "L4L" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    await screen.findByText("✓ Lagret.");
    fireEvent.change(field("Partiregel"), { target: { value: "FOQ" } });
    expect(field("Kvantum").value).toBe("");
  });

  it("Lagre sender bare det endrede feltet, viser «✓ Lagret.» og henter treet på nytt (vedtak 6, vedtak 1 i tiltak 19)", async () => {
    const after = scenarioABom();
    after.lines = after.lines.map((line) =>
      line.child === "SEK-110" ? { ...line, qty_per: 5 } : line,
    );
    const calls = stubApi(ok, { bomAfter: after });
    await openPanel("SEK-110");
    fireEvent.change(field("Mengde per SKR-100"), { target: { value: "05" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    expect(await screen.findByText("✓ Lagret.")).toBeTruthy();
    expect(patches(calls)).toEqual([
      {
        url: "/api/bom-lines/SKR-100/SEK-110",
        method: "PATCH",
        body: { qty_per: 5 },
      },
    ]);
    await vi.waitFor(() => expect(label(node("SEK-110"))).toContain("× 5"));
    expect(gets(calls)).toHaveLength(2);
    expect(panel()).not.toBeNull();
    expect(field("Mengde per SKR-100").value).toBe("5");
    // Fokus flyttes i en effekt etter svaret, som kan kjøre etter at DOM-en er oppdatert (I-99).
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Lagre" }),
      ),
    );
  });

  it("et panel åpnet fra et gammelt tre sender ikke de gamle varedataene (R3, vedtak 1 i tiltak 19)", async () => {
    const calls = stubApi(
      (call) => {
        const response = ok(call);
        if (!call.url.endsWith("/STY-310/PLT-900")) return response;
        // Backend har ledetiden fra første lagring.
        return response
          .json()
          .then((body) =>
            json(200, { ...body, item: { ...body.item, lead_time_weeks: 5 } }),
          );
      },
      { failGetAfterSave: true },
    );
    await openPanel("PLT-900", 2);
    fireEvent.change(field("Ledetid (uker)"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    await screen.findByText("✓ Lagret.");
    await screen.findByRole("alert");
    fireEvent.click(within(node("PLT-900", 1)).getByText("PLT-900"));
    expect(field("Ledetid (uker)").value).toBe("3");
    fireEvent.change(field("Mengde per STY-310"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    await screen.findByText("✓ Lagret.");
    expect(patches(calls).map((call) => call.body)).toEqual([
      { lead_time_weeks: 5 },
      { qty_per: 5 },
    ]);
    expect(field("Ledetid (uker)").value).toBe("5");
  });

  it("Lagre uten endringer sender ikke noe kall (vedtak 2 i tiltak 19)", async () => {
    const calls = stubApi(ok);
    await openPanel("GIR-220");
    fireEvent.change(field("Ledetid (uker)"), { target: { value: "9" } });
    fireEvent.change(field("Ledetid (uker)"), { target: { value: "8" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    const note = await screen.findByText(NO_CHANGES);
    // Grå, ikke grønn som «✓ Lagret.» (UX-DR17).
    expect(note.className).toBe("bom-panel__note");
    expect(patches(calls)).toHaveLength(0);
  });

  it("andre lagring sender bare det som er endret etter første (vedtak 1 i tiltak 19)", async () => {
    const calls = stubApi(ok);
    await openPanel("GIR-220");
    fireEvent.change(field("Ledetid (uker)"), { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    await screen.findByText("✓ Lagret.");
    fireEvent.change(field("Mengde per MAS-200"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    await vi.waitFor(() => expect(patches(calls)).toHaveLength(2));
    expect(patches(calls).map((call) => call.body)).toEqual([
      { lead_time_weeks: 9 },
      { qty_per: 2 },
    ]);
  });

  it("endret kvantum sender regel og kvantum, og L4L sender null (vedtak 1 i tiltak 19)", async () => {
    const calls = stubApi(ok);
    await openPanel("PLT-900", 2);
    fireEvent.change(field("Kvantum"), { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    await screen.findByText("✓ Lagret.");
    fireEvent.change(field("Partiregel"), { target: { value: "L4L" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    await vi.waitFor(() => expect(patches(calls)).toHaveLength(2));
    expect(patches(calls).map((call) => call.body)).toEqual([
      { lot_rule: "FOQ", lot_quantity: 30 },
      { lot_rule: "L4L", lot_quantity: null },
    ]);
  });

  it("rotnoden lagres på varen, og tekst og tomt kvantum sendes så backend avgjør (vedtak 6 i tiltak 19)", async () => {
    // Det backend svarer: «to» stopper i lag 1, så lag 2 (kvantumet) sjekkes ikke.
    const calls = stubApi(() =>
      json(422, {
        detail: [
          {
            type: "int_type",
            loc: ["body", "lead_time_weeks"],
            msg: "Må være et heltall.",
          },
        ],
      }),
    );
    await openPanel("RBE-000");
    fireEvent.change(field("Ledetid (uker)"), { target: { value: "to" } });
    fireEvent.change(field("Partiregel"), { target: { value: "FOQ" } });
    fireEvent.keyDown(field("Ledetid (uker)"), { key: "Enter" });
    expect(await screen.findByText("Må være et heltall.")).toBeTruthy();
    expect(patches(calls)).toEqual([
      {
        url: "/api/items/RBE-000",
        method: "PATCH",
        body: { lead_time_weeks: "to", lot_rule: "FOQ", lot_quantity: null },
      },
    ]);
    expect(field("Ledetid (uker)").getAttribute("aria-invalid")).toBe("true");
    expect(field("Kvantum").hasAttribute("aria-invalid")).toBe(false);
    expect(screen.queryByText("✓ Lagret.")).toBeNull();
  });

  it("rotnoden med to feltfeil viser meldingen under hvert felt, med fokus i det første (R12, vedtak 6 i tiltak 19)", async () => {
    stubApi(() =>
      json(422, {
        detail: [
          {
            type: "value_error",
            loc: ["body", "lead_time_weeks"],
            msg: "Ledetid kan ikke være negativ.",
          },
          {
            type: "value_error",
            loc: ["body", "lot_quantity"],
            msg: "Kvantum må fylles ut ved FOQ.",
          },
        ],
      }),
    );
    await openPanel("RBE-000");
    fireEvent.change(field("Ledetid (uker)"), { target: { value: "-1" } });
    fireEvent.change(field("Partiregel"), { target: { value: "FOQ" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    const leadMessage = await screen.findByText(
      "Ledetid kan ikke være negativ.",
    );
    const quantityMessage = screen.getByText("Kvantum må fylles ut ved FOQ.");
    const leadTime = field("Ledetid (uker)");
    const quantity = field("Kvantum");
    expect(leadTime.getAttribute("aria-invalid")).toBe("true");
    expect(leadTime.getAttribute("aria-describedby")).toBe(leadMessage.id);
    expect(quantity.getAttribute("aria-invalid")).toBe("true");
    expect(quantity.getAttribute("aria-describedby")).toBe(quantityMessage.id);
    // Fokus flyttes i en effekt etter svaret, som kan kjøre etter at DOM-en er oppdatert (I-99).
    await waitFor(() => expect(document.activeElement).toBe(leadTime));
    expect(leadTime.value).toBe("-1");
    expect(screen.queryByText("✓ Lagret.")).toBeNull();
  });

  it("422 gir meldingen under feltet med rød kant og fokus, og verdiene beholdes (UX-DR15)", async () => {
    const calls = stubApi(() =>
      json(422, {
        detail: [
          {
            type: "value_error",
            loc: ["body", "lead_time_weeks"],
            msg: "Ledetid kan ikke være negativ.",
          },
        ],
      }),
    );
    await openPanel("GIR-220");
    fireEvent.change(field("Ledetid (uker)"), { target: { value: "-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    const message = await screen.findByText("Ledetid kan ikke være negativ.");
    const leadTime = field("Ledetid (uker)");
    expect(leadTime.getAttribute("aria-invalid")).toBe("true");
    expect(leadTime.getAttribute("aria-describedby")).toBe(message.id);
    // Fokus flyttes i en effekt etter svaret, som kan kjøre etter at DOM-en er oppdatert (I-99).
    await waitFor(() => expect(document.activeElement).toBe(leadTime));
    expect(leadTime.value).toBe("-1");
    expect(field("Mengde per MAS-200").hasAttribute("aria-invalid")).toBe(
      false,
    );
    expect(screen.queryByText("✓ Lagret.")).toBeNull();
    expect(gets(calls)).toHaveLength(1);
  });

  it("serverfeil gir feillinje i panelet, og verdiene beholdes", async () => {
    stubApi(() => json(500, { detail: "Intern feil" }));
    await openPanel("GIR-220");
    fireEvent.change(field("Ledetid (uker)"), { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    const alert = await within(panel() as HTMLElement).findByRole("alert");
    expect(alert.textContent).toBe(SERVER_ERROR_TEXT);
    expect(field("Ledetid (uker)").value).toBe("9");
    // Fokus flyttes i en effekt etter svaret, som kan kjøre etter at DOM-en er oppdatert (I-99).
    await waitFor(() =>
      expect(document.activeElement).toBe(field("Mengde per MAS-200")),
    );
  });

  it("Esc og «Avbryt» lukker uten kall, med fokus tilbake til noden", async () => {
    const calls = stubApi(ok);
    await openPanel("PLT-900", 1);
    fireEvent.change(field("Mengde per STY-310"), { target: { value: "9" } });
    fireEvent.keyDown(field("Mengde per STY-310"), { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(node("PLT-900", 1));
    expect(node("PLT-900", 1).getAttribute("aria-selected")).toBe("true");
    fireEvent.click(within(node("GIR-220")).getByText("GIR-220"));
    fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(node("GIR-220"));
    expect(patches(calls)).toHaveLength(0);
  });

  it("en annen node åpnet med klikk forkaster ulagrede endringer (vedtak 7)", async () => {
    const calls = stubApi(ok);
    await openPanel("PLT-900", 2);
    fireEvent.change(field("Mengde per SEK-110"), { target: { value: "9" } });
    fireEvent.click(within(node("PLT-900", 1)).getByText("PLT-900"));
    expect(field("Mengde per STY-310").value).toBe("4");
    fireEvent.click(within(node("PLT-900", 2)).getByText("PLT-900"));
    expect(field("Mengde per SEK-110").value).toBe("6");
    expect(patches(calls)).toHaveLength(0);
  });
  it("feiler hentingen av treet etter lagring, vises feillinjen over treet, og treet og panelet står", async () => {
    const calls = stubApi(ok, { failGetAfterSave: true });
    await openPanel("GIR-220");
    fireEvent.change(field("Ledetid (uker)"), { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    await screen.findByText("✓ Lagret.");
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(SERVER_ERROR_TEXT);
    expect(screen.getByRole("tree")).toBeTruthy();
    expect(panel()).not.toBeNull();
    fireEvent.click(within(alert).getByRole("button", { name: "Prøv igjen" }));
    await vi.waitFor(() => expect(gets(calls)).toHaveLength(3));
  });

  it("mens panelet lagrer, er «Lagre» og «Avbryt» sperret, og Esc lukker ikke", async () => {
    let answer: (response: Response) => void = () => {};
    const calls = stubApi(
      () =>
        new Promise<Response>((resolve) => {
          answer = resolve;
        }),
    );
    await openPanel("GIR-220");
    fireEvent.change(field("Ledetid (uker)"), { target: { value: "9" } });
    const save = screen.getByRole("button", { name: "Lagre" });
    const cancel = screen.getByRole("button", { name: "Avbryt" });
    fireEvent.click(save);
    await vi.waitFor(() =>
      expect(save.getAttribute("aria-disabled")).toBe("true"),
    );
    expect(cancel.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(save);
    fireEvent.click(cancel);
    fireEvent.keyDown(field("Ledetid (uker)"), { key: "Escape" });
    expect(panel()).not.toBeNull();
    expect(patches(calls)).toHaveLength(1);
    answer(ok(patches(calls)[0]));
    expect(await screen.findByText("✓ Lagret.")).toBeTruthy();
  });

  it("byttes panelet til en annen node under lagringen, hentes treet likevel på nytt", async () => {
    let answer: (response: Response) => void = () => {};
    const calls = stubApi(
      () =>
        new Promise<Response>((resolve) => {
          answer = resolve;
        }),
    );
    await openPanel("GIR-220");
    fireEvent.change(field("Ledetid (uker)"), { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    fireEvent.click(within(node("MOT-210")).getByText("MOT-210"));
    answer(ok(patches(calls)[0]));
    await vi.waitFor(() => expect(gets(calls)).toHaveLength(2));
    expect(field("Mengde per MAS-200").value).toBe("1");
    expect(screen.queryByText("✓ Lagret.")).toBeNull();
  });

  it("er noden skjult når panelet lukkes, går fokus til nærmeste synlige forfar", async () => {
    stubApi(ok);
    await openPanel("PLT-900", 2);
    fireEvent.click(
      node("SKR-100").querySelector(".bom-node__toggle") as HTMLElement,
    );
    expect(node("PLT-900", 2)).toBeUndefined();
    const cancel = screen.getByRole("button", { name: "Avbryt" });
    cancel.focus();
    fireEvent.click(cancel);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(node("SKR-100"));
    expect(node("SKR-100").getAttribute("aria-selected")).toBe("true");
  });

  it("401 på lagring gir ingen feillinje i panelet, fordi AuthProvider sender til innlogging", async () => {
    stubApi(() => json(401, { detail: "Ikke innlogget." }));
    await openPanel("GIR-220");
    fireEvent.change(field("Ledetid (uker)"), { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    await vi.waitFor(() =>
      expect(
        screen
          .getByRole("button", { name: "Lagre" })
          .getAttribute("aria-disabled"),
      ).toBe("false"),
    );
    expect(within(panel() as HTMLElement).queryByRole("alert")).toBeNull();
    expect(screen.queryByText("✓ Lagret.")).toBeNull();
    expect(field("Ledetid (uker)").value).toBe("9");
  });
});

describe("UX-DR16: linjen om ikke-kjørte endringer på /bom (story 4.6)", () => {
  const line = () => document.querySelector<HTMLElement>(".pending-line");
  const runs = (calls: Call[]) =>
    calls.filter((call) => call.url === "/api/mrp-runs");

  it("vises etter en lagring i panelet, og «Kjør MRP» i linjen fjerner den med bekreftelsen", async () => {
    const calls = stubApi((call) => {
      if (call.url === "/api/mrp-runs") {
        pending.count = 0;
        return json(201, scenarioARun(1));
      }
      pending.count++;
      return ok(call);
    });
    await openPanel("SEK-110");
    expect(line()).toBeNull();
    fireEvent.change(field("Mengde per SKR-100"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    await screen.findByText(
      "Du har 1 endring som ikke er tatt med i MRP ennå.",
    );
    // Panelet flytter fokus til «Lagre» i en effekt etter lagringen (vedtak 6). Vent på den,
    // så den ikke tar fokus fra knappen i linjen.
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("button", { name: "Lagre" }),
      ),
    );

    const small = within(line() as HTMLElement).getByRole("button");
    small.focus();
    await act(async () => {
      fireEvent.click(small);
    });
    expect(runs(calls)).toEqual([
      { url: "/api/mrp-runs", method: "POST", body: undefined },
    ]);
    await waitFor(() => expect(line()).toBeNull());
    expect(screen.getByText(/^MRP er kjørt kl\./)).toBeTruthy();
    // R2, vedtak 5 i tiltak 19: fokus til H1, ikke til `body`.
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { level: 1, name: "BOM-tre" }),
    );
  });

  it("står ved feil på kjøringen, med feillinjen", async () => {
    stubApi(() => json(500, { detail: "Intern feil" }));
    pending.count = 2;
    await renderPage();
    await screen.findByText(
      "Du har 2 endringer som ikke er tatt med i MRP ennå.",
    );
    const small = within(line() as HTMLElement).getByRole("button", {
      name: "Kjør MRP",
    });
    small.focus();
    await act(async () => {
      fireEvent.click(small);
    });
    expect(screen.getByText(SERVER_ERROR_TEXT)).toBeTruthy();
    expect(line()).not.toBeNull();
    expect(document.activeElement).toBe(small);
  });

  it("vises ikke når hentingen av antallet feiler (vedtak 5)", async () => {
    stubApi(ok);
    pending.count = 2;
    pending.fail = true;
    await renderPage();
    await waitFor(() => expect(pending.fetches).toBe(1));
    expect(line()).toBeNull();
    expect(document.querySelector(".error-banner")).toBeNull();
  });
});

describe("R4: bare svaret på siste henting av treet brukes (vedtak 4 i tiltak 19)", () => {
  /** Treet med mengde per for SKR-100 → SEK-110. */
  function bomWith(qtyPer: number): Bom {
    const bom = scenarioABom();
    bom.lines = bom.lines.map((line) =>
      line.child === "SEK-110" ? { ...line, qty_per: qtyPer } : line,
    );
    return bom;
  }

  /** `fetch` der andre henting av treet venter til `release` kalles, og svarer `second`. */
  function stubSlowSecondGet(second: () => Response) {
    let gets = 0;
    let release: () => void = () => {};
    const waiting = new Promise<void>((resolve) => {
      release = resolve;
    });
    pending = pendingStub();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const served = serveStatus(input);
        if (served) return served;
        if ((init?.method ?? "GET") !== "GET") {
          const body = JSON.parse(String(init?.body));
          return json(200, {
            line: {
              parent: "SKR-100",
              child: "SEK-110",
              qty_per: body.qty_per,
            },
            item: scenarioABom().items.find((item) => item.id === "SEK-110"),
          });
        }
        gets++;
        if (gets === 1) return json(200, bomWith(4));
        if (gets === 2) {
          await waiting;
          return second();
        }
        return json(200, bomWith(6));
      }),
    );
    return () => release();
  }

  async function saveTwice() {
    await openPanel("SEK-110");
    fireEvent.change(field("Mengde per SKR-100"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    await screen.findByText("✓ Lagret.");
    fireEvent.change(field("Mengde per SKR-100"), { target: { value: "6" } });
    fireEvent.click(screen.getByRole("button", { name: "Lagre" }));
    await vi.waitFor(() => expect(label(node("SEK-110"))).toContain("× 6"));
  }

  it("to lagringer der første henting svarer sist, viser treet fra andre", async () => {
    const release = stubSlowSecondGet(() => json(200, bomWith(4)));
    await saveTwice();
    await act(async () => release());
    expect(label(node("SEK-110"))).toContain("× 6");
  });

  it("feiler en henting som er forkastet, vises ingen feillinje", async () => {
    const release = stubSlowSecondGet(() =>
      json(500, { detail: "Intern feil" }),
    );
    await saveTwice();
    await act(async () => release());
    expect(screen.queryByText(SERVER_ERROR_TEXT)).toBeNull();
  });
});
