// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useNavigationType,
} from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import expected from "../../../testdata/testfartoy-v1/expected.json";
import type { MrpRun } from "../api/mrp";
import { pendingStub, servePending } from "../mrp/pending.testutil";
import { SERVER_ERROR_TEXT } from "../mrp/proposals";
import {
  scenarioARun,
  scenarioBRun,
  scenarioCRun,
  scenarioDRun,
  scenarioERun,
  withChanges,
} from "../mrp/scenarios.testdata";

// jsdom kan ikke laste ned filer, så testene ser hva som sendes til nedlastingen (FR-19).
vi.mock("../mrp/download", () => ({ downloadCsv: vi.fn() }));

// `navigation.ts` har tilstand på modulnivå (første lasting), så hver test importerer sidene
// på nytt, som i `PageTitle.test.tsx`.
let MrpPage: typeof import("./MrpPage").MrpPage;
let ProposalsPage: typeof import("./ProposalsPage").ProposalsPage;
let rememberInitialLocation: typeof import("../components/navigation").rememberInitialLocation;
let renderWithRun: typeof import("../mrp/run.testutil").renderWithRun;

beforeEach(async () => {
  vi.resetModules();
  ({ MrpPage } = await import("./MrpPage"));
  ({ ProposalsPage } = await import("./ProposalsPage"));
  ({ rememberInitialLocation } = await import("../components/navigation"));
  ({ renderWithRun } = await import("../mrp/run.testutil"));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

type Handler = (method: string) => Response | Promise<Response>;

const RUNS = "/api/mrp-runs";
const LATEST = "/api/mrp-runs/latest";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

let pending = pendingStub();

function stubApi(routes: Record<string, Handler>): string[] {
  const calls: string[] = [];
  pending = pendingStub();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      const served = servePending(path, pending);
      if (served) return served;
      calls.push(`${method} ${path}`);
      const handler = routes[path];
      if (!handler) throw new Error(`uventet kall: ${method} ${path}`);
      return handler(method);
    }),
  );
  return calls;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

/** Adressen og typen siste navigering, så testene ser `replace`. */
function LocationProbe() {
  const { pathname } = useLocation();
  const type = useNavigationType();
  return <output data-testid="location">{`${pathname}|${type}`}</output>;
}

/**
 * Som `App`: melder fra om første adresse, med rutene som angår MRP-tabellen, lenker som
 * menyen og en knapp for nettleserens Tilbake.
 */
function TestApp() {
  rememberInitialLocation(useLocation().key);
  const navigate = useNavigate();
  return (
    <>
      <Link to="/forslag">Til forslag</Link>
      <Link to="/mrp">Til MRP</Link>
      <button type="button" onClick={() => navigate(-1)}>
        Tilbake
      </button>
      <Routes>
        <Route path="/forslag" element={<ProposalsPage />} />
        <Route path="/mrp/:vare?" element={<MrpPage />} />
      </Routes>
      <LocationProbe />
    </>
  );
}

function renderAt(path: string) {
  return renderWithRun(<TestApp />, [path]);
}

function location(): string {
  return screen.getByTestId("location").textContent ?? "";
}

function region(id: string): HTMLElement {
  return screen.getByRole("region", { name: `MRP-tabell for ${id}` });
}

/** Radene i tabellen som [radoverskrift, Før u1, uke 1, …]. */
function tableText(id: string): string[][] {
  return Array.from(region(id).querySelectorAll("tbody tr")).map((row) =>
    Array.from(row.children).map((cell) => cell.textContent ?? ""),
  );
}

function summary(): string {
  return document.querySelector(".mrp-item__summary")?.textContent ?? "";
}

function note(): HTMLElement | null {
  return document.querySelector(".mrp-item__note");
}

function itemLink(id: string): HTMLAnchorElement {
  const list = screen.getByRole("complementary", { name: "Varer" });
  return within(list).getByRole("link", {
    name: new RegExp(`^${id} `),
  }) as HTMLAnchorElement;
}

function visibleIds(): string[] {
  const list = screen.getByRole("complementary", { name: "Varer" });
  return within(list)
    .queryAllByRole("link")
    .map((link) => link.querySelector("strong")?.textContent ?? "");
}

function heading(): HTMLElement {
  return screen.getByRole("heading", { level: 1, name: "MRP-tabell" });
}

const FASIT_ROWS = [
  ["Bruttobehov", "gross_requirements"],
  ["Åpne ordre", "scheduled_receipts"],
  ["Beregnet lager", "projected_on_hand"],
  ["Nettobehov", "net_requirements"],
  ["Planlagt mottak", "planned_order_receipts"],
  ["Planlagt frigivelse", "planned_order_releases"],
] as const;

describe("FR-15: /mrp/:vare, scenario A", () => {
  it("PLT-900: overskrift, alle seks rader lik fasiten, «Før u1» bare i beregnet lager, ingen merknad", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/mrp/PLT-900");
    await screen.findByRole("heading", {
      level: 2,
      name: "PLT-900 Stålplate 8 mm, 2000x6000",
    });
    expect(summary()).toBe("Innkjøp · Ledetid 3 uker · FOQ 25 · Lavnivåkode 3");
    const fasit = expected.scenarios.A.items["PLT-900"];
    const before = ["", "", "20", "", "", ""];
    expect(tableText("PLT-900")).toEqual(
      FASIT_ROWS.map(([label, field], index) => [
        label,
        before[index],
        ...fasit[field].map((value) =>
          value === 0 && field !== "projected_on_hand" ? "" : String(value),
        ),
      ]),
    );
    expect(note()).toBeNull();
    await waitFor(() =>
      expect(document.title).toBe("MRP-tabell: PLT-900 – Red Ball Express"),
    );
    expect(itemLink("PLT-900").getAttribute("aria-current")).toBe("page");
    expect(itemLink("PRF-910").getAttribute("aria-current")).toBeNull();
  });

  it("MOT-210: «1 (u−8)» i planlagt frigivelse, beregnet lager 0 i uke 1–6 og nettobehov tomt", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/mrp/MOT-210");
    await screen.findByRole("region", { name: "MRP-tabell for MOT-210" });
    const rows = tableText("MOT-210");
    expect(rows[5].slice(0, 2)).toEqual([
      "Planlagt frigivelse",
      "1 (u\u22128)",
    ]);
    expect(rows[2].slice(2, 8)).toEqual(["0", "0", "0", "0", "0", "0"]);
    expect(rows[3].slice(2, 8)).toEqual(["", "", "", "", "", ""]);
  });

  it("RBE-000: overskriftslinje med L4L og ingen merknad", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/mrp/RBE-000");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(summary()).toBe("Produksjon · Ledetid 2 uker · L4L · Lavnivåkode 0");
    expect(note()).toBeNull();
  });

  it("eldre kjøring uten type, ledetid, partiregel og forfalte bidrag: «–» og ingen merknad", async () => {
    const run = scenarioDRun(1);
    const item = run.result.items["PLT-900"];
    delete item.source;
    delete item.lead_time_weeks;
    delete item.lot_sizing;
    delete item.past_due_requirements;
    stubApi({ [LATEST]: () => json(200, run) });
    renderAt("/mrp/PLT-900");
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    expect(summary()).toBe("– · Ledetid – · – · Lavnivåkode 3");
    expect(note()).toBeNull();
  });

  it("hver celle har rad- og kolonneoverskrift, og ukene har skjult «Uke»", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/mrp/PLT-900");
    const table = within(
      await screen.findByRole("region", { name: "MRP-tabell for PLT-900" }),
    ).getByRole("table");
    expect(region("PLT-900").getAttribute("tabindex")).toBe("0");
    const columns = Array.from(table.querySelectorAll("thead th"));
    expect(columns.every((th) => th.getAttribute("scope") === "col")).toBe(
      true,
    );
    expect(columns.map((th) => th.textContent)).toEqual([
      "Før u1",
      ...Array.from({ length: 16 }, (_, index) => `Uke ${index + 1}`),
    ]);
    expect(columns[1].querySelector(".visually-hidden")?.textContent).toBe(
      "Uke ",
    );
    for (const row of Array.from(table.querySelectorAll("tbody tr"))) {
      const [header, ...cells] = Array.from(row.children);
      expect(header.tagName).toBe("TH");
      expect(header.getAttribute("scope")).toBe("row");
      expect(cells).toHaveLength(columns.length);
      expect(cells.every((cell) => cell.tagName === "TD")).toBe(true);
    }
  });
});

describe("FR-15, R11: scenario D, forfalte forslag hos forelderen", () => {
  it("PLT-900: bruttobehov 30 i uke 1, «25 (u−2)», merknad med lenker til foreldrene", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioDRun(1)) });
    renderAt("/mrp/PLT-900");
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    const rows = tableText("PLT-900");
    expect(rows[0].slice(0, 3)).toEqual(["Bruttobehov", "", "30"]);
    expect(rows[5][1]).toBe("25 (u\u22122)");
    expect(note()?.textContent).toBe(
      "Bruttobehovet i uke 1 omfatter 30 fra forfalte forslag hos DEK-300 (8), SEK-110 (18) og STY-310 (4).",
    );
    const links = Array.from(note()?.querySelectorAll("a") ?? []);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "/mrp/DEK-300",
      "/mrp/SEK-110",
      "/mrp/STY-310",
    ]);

    fireEvent.click(links[0]);
    await screen.findByRole("region", { name: "MRP-tabell for DEK-300" });
    expect(location()).toBe("/mrp/DEK-300|PUSH");
  });

  it("to foreldre: «… hos {A} og {B}.»", async () => {
    const run = scenarioARun(1);
    run.result.items["PLT-900"].past_due_requirements = [
      { parent: "DEK-300", quantity: 8 },
      { parent: "STY-310", quantity: 4 },
    ];
    stubApi({ [LATEST]: () => json(200, run) });
    renderAt("/mrp/PLT-900");
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    expect(note()?.textContent).toBe(
      "Bruttobehovet i uke 1 omfatter 12 fra forfalte forslag hos DEK-300 (8) og STY-310 (4).",
    );
    expect(
      Array.from(note()?.querySelectorAll("a") ?? []).map((a) => a.textContent),
    ).toEqual(["DEK-300", "STY-310"]);
  });

  it("PRF-910 og MOT-210: én forelder, MOT-210 fra frigivelsesuke 0 hos MAS-200", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioDRun(1)) });
    renderAt("/mrp/PRF-910");
    await screen.findByRole("region", { name: "MRP-tabell for PRF-910" });
    expect(note()?.textContent).toBe(
      "Bruttobehovet i uke 1 omfatter 30 fra forfalte forslag hos SEK-110 (30).",
    );
    fireEvent.click(itemLink("MOT-210"));
    await screen.findByRole("region", { name: "MRP-tabell for MOT-210" });
    expect(note()?.textContent).toBe(
      "Bruttobehovet i uke 1 omfatter 1 fra forfalte forslag hos MAS-200 (1).",
    );
  });
});

describe("FR-15, UX-DR21: /mrp uten vare", () => {
  it("fra en annen side (menyen): til RBE-000 med replace, og fokus til H1", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/forslag");
    await screen.findByRole("heading", { name: /^Bestillingsforslag \(/ });
    fireEvent.click(screen.getByRole("link", { name: "Til MRP" }));
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(location()).toBe("/mrp/RBE-000|REPLACE");
    await waitFor(() =>
      expect(document.title).toBe("MRP-tabell: RBE-000 – Red Ball Express"),
    );
    expect(document.activeElement).toBe(heading());
  });

  it("første lasting: sender til RBE-000 med replace, og fokus flyttes ikke", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/mrp");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(location()).toBe("/mrp/RBE-000|REPLACE");
    expect(document.activeElement).toBe(document.body);
    await waitFor(() =>
      expect(document.title).toBe("MRP-tabell: RBE-000 – Red Ball Express"),
    );
  });

  it("rett etter «Kjør MRP» fra tom tilstand: til RBE-000, og fokus blir på knappen", async () => {
    const created = deferred<Response>();
    stubApi({
      [LATEST]: () => json(200, null),
      [RUNS]: () => created.promise,
    });
    renderAt("/mrp");
    await screen.findByText(/Ingen MRP-kjøring ennå\./);
    await waitFor(() =>
      expect(document.title).toBe("MRP-tabell – Red Ball Express"),
    );
    const button = screen.getByRole("button", { name: "Kjør MRP" });
    button.focus();
    fireEvent.click(button);
    await act(async () => created.resolve(json(201, scenarioARun(1))));
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(location()).toBe("/mrp/RBE-000|REPLACE");
    await waitFor(() =>
      expect(document.title).toBe("MRP-tabell: RBE-000 – Red Ball Express"),
    );
    expect(document.activeElement).toBe(button);
    expect(screen.getByText(/^MRP er kjørt kl\. \d\d:\d\d\.$/)).toBeTruthy();
  });
});

describe("FR-15, UX-DR9, UX-DR22: varelista", () => {
  it("søk: «PLATE», så «prf», så «xyz»", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/mrp/RBE-000");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(visibleIds()).toHaveLength(11);
    const search = screen.getByLabelText("Søk etter vare");

    fireEvent.change(search, { target: { value: "PLATE" } });
    expect(visibleIds()).toEqual(["PLT-900"]);
    expect(
      screen.getAllByRole("heading", { level: 2, name: /^Nivå/ }),
    ).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "Nivå 3" })).toBeTruthy();

    fireEvent.change(search, { target: { value: "prf" } });
    expect(visibleIds()).toEqual(["PRF-910"]);

    fireEvent.change(search, { target: { value: "xyz" } });
    expect(visibleIds()).toEqual([]);
    expect(screen.getByText("Ingen varer passer søket.")).toBeTruthy();
    expect(
      screen.queryByRole("heading", { level: 2, name: /^Nivå/ }),
    ).toBeNull();
  });

  it("ett Tab-stopp: valgt vare, eller første synlige", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/mrp/PLT-900");
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    const list = screen.getByRole("complementary", { name: "Varer" });
    const stops = () =>
      within(list)
        .queryAllByRole("link")
        .filter((link) => link.getAttribute("tabindex") === "0");
    expect(stops()).toEqual([itemLink("PLT-900")]);
  });

  it("søk som skjuler valgt vare: tabellen står, Tab-stoppet er MOT-210, og pil ned gjør ingenting", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/mrp/PLT-900");
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    fireEvent.change(screen.getByLabelText("Søk etter vare"), {
      target: { value: "mot" },
    });
    expect(visibleIds()).toEqual(["MOT-210"]);
    expect(region("PLT-900")).toBeTruthy();
    const mot = itemLink("MOT-210");
    expect(mot.getAttribute("tabindex")).toBe("0");
    mot.focus();
    fireEvent.keyDown(mot, { key: "ArrowDown" });
    expect(location()).toBe("/mrp/PLT-900|POP");
    expect(document.activeElement).toBe(mot);
    expect(region("PLT-900")).toBeTruthy();
  });

  it("piltaster: pil ned fra STY-310 velger PLT-900 over gruppegrensen, uten fokus til H1", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/mrp/STY-310");
    await screen.findByRole("region", { name: "MRP-tabell for STY-310" });
    const sty = itemLink("STY-310");
    sty.focus();
    fireEvent.keyDown(sty, { key: "ArrowDown" });
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    expect(location()).toBe("/mrp/PLT-900|REPLACE");
    await waitFor(() =>
      expect(document.title).toBe("MRP-tabell: PLT-900 – Red Ball Express"),
    );
    const plt = itemLink("PLT-900");
    expect(plt.getAttribute("aria-current")).toBe("page");
    expect(document.activeElement).toBe(plt);
    expect(document.activeElement).not.toBe(heading());

    fireEvent.keyDown(plt, { key: "ArrowUp" });
    await screen.findByRole("region", { name: "MRP-tabell for STY-310" });
    expect(document.activeElement).toBe(itemLink("STY-310"));
  });

  it("piltaster ytterst: pil opp fra første og pil ned fra siste gjør ingenting", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/mrp/RBE-000");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    fireEvent.keyDown(itemLink("RBE-000"), { key: "ArrowUp" });
    expect(location()).toBe("/mrp/RBE-000|POP");
    fireEvent.click(itemLink("VIN-920"));
    await screen.findByRole("region", { name: "MRP-tabell for VIN-920" });
    fireEvent.keyDown(itemLink("VIN-920"), { key: "ArrowDown" });
    expect(location()).toBe("/mrp/VIN-920|PUSH");
  });

  it("klikk i lista velger varen uten å flytte fokus til H1", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/mrp/RBE-000");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    const gir = itemLink("GIR-220");
    gir.focus();
    fireEvent.click(gir);
    await screen.findByRole("region", { name: "MRP-tabell for GIR-220" });
    expect(document.activeElement).not.toBe(heading());
  });
});

describe("UX-DR21: Tilbake til et valg fra lista er et sidebytte", () => {
  it("valg i lista, annen side, Tilbake (POP): fokus til H1", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/mrp/RBE-000");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    fireEvent.click(itemLink("GIR-220"));
    await screen.findByRole("region", { name: "MRP-tabell for GIR-220" });
    fireEvent.click(screen.getByRole("link", { name: "Til forslag" }));
    await screen.findByRole("heading", { name: /^Bestillingsforslag \(/ });
    fireEvent.click(screen.getByRole("button", { name: "Tilbake" }));
    await screen.findByRole("region", { name: "MRP-tabell for GIR-220" });
    expect(location()).toBe("/mrp/GIR-220|POP");
    await waitFor(() => expect(document.activeElement).toBe(heading()));
  });

  it("første lasting, valg i lista, Tilbake (POP) til første adresse: fokus til H1", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt("/mrp/RBE-000");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    fireEvent.click(itemLink("GIR-220"));
    await screen.findByRole("region", { name: "MRP-tabell for GIR-220" });
    expect(document.activeElement).not.toBe(heading());
    fireEvent.click(screen.getByRole("button", { name: "Tilbake" }));
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(location()).toBe("/mrp/RBE-000|POP");
    await waitFor(() => expect(document.activeElement).toBe(heading()));
  });
});

describe("FR-15: ukjent vare og tilstander uten kjøring", () => {
  it.each([
    ["/mrp/XYZ", "Fant ikke varen XYZ."],
    ["/mrp/100%25", "Fant ikke varen 100%."],
  ])("%s: varelista og «%s» i stedet for tabellen", async (path, text) => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderAt(path);
    expect(await screen.findByText(text)).toBeTruthy();
    expect(visibleIds()).toHaveLength(11);
    expect(
      screen.queryByRole("region", { name: /^MRP-tabell for/ }),
    ).toBeNull();
    await waitFor(() =>
      expect(document.title).toBe("MRP-tabell – Red Ball Express"),
    );
    const list = screen.getByRole("complementary", { name: "Varer" });
    expect(within(list).queryByRole("link", { current: "page" })).toBeNull();
  });

  it("henter: «Henter …» uten vareliste, tittel uten vare", async () => {
    const latest = deferred<Response>();
    stubApi({ [LATEST]: () => latest.promise });
    renderAt("/mrp/PLT-900");
    expect(heading()).toBeTruthy();
    expect(screen.getByText("Henter …")).toBeTruthy();
    expect(screen.queryByRole("complementary", { name: "Varer" })).toBeNull();
    await waitFor(() =>
      expect(document.title).toBe("MRP-tabell – Red Ball Express"),
    );
    await act(async () => latest.resolve(json(200, scenarioARun(1))));
    await waitFor(() =>
      expect(document.title).toBe("MRP-tabell: PLT-900 – Red Ball Express"),
    );
  });

  it("ingen kjøring: tom tilstand med «Kjør MRP», uten vareliste", async () => {
    stubApi({ [LATEST]: () => json(200, null) });
    renderAt("/mrp/PLT-900");
    const empty = await screen.findByText(/Ingen MRP-kjøring ennå\./);
    expect(empty.closest("p")?.textContent).toBe(
      "Ingen MRP-kjøring ennå. Trykk Kjør MRP for å beregne.",
    );
    expect(screen.getByRole("button", { name: "Kjør MRP" })).toBeTruthy();
    expect(screen.queryByRole("complementary", { name: "Varer" })).toBeNull();
    await waitFor(() =>
      expect(document.title).toBe("MRP-tabell – Red Ball Express"),
    );
  });

  it("latest feiler: feillinja med «Prøv igjen», uten vareliste", async () => {
    let fail = true;
    stubApi({
      [LATEST]: () => (fail ? json(500, {}) : json(200, scenarioARun(1))),
    });
    renderAt("/mrp/PLT-900");
    expect(await screen.findByText(SERVER_ERROR_TEXT)).toBeTruthy();
    expect(screen.queryByText("Henter …")).toBeNull();
    expect(screen.queryByRole("complementary", { name: "Varer" })).toBeNull();
    await waitFor(() =>
      expect(document.title).toBe("MRP-tabell – Red Ball Express"),
    );
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Prøv igjen" }));
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    expect(screen.queryByText(SERVER_ERROR_TEXT)).toBeNull();
  });

  it("latest gir 200 med index.html: feillinja med «Prøv igjen», ikke «Henter …» (R3)", async () => {
    stubApi({
      [LATEST]: () =>
        new Response("<!doctype html><html></html>", { status: 200 }),
    });
    renderAt("/mrp/PLT-900");
    expect(await screen.findByText(SERVER_ERROR_TEXT)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Prøv igjen" })).toBeTruthy();
    expect(screen.queryByText("Henter …")).toBeNull();
  });
});

const SHOW_PREVIOUS = "Vis verdier fra forrige kjøring";

/** De markerte cellene i tabellen for `id` (FR-17). */
function changedCells(id: string): HTMLTableCellElement[] {
  return Array.from(region(id).querySelectorAll("td")).filter(
    (cell) => cell.querySelector(".changed-cell") !== null,
  );
}

/** Cellen i rad `row` (0 = bruttobehov) og kolonne `column` (0 = «Før u1», n = uke n). */
function cell(id: string, row: number, column: number): HTMLTableCellElement {
  const rows = region(id).querySelectorAll("tbody tr");
  return rows[row].querySelectorAll("td")[column];
}

/** Teksten som synes, uten den skjulte teksten for skjermleser. */
function visibleText(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  for (const hidden of Array.from(copy.querySelectorAll(".visually-hidden"))) {
    hidden.remove();
  }
  return copy.textContent ?? "";
}

function showPreviousBox(): HTMLInputElement | null {
  return screen.queryByRole("checkbox", {
    name: SHOW_PREVIOUS,
  }) as HTMLInputElement | null;
}

async function openTable(run: MrpRun, id: string) {
  stubApi({ [LATEST]: () => json(200, run) });
  renderAt(`/mrp/${id}`);
  await screen.findByRole("region", { name: `MRP-tabell for ${id}` });
}

async function selectItem(id: string) {
  fireEvent.click(itemLink(id));
  await screen.findByRole("region", { name: `MRP-tabell for ${id}` });
}

describe("FR-17, UX-DR11: endrede celler på /mrp/:vare", () => {
  it("B etter A, PLT-900: 16 markerte celler, bruttobehov uke 7 «24» med verktøytips og skjult tekst", async () => {
    await openTable(withChanges(scenarioBRun(2), "A-B"), "PLT-900");
    const marked = changedCells("PLT-900");
    expect(marked).toHaveLength(16);
    const week7 = cell("PLT-900", 0, 7);
    expect(marked).toContain(week7);
    expect(visibleText(week7)).toBe("24");
    expect(week7.getAttribute("title")).toBe("Forrige kjøring: 0");
    expect(
      within(region("PLT-900")).getAllByRole("cell", {
        name: "24, endret fra 0",
      }),
    ).toEqual([week7]);
    const unmarked = Array.from(
      region("PLT-900").querySelectorAll("td"),
    ).filter((td) => !marked.includes(td));
    expect(unmarked.every((td) => td.getAttribute("title") === null)).toBe(
      true,
    );
    expect(
      unmarked.every((td) => td.querySelector(".visually-hidden") === null),
    ).toBe(true);
    const fasit = expected.scenarios.B.items["PLT-900"].gross_requirements;
    expect(visibleText(cell("PLT-900", 0, 5))).toBe(String(fasit[4]));
    expect(showPreviousBox()?.checked).toBe(false);
  });

  it("C etter A, GIR-220: 11 celler, også «Før u1»; andre varer har ingen markerte celler", async () => {
    await openTable(withChanges(scenarioCRun(2), "A-C"), "GIR-220");
    expect(changedCells("GIR-220")).toHaveLength(11);
    const onHandBefore = cell("GIR-220", 2, 0);
    expect(visibleText(onHandBefore)).toBe("0");
    expect(onHandBefore.getAttribute("title")).toBe("Forrige kjøring: 1");
    const releasesBefore = cell("GIR-220", 5, 0);
    expect(visibleText(releasesBefore)).toBe("1 (u0)");
    expect(releasesBefore.getAttribute("title")).toBe("Forrige kjøring: 0");
    for (const week of [1, 2, 3, 4, 5, 6, 7]) {
      expect(changedCells("GIR-220")).toContain(cell("GIR-220", 2, week));
    }
    expect(changedCells("GIR-220")).toContain(cell("GIR-220", 3, 8));
    expect(changedCells("GIR-220")).toContain(cell("GIR-220", 4, 8));
    const box = showPreviousBox();
    if (!box) throw new Error("avkrysningsboksen mangler");
    fireEvent.click(box);
    expect(visibleText(onHandBefore)).toBe("0 ← 1");
    expect(visibleText(releasesBefore)).toBe("1 (u0) ← 0");
    fireEvent.click(box);
    for (const id of ["PLT-900", "MOT-210", "RBE-000"]) {
      await selectItem(id);
      expect(changedCells(id)).toEqual([]);
      expect(showPreviousBox()).toBeNull();
    }
  });

  it("A etter C, GIR-220: «Før u1» i planlagt frigivelse viser «0» markert, forrige 1", async () => {
    await openTable(withChanges(scenarioARun(2), "C-A"), "GIR-220");
    const releasesBefore = cell("GIR-220", 5, 0);
    expect(visibleText(releasesBefore)).toBe("0");
    expect(changedCells("GIR-220")).toContain(releasesBefore);
    expect(releasesBefore.getAttribute("title")).toBe("Forrige kjøring: 1");
  });

  it("E etter A: markerte celler bare for PLT-900 (24), PRF-910 (12) og SEK-110 (8)", async () => {
    const run = withChanges(scenarioERun(2), "A-E");
    await openTable(run, "RBE-000");
    const counts: Record<string, number> = {};
    for (const id of Object.keys(run.result.items)) {
      await selectItem(id);
      const count = changedCells(id).length;
      if (count > 0) counts[id] = count;
    }
    expect(counts).toEqual({ "PLT-900": 24, "PRF-910": 12, "SEK-110": 8 });
  });

  it("avkrysningsboksen på: «24 ← 0» og «0 ← 24», forrige verdi skjult for skjermleser, umarkerte uendret", async () => {
    await openTable(withChanges(scenarioBRun(2), "A-B"), "PLT-900");
    const unmarkedBefore = visibleText(cell("PLT-900", 0, 5));
    const box = showPreviousBox();
    if (!box) throw new Error("avkrysningsboksen mangler");
    expect(box.closest("label")?.textContent).toBe(SHOW_PREVIOUS);
    fireEvent.click(box);
    expect(box.checked).toBe(true);
    expect(visibleText(cell("PLT-900", 0, 7))).toBe("24 ← 0");
    expect(visibleText(cell("PLT-900", 0, 9))).toBe("0 ← 24");
    expect(
      cell("PLT-900", 0, 7)
        .querySelector(".mrp-table__previous")
        ?.getAttribute("aria-hidden"),
    ).toBe("true");
    expect(
      within(region("PLT-900")).getAllByRole("cell", {
        name: "24, endret fra 0",
      }),
    ).toHaveLength(1);
    expect(visibleText(cell("PLT-900", 0, 5))).toBe(unmarkedBefore);
  });

  it("varebytte med boksen på (vedtak 2 og 3): VIN-920 uten markeringer og boks, SEK-110 med forrige verdier", async () => {
    await openTable(withChanges(scenarioERun(2), "A-E"), "PLT-900");
    const box = showPreviousBox();
    if (!box) throw new Error("avkrysningsboksen mangler");
    fireEvent.click(box);
    await selectItem("VIN-920");
    expect(changedCells("VIN-920")).toEqual([]);
    expect(showPreviousBox()).toBeNull();
    await selectItem("SEK-110");
    expect(showPreviousBox()?.checked).toBe(true);
    const marked = changedCells("SEK-110");
    expect(marked).toHaveLength(8);
    expect(
      marked.every((td) => td.querySelector(".mrp-table__previous") !== null),
    ).toBe(true);
  });

  it.each([
    ["første kjøring", scenarioARun(1)],
    ["ingen endrede celler", scenarioDRun(2)],
  ])("%s: ingen markerte celler og ingen boks", async (_, run) => {
    await openTable(run, "PLT-900");
    expect(changedCells("PLT-900")).toEqual([]);
    expect(region("PLT-900").querySelector("[title]")).toBeNull();
    expect(showPreviousBox()).toBeNull();
  });

  it("vedtak 2: boksen står gjennom en ny kjøring, og er av etter besøk på en annen side", async () => {
    stubApi({
      [LATEST]: () => json(200, withChanges(scenarioBRun(2), "A-B")),
      [RUNS]: () => json(201, withChanges(scenarioBRun(3), "A-B")),
    });
    renderAt("/mrp/PLT-900");
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    const box = showPreviousBox();
    if (!box) throw new Error("avkrysningsboksen mangler");
    fireEvent.click(box);
    fireEvent.click(screen.getByRole("button", { name: "Kjør MRP" }));
    await screen.findByText(/^MRP er kjørt kl\. \d\d:\d\d\.$/);
    expect(showPreviousBox()?.checked).toBe(true);
    expect(visibleText(cell("PLT-900", 0, 7))).toBe("24 ← 0");
    fireEvent.click(screen.getByRole("link", { name: "Til forslag" }));
    await screen.findByRole("heading", { name: /^Bestillingsforslag \(/ });
    fireEvent.click(screen.getByRole("link", { name: "Til MRP" }));
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(changedCells("RBE-000").length).toBeGreaterThan(0);
    expect(showPreviousBox()?.checked).toBe(false);
  });

  it("tiltak 23 R4: cellene følger en ny kjøring med andre endringer (B etter C, så A etter B)", async () => {
    stubApi({
      [LATEST]: () => json(200, withChanges(scenarioBRun(2), "C-B")),
      [RUNS]: () => json(201, withChanges(scenarioARun(3), "B-A")),
    });
    renderAt("/mrp/GIR-220");
    await screen.findByRole("region", { name: "MRP-tabell for GIR-220" });
    expect(changedCells("GIR-220")).toHaveLength(19);
    expect(cell("GIR-220", 2, 0).getAttribute("title")).toBe(
      "Forrige kjøring: 0",
    );

    fireEvent.click(screen.getByRole("button", { name: "Kjør MRP" }));
    await screen.findByText(/^MRP er kjørt kl\. \d\d:\d\d\.$/);

    // B-A har 8 celler for GIR-220, så en celle fra C-B som står igjen, gir flere (funn 3).
    expect(changedCells("GIR-220")).toHaveLength(8);
    expect(cell("GIR-220", 2, 0).hasAttribute("title")).toBe(false);
  });

  it("tiltak 23 R4: kjøring startet på /forslag og besvart på /mrp markerer cellene der", async () => {
    const created = deferred<Response>();
    stubApi({
      [LATEST]: () => json(200, withChanges(scenarioCRun(2), "A-C")),
      [RUNS]: () => created.promise,
    });
    renderAt("/forslag");
    await screen.findByRole("heading", { name: /^Bestillingsforslag \(/ });
    fireEvent.click(screen.getByRole("button", { name: "Kjør MRP" }));
    fireEvent.click(screen.getByRole("link", { name: "Til MRP" }));
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(changedCells("RBE-000")).toEqual([]);

    await act(async () =>
      created.resolve(json(201, withChanges(scenarioBRun(3), "C-B"))),
    );

    await waitFor(() => expect(changedCells("RBE-000")).toHaveLength(8));
    expect(cell("RBE-000", 0, 16).getAttribute("title")).toBe(
      "Forrige kjøring: 1",
    );
    expect(screen.getByText(/^MRP er kjørt kl\. \d\d:\d\d\.$/)).toBeTruthy();
  });
});

describe("FR-15, FR-9: ny kjøring", () => {
  it("lykkes: tabellen og lista oppdateres, og valgt vare beholdes", async () => {
    const next = scenarioDRun(2);
    next.result.items["ZZZ-999"] = {
      ...next.result.items["VIN-920"],
      name: "Ny vare",
    };
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => json(201, next),
    });
    renderAt("/mrp/PLT-900");
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    expect(note()).toBeNull();
    expect(visibleIds()).not.toContain("ZZZ-999");
    fireEvent.click(screen.getByRole("button", { name: "Kjør MRP" }));
    await screen.findByText(/^MRP er kjørt kl\. \d\d:\d\d\.$/);
    expect(location()).toBe("/mrp/PLT-900|POP");
    expect(tableText("PLT-900")[0][2]).toBe("30");
    expect(note()).not.toBeNull();
    expect(itemLink("PLT-900").getAttribute("aria-current")).toBe("page");
    expect(visibleIds()).toContain("ZZZ-999");
  });

  it("feiler: feillinja, og forrige tabell står", async () => {
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => json(502, {}),
    });
    renderAt("/mrp/PLT-900");
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    const before = tableText("PLT-900");
    fireEvent.click(screen.getByRole("button", { name: "Kjør MRP" }));
    expect(await screen.findByText(SERVER_ERROR_TEXT)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Prøv igjen" })).toBeNull();
    expect(tableText("PLT-900")).toEqual(before);
  });
});

describe("FR-15, FR-16: varelenkene fra /forslag åpner tabellen", () => {
  async function openFromProposals(run: MrpRun, linkIn: () => HTMLElement) {
    stubApi({ [LATEST]: () => json(200, run) });
    renderAt("/forslag");
    await screen.findByRole("heading", { name: /^Bestillingsforslag \(/ });
    fireEvent.click(linkIn());
  }

  it("lenke i forslagstabellen: tabellen for varen, fokus til H1", async () => {
    await openFromProposals(
      scenarioARun(1),
      () =>
        within(screen.getByRole("table")).getAllByRole("link", {
          name: "PLT-900 Stålplate 8 mm, 2000x6000",
        })[0],
    );
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    expect(location()).toBe("/mrp/PLT-900|PUSH");
    expect(document.activeElement).toBe(heading());
  });

  it("lenke i et meldingskort: tabellen for varen", async () => {
    await openFromProposals(scenarioARun(1), () => {
      const list = document.getElementById("messages-list");
      if (!list) throw new Error("meldingene mangler");
      return within(list).getByRole("link", {
        name: "Vinduspakke styrehus (VIN-920)",
      });
    });
    await screen.findByRole("region", { name: "MRP-tabell for VIN-920" });
    expect(location()).toBe("/mrp/VIN-920|PUSH");
  });
});

describe("UX-DR16: statuslinjen på /mrp (story 4.6)", () => {
  const STALE = "Inndata er endret etter siste kjøring.";

  it("vises under «Siste kjøring» ved ikke-kjørte endringer, uten linjen med antall, og forsvinner etter kjøring", async () => {
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => {
        pending.count = 0;
        return json(201, scenarioARun(2));
      },
    });
    pending.count = 2;
    renderAt("/mrp/SEK-110");
    expect(await screen.findByText(STALE)).toBeTruthy();
    expect(screen.queryByText(/som ikke er tatt med i MRP/)).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Kjør MRP" }));
    });
    await waitFor(() => expect(screen.queryByText(STALE)).toBeNull());
    expect(pending.fetches).toBe(2);
  });
});

describe("FR-19: «Last ned som CSV» på /mrp/:vare", () => {
  const CREATED = new Date(2026, 11, 11, 10, 42).toISOString();
  // Hentes etter `vi.resetModules()`, så det er den samme modulen som siden bruker.
  let downloadCsv: typeof import("../mrp/download").downloadCsv;
  let csv: typeof import("../mrp/csv");

  beforeEach(async () => {
    ({ downloadCsv } = await import("../mrp/download"));
    csv = await import("../mrp/csv");
  });

  function downloadButton(): HTMLButtonElement | null {
    return screen.queryByRole("button", { name: "Last ned som CSV" });
  }

  it("PLT-900: knappen står i overskriftslinja og laster ned tabellen for varen", async () => {
    const run = scenarioARun(1, CREATED);
    stubApi({ [LATEST]: () => json(200, run) });
    renderAt("/mrp/PLT-900");
    const heading = await screen.findByRole("heading", { name: /^PLT-900 / });

    const button = downloadButton();
    expect(button?.getAttribute("aria-describedby")).toBe(heading.id);
    expect(button?.className).toBe("button-secondary");
    expect(button?.getAttribute("tabindex")).toBeNull();
    expect(button?.closest(".mrp-item__header")).not.toBeNull();
    button?.focus();
    expect(document.activeElement).toBe(button);

    fireEvent.click(button as HTMLButtonElement);
    expect(downloadCsv).toHaveBeenCalledTimes(1);
    expect(downloadCsv).toHaveBeenCalledWith(
      "mrp-tabell-PLT-900-2026-12-11-1042.csv",
      csv.mrpTableCsv(run.result.items["PLT-900"]),
    );
  });

  it("ukjent vare: ingen knapp", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1, CREATED)) });
    renderAt("/mrp/XYZ");
    await screen.findByText("Fant ikke varen XYZ.");
    expect(downloadButton()).toBeNull();
  });

  it("tiltak 26: ny kjøring på samme side gir fil med navn og innhold fra den nye kjøringen", async () => {
    const next = withChanges(
      scenarioBRun(2, new Date(2026, 11, 11, 11, 5).toISOString()),
      "A-B",
    );
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1, CREATED)),
      [RUNS]: () => json(201, next),
    });
    renderAt("/mrp/PLT-900");
    await screen.findByRole("heading", { name: /^PLT-900 / });
    fireEvent.click(screen.getByRole("button", { name: "Kjør MRP" }));
    await screen.findByText(/^MRP er kjørt kl\. \d\d:\d\d\.$/);

    fireEvent.click(downloadButton() as HTMLButtonElement);
    expect(downloadCsv).toHaveBeenCalledTimes(1);
    expect(downloadCsv).toHaveBeenCalledWith(
      "mrp-tabell-PLT-900-2026-12-11-1105.csv",
      csv.mrpTableCsv(next.result.items["PLT-900"]),
    );
    expect(csv.mrpTableCsv(next.result.items["PLT-900"])).not.toBe(
      csv.mrpTableCsv(scenarioARun().result.items["PLT-900"]),
    );
  });

  it.each(["/mrp", "/mrp/PLT-900"])(
    "ingen kjøring, %s: ingen knapp (tiltak 26, R6)",
    async (path) => {
      stubApi({ [LATEST]: () => json(200, null) });
      renderAt(path);
      await screen.findByText(/Ingen MRP-kjøring ennå\./);
      expect(downloadButton()).toBeNull();
    },
  );
});
