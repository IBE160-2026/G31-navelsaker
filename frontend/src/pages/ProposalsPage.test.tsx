// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { MrpRun } from "../api/mrp";
import { AuthProvider, RequireAuth } from "../auth/AuthProvider";
import { proposalsCsv, proposalsFileName } from "../mrp/csv";
import { downloadCsv } from "../mrp/download";
import { pendingStub, servePending } from "../mrp/pending.testutil";
import { proposalRows, SERVER_ERROR_TEXT } from "../mrp/proposals";
import { renderWithRun } from "../mrp/run.testutil";
import {
  emptyChanges,
  scenarioARun,
  scenarioBRun,
  scenarioCRun,
  scenarioERun,
  withChanges,
} from "../mrp/scenarios.testdata";
import { LoginPage } from "./LoginPage";
import { ProposalsPage } from "./ProposalsPage";

// jsdom kan ikke laste ned filer, så testene ser hva som sendes til nedlastingen (FR-19).
vi.mock("../mrp/download", () => ({ downloadCsv: vi.fn() }));

type Handler = (method: string) => Response | Promise<Response>;

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

let pending = pendingStub();

/** Erstatter `fetch` med svar per sti, og gir loggen over kall som «METODE sti». Antallet
 * ikke-kjørte endringer kommer fra `pending` og er ikke med i loggen. */
function stubApi(routes: Record<string, Handler>): string[] {
  const calls: string[] = [];
  pending = pendingStub();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init?: RequestInit) => {
      const served = servePending(path, pending);
      if (served) return served;
      const method = init?.method ?? "GET";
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

function renderPage() {
  return renderWithRun(
    <Routes>
      <Route path="/forslag" element={<ProposalsPage />} />
    </Routes>,
    ["/forslag"],
  );
}

function runButton(): HTMLButtonElement {
  return screen.getByRole("button", { name: /Kjør MRP|Kjører/ });
}

/** Meldingsseksjonen finnes ikke (ingen kjøring, henter eller latest feiler). */
function expectNoMessages() {
  expect(screen.queryByRole("heading", { name: /^Meldinger/ })).toBeNull();
  expect(document.getElementById("messages-list")).toBeNull();
}

function emptyRun(id: number): MrpRun {
  return {
    id,
    created_at: new Date().toISOString(),
    result: { items: {}, exceptions: [] },
    changes: emptyChanges(),
  };
}

const RUNS = "/api/mrp-runs";
const LATEST = "/api/mrp-runs/latest";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("FR-16, FR-9: /forslag", () => {
  it("henter: viser «Henter …» til latest har svart", async () => {
    const latest = deferred<Response>();
    stubApi({ [LATEST]: () => latest.promise });
    renderPage();
    expect(screen.getByText("Henter …")).toBeTruthy();
    expectNoMessages();
    await act(async () => latest.resolve(json(200, null)));
    expect(screen.queryByText("Henter …")).toBeNull();
  });

  it("ingen kjøring: tom tilstand med knappen", async () => {
    stubApi({ [LATEST]: () => json(200, null) });
    renderPage();
    const empty = await screen.findByText(/Ingen MRP-kjøring ennå\./);
    expect(empty.closest("p")?.textContent).toBe(
      "Ingen MRP-kjøring ennå. Trykk Kjør MRP for å beregne.",
    );
    expect(runButton().textContent).toBe("Kjør MRP");
    expectNoMessages();
    expect(document.title).toBe(
      "Bestillingsforslag og meldinger – Red Ball Express",
    );
  });

  it("kjør på A: «Kjører …», så 19 forslag sortert på frigivelse, og bekreftelsen", async () => {
    const created = deferred<Response>();
    const run = scenarioARun(1);
    const calls = stubApi({
      [LATEST]: () => json(200, null),
      [RUNS]: () => created.promise,
    });
    renderPage();
    await screen.findByText(/Ingen MRP-kjøring ennå\./);

    const button = runButton();
    button.focus();
    fireEvent.click(button);
    expect(button.textContent).toBe("Kjører …");
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.disabled).toBe(false);
    expect(document.activeElement).toBe(button);

    await act(async () => created.resolve(json(201, run)));

    expect(calls).toEqual([`GET ${LATEST}`, `POST ${RUNS}`]);
    expect(
      screen.getByRole("heading", { name: "Bestillingsforslag (19)" }),
    ).toBeTruthy();
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows).toHaveLength(19);
    const cells = (row: HTMLElement) =>
      Array.from(row.querySelectorAll("td")).map((td) => td.textContent);
    expect(cells(rows[0])).toEqual([
      "",
      "MOT-210 Hovedmotor (import)",
      "Innkjøp",
      "1",
      "u\u22128 forfalt",
      "u12",
    ]);
    expect(cells(rows[1])[4]).toBe("u0 forfalt");
    expect(cells(rows[2])).toEqual([
      "",
      "PLT-900 Stålplate 8 mm, 2000x6000",
      "Innkjøp",
      "25",
      "u3",
      "u6",
    ]);
    expect(cells(rows[18])).toEqual([
      "",
      "RBE-000 Testfartøy RBE Service 15 (komplett fartøy)",
      "Produksjon",
      "1",
      "u14",
      "u16",
    ]);
    expect(rows[0].querySelector(".tag--danger")?.textContent).toBe(
      "u\u22128 forfalt",
    );
    const link = rows[0].querySelector("a");
    expect(link?.getAttribute("href")).toBe("/mrp/MOT-210");
    expect(link?.querySelector("strong")?.textContent).toBe("MOT-210");

    expect(
      screen.getByText(/^Siste kjøring: i dag kl\. \d\d:\d\d$/),
    ).toBeTruthy();
    expect(screen.getByText(/^MRP er kjørt kl\. \d\d:\d\d\.$/)).toBeTruthy();
    expect(button.textContent).toBe("Kjør MRP");
    expect(button.getAttribute("aria-disabled")).toBe("false");
    expect(document.activeElement).toBe(button);
  });

  it("dobbeltklikk: to raske trykk gir ett POST", async () => {
    const created = deferred<Response>();
    const calls = stubApi({
      [LATEST]: () => json(200, null),
      [RUNS]: () => created.promise,
    });
    renderPage();
    await screen.findByText(/Ingen MRP-kjøring ennå\./);

    fireEvent.click(runButton());
    fireEvent.click(runButton());
    await act(async () => created.resolve(json(201, scenarioARun(1))));

    expect(calls.filter((call) => call.startsWith("POST"))).toHaveLength(1);
  });

  it("trykk under henting: kjøringen fra 201 står, og det sene latest-svaret forkastes", async () => {
    const latest = deferred<Response>();
    stubApi({
      [LATEST]: () => latest.promise,
      [RUNS]: () => json(201, scenarioARun(2)),
    });
    renderPage();
    expect(screen.getByText("Henter …")).toBeTruthy();

    fireEvent.click(runButton());
    await screen.findByRole("heading", { name: "Bestillingsforslag (19)" });

    await act(async () => latest.resolve(json(200, emptyRun(1))));
    expect(
      screen.getByRole("heading", { name: "Bestillingsforslag (19)" }),
    ).toBeTruthy();
    expect(
      screen.queryByText("Ingen bestillingsforslag fra siste kjøring."),
    ).toBeNull();
  });

  it("ingen forslag: egen tom tilstand", async () => {
    stubApi({ [LATEST]: () => json(200, emptyRun(1)) });
    renderPage();
    expect(
      await screen.findByText("Ingen bestillingsforslag fra siste kjøring."),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Bestillingsforslag (0)" }),
    ).toBeTruthy();
  });

  it("kjøring feiler (403): feillinjen med detail, knappen kan trykkes, fokus står, forrige tabell står", async () => {
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () =>
        json(403, { detail: "Forespørselen kom fra en annen side." }),
    });
    renderPage();
    await screen.findByRole("heading", { name: "Bestillingsforslag (19)" });

    const button = runButton();
    button.focus();
    fireEvent.click(button);

    const banner = await screen.findByText(
      "Forespørselen kom fra en annen side.",
    );
    expect(banner.closest("[aria-live]")?.getAttribute("aria-live")).toBe(
      "assertive",
    );
    expect(screen.queryByRole("button", { name: "Prøv igjen" })).toBeNull();
    expect(button.getAttribute("aria-disabled")).toBe("false");
    expect(button.textContent).toBe("Kjør MRP");
    expect(document.activeElement).toBe(button);
    expect(
      screen.getByRole("heading", { name: "Bestillingsforslag (19)" }),
    ).toBeTruthy();
    expect(screen.queryByText(/^MRP er kjørt/)).toBeNull();
  });

  it("kjøring feiler (502): feillinjen med standardteksten, uten «Prøv igjen», forrige tabell står", async () => {
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => new Response("", { status: 502 }),
    });
    renderPage();
    await screen.findByRole("heading", { name: "Bestillingsforslag (19)" });

    fireEvent.click(runButton());

    expect(await screen.findByText(SERVER_ERROR_TEXT)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Prøv igjen" })).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Bestillingsforslag (19)" }),
    ).toBeTruthy();
  });

  it("latest feiler, så kjøring lykkes: feillinjen forsvinner og tabellen vises", async () => {
    stubApi({
      [LATEST]: () => new Response("", { status: 502 }),
      [RUNS]: () => json(201, scenarioARun(1)),
    });
    renderPage();
    await screen.findByRole("button", { name: "Prøv igjen" });

    fireEvent.click(runButton());

    await screen.findByRole("heading", { name: "Bestillingsforslag (19)" });
    expect(screen.queryByText(/Fikk ikke kontakt/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Prøv igjen" })).toBeNull();
  });

  it("latest feiler, så kjøring feiler: «Prøv igjen» står fortsatt", async () => {
    const calls = stubApi({
      [LATEST]: () => new Response("", { status: 502 }),
      [RUNS]: () => new Response("", { status: 502 }),
    });
    renderPage();
    await screen.findByRole("button", { name: "Prøv igjen" });

    fireEvent.click(runButton());

    await waitFor(() => expect(calls).toContain(`POST ${RUNS}`));
    await waitFor(() =>
      expect(runButton().getAttribute("aria-disabled")).toBe("false"),
    );
    expect(screen.getByText(SERVER_ERROR_TEXT)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Prøv igjen" })).toBeTruthy();
  });

  it("latest feiler (502): feillinjen med «Prøv igjen», som henter på nytt", async () => {
    let attempt = 0;
    const calls = stubApi({
      [LATEST]: () => {
        attempt += 1;
        return attempt === 1
          ? new Response("", { status: 502 })
          : json(200, null);
      },
    });
    renderPage();
    expect(
      await screen.findByText(
        "Fikk ikke kontakt med serveren. Sjekk at backend kjører, og prøv igjen.",
      ),
    ).toBeTruthy();
    expect(screen.queryByText("Henter …")).toBeNull();
    expectNoMessages();

    fireEvent.click(screen.getByRole("button", { name: "Prøv igjen" }));
    await screen.findByText(/Ingen MRP-kjøring ennå\./);
    expect(calls).toEqual([`GET ${LATEST}`, `GET ${LATEST}`]);
    expect(screen.queryByText(/Fikk ikke kontakt/)).toBeNull();
  });

  it.each([
    [
      "index.html",
      () => new Response("<!doctype html><html></html>", { status: 200 }),
    ],
    ["{}", () => json(200, {})],
    ["[]", () => json(200, [])],
  ])(
    "latest gir 200 med %s: feillinjen med «Prøv igjen», ikke «Henter …» (R3)",
    async (_, body) => {
      stubApi({ [LATEST]: body });
      renderPage();
      expect(await screen.findByText(SERVER_ERROR_TEXT)).toBeTruthy();
      expect(screen.getByRole("button", { name: "Prøv igjen" })).toBeTruthy();
      expect(screen.queryByText("Henter …")).toBeNull();
      expectNoMessages();
    },
  );

  it.each([
    [
      "index.html",
      () => new Response("<!doctype html><html></html>", { status: 201 }),
    ],
    ["{}", () => json(201, {})],
  ])(
    "POST gir 201 med %s: feillinjen, ingen bekreftelse, forrige tabell står (R3)",
    async (_, body) => {
      stubApi({
        [LATEST]: () => json(200, scenarioARun(1)),
        [RUNS]: body,
      });
      renderPage();
      await screen.findByRole("heading", { name: "Bestillingsforslag (19)" });

      fireEvent.click(runButton());

      expect(await screen.findByText(SERVER_ERROR_TEXT)).toBeTruthy();
      expect(screen.queryByText(/^MRP er kjørt/)).toBeNull();
      expect(screen.queryByText("Henter …")).toBeNull();
      expect(
        screen.getByRole("heading", { name: "Bestillingsforslag (19)" }),
      ).toBeTruthy();
    },
  );

  it("401 på latest: til /logg-inn med meldingen om utløpt sesjon, uten feillinje", async () => {
    stubApi({
      "/api/auth/me": () => json(200, { username: "demo" }),
      [LATEST]: () => json(401, { detail: "Du er ikke logget inn." }),
    });
    renderWithAuth();

    await screen.findByRole("heading", { name: "Logg inn" });
    expect(
      screen.getByText("Du er logget ut. Logg inn igjen for å fortsette."),
    ).toBeTruthy();
    expect(screen.queryByText(/Fikk ikke kontakt/)).toBeNull();
  });

  it("401 på POST: til /logg-inn med meldingen om utløpt sesjon, uten feillinje", async () => {
    stubApi({
      "/api/auth/me": () => json(200, { username: "demo" }),
      [LATEST]: () => json(200, null),
      [RUNS]: () => json(401, { detail: "Du er ikke logget inn." }),
    });
    renderWithAuth();
    await screen.findByText(/Ingen MRP-kjøring ennå\./);

    fireEvent.click(runButton());

    await screen.findByRole("heading", { name: "Logg inn" });
    expect(
      screen.getByText("Du er logget ut. Logg inn igjen for å fortsette."),
    ).toBeTruthy();
    expect(screen.queryByText(/Fikk ikke kontakt/)).toBeNull();
    await waitFor(() =>
      expect(document.title).toBe("Logg inn – Red Ball Express"),
    );
  });
});

function messageCardsOnPage(): HTMLElement[] {
  const list = document.getElementById("messages-list");
  return list ? Array.from(list.querySelectorAll<HTMLElement>("li")) : [];
}

function toggleButton(): HTMLButtonElement {
  return screen.getByRole("button", { name: /^(Skjul|Vis) meldinger$/ });
}

describe("FR-13, FR-14: meldinger på /forslag", () => {
  it("scenario A: «Meldinger (3)» over forslagene, med merkelapp og varelenke per kort", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderPage();
    const heading = await screen.findByRole("heading", {
      name: "Meldinger (3)",
    });
    const proposals = screen.getByRole("heading", {
      name: "Bestillingsforslag (19)",
    });
    expect(
      heading.compareDocumentPosition(proposals) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const cards = messageCardsOnPage();
    expect(cards).toHaveLength(3);
    const tags = cards.map((card) => card.querySelector(".tag"));
    expect(tags.map((tag) => tag?.textContent)).toEqual([
      "Forfalt",
      "Forfalt",
      "Obs",
    ]);
    expect(tags[0]?.classList.contains("tag--danger")).toBe(true);
    expect(tags[2]?.classList.contains("tag--warning")).toBe(true);
    expect(cards[0].classList.contains("card--danger")).toBe(true);
    expect(cards[2].classList.contains("card--warning")).toBe(true);

    const links = cards.map((card) => card.querySelector("a"));
    expect(links.map((link) => link?.getAttribute("href"))).toEqual([
      "/mrp/MOT-210",
      "/mrp/VIN-920",
      "/mrp/MOT-210",
    ]);
    expect(links[0]?.textContent).toBe("Hovedmotor (import) (MOT-210)");
    expect(cards[0].textContent).toContain("9 uker");
    expect(cards[0].textContent).toContain("uke 21");
    expect(cards[1].textContent).toMatch(/\b1 uke\b(?!r)/);
    expect(cards[2].textContent).toContain("20 uker");
    expect(cards[2].textContent).toContain("16 uker");

    expect(toggleButton().getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById("messages-list")?.hidden).toBe(false);
  });

  it("scenario C: «Meldinger (4)» med GIR-220 først, fra fasitens rekkefølge", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioCRun(1)) });
    renderPage();
    await screen.findByRole("heading", { name: "Meldinger (4)" });
    const cards = messageCardsOnPage();
    expect(
      cards.map((card) => card.querySelector("a")?.getAttribute("href")),
    ).toEqual(["/mrp/GIR-220", "/mrp/MOT-210", "/mrp/VIN-920", "/mrp/MOT-210"]);
    expect(
      cards.map((card) => card.querySelector(".tag")?.textContent),
    ).toEqual(["Forfalt", "Forfalt", "Forfalt", "Obs"]);
    expect(cards[0].querySelector("a")?.textContent).toBe(
      "Gir og propellanlegg (GIR-220)",
    );
    expect(cards[0].textContent).toMatch(/\b1 uke\b(?!r)/);
    expect(cards[0].textContent).toContain("uke 9");
  });

  it("avvik i data: vare som mangler i items er fortsatt en lenke, med varenummeret som tekst", async () => {
    const run = emptyRun(1);
    run.result.exceptions = [
      {
        type: "PAST_DUE_RELEASE",
        item: "UKJ-1",
        quantity: 1,
        receipt_week: 3,
        release_week: 0,
        weeks_past_due: 1,
        earliest_receipt_week: 4,
      },
    ];
    stubApi({ [LATEST]: () => json(200, run) });
    renderPage();
    await screen.findByRole("heading", { name: "Meldinger (1)" });
    const link = messageCardsOnPage()[0].querySelector("a");
    expect(link?.getAttribute("href")).toBe("/mrp/UKJ-1");
    expect(link?.textContent).toBe("UKJ-1");
  });

  it("valget huskes ikke mellom sidebesøk: skjult seksjon er åpen igjen etter ny visning", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderPage();
    await screen.findByRole("heading", { name: "Meldinger (3)" });
    fireEvent.click(toggleButton());
    expect(toggleButton().getAttribute("aria-expanded")).toBe("false");

    cleanup();
    renderPage();
    await screen.findByRole("heading", { name: "Meldinger (3)" });
    expect(toggleButton().getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById("messages-list")?.hidden).toBe(false);
  });

  it("skjul og vis: kortene skjules og vises, overskriften står, aria-expanded følger, fokus blir på knappen", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderPage();
    await screen.findByRole("heading", { name: "Meldinger (3)" });

    const toggle = toggleButton();
    const controlled = document.getElementById(
      toggle.getAttribute("aria-controls") ?? "",
    );
    expect(controlled?.id).toBe("messages-list");

    toggle.focus();
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByRole("button", { name: "Vis meldinger" })).toBe(toggle);
    expect(document.getElementById("messages-list")).toBe(controlled);
    expect(controlled?.hidden).toBe(true);
    expect(screen.getByRole("heading", { name: "Meldinger (3)" })).toBeTruthy();
    expect(document.activeElement).toBe(toggle);

    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("button", { name: "Skjul meldinger" })).toBe(
      toggle,
    );
    expect(controlled?.hidden).toBe(false);
    expect(document.activeElement).toBe(toggle);
  });

  it("ingen meldinger: «Meldinger (0)» og tom tilstand, uten «Skjul»/«Vis»", async () => {
    stubApi({ [LATEST]: () => json(200, emptyRun(1)) });
    renderPage();
    await screen.findByRole("heading", { name: "Meldinger (0)" });
    const empty = screen.getByText("Ingen meldinger fra siste kjøring.");
    expect(empty.closest(".empty-state")).not.toBeNull();
    expect(
      screen.queryByRole("button", { name: /^(Skjul|Vis) meldinger$/ }),
    ).toBeNull();
    expect(messageCardsOnPage()).toHaveLength(0);
  });

  it("ny kjøring lykkes: meldingene byttes ut, og skjult seksjon forblir skjult", async () => {
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => json(201, scenarioCRun(2)),
    });
    renderPage();
    await screen.findByRole("heading", { name: "Meldinger (3)" });
    fireEvent.click(toggleButton());

    fireEvent.click(runButton());

    await screen.findByRole("heading", { name: "Meldinger (4)" });
    expect(toggleButton().getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById("messages-list")?.hidden).toBe(true);
    expect(
      messageCardsOnPage()[0].querySelector("a")?.getAttribute("href"),
    ).toBe("/mrp/GIR-220");
  });

  it("ny kjøring feiler: forrige meldinger står", async () => {
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => new Response("", { status: 502 }),
    });
    renderPage();
    await screen.findByRole("heading", { name: "Meldinger (3)" });

    fireEvent.click(runButton());

    expect(await screen.findByText(SERVER_ERROR_TEXT)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Meldinger (3)" })).toBeTruthy();
    expect(messageCardsOnPage()).toHaveLength(3);
  });
});

/** Siden bak `AuthProvider` og `RequireAuth`, med innloggingssiden, som i appen. */
function renderWithAuth() {
  renderWithRun(
    <AuthProvider>
      <Routes>
        <Route path="/logg-inn" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/forslag" element={<ProposalsPage />} />
        </Route>
      </Routes>
    </AuthProvider>,
    ["/forslag"],
  );
}

describe("UX-DR16: statuslinjen om endrede inndata (story 4.6)", () => {
  const STALE = "Inndata er endret etter siste kjøring.";

  it("vises under «Siste kjøring» når det finnes ikke-kjørte endringer, og forsvinner etter kjøring", async () => {
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => {
        pending.count = 0;
        return json(201, scenarioARun(2));
      },
    });
    pending.count = 2;
    renderPage();
    expect(await screen.findByText(STALE)).toBeTruthy();
    expect(screen.queryByText(/som ikke er tatt med i MRP/)).toBeNull();

    await act(async () => {
      fireEvent.click(runButton());
    });
    await waitFor(() => expect(screen.queryByText(STALE)).toBeNull());
    expect(pending.fetches).toBe(2);
  });

  it("vises ikke når hentingen av antallet feiler, og ingen feilmelding (vedtak 5)", async () => {
    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    pending.count = 2;
    pending.fail = true;
    renderPage();
    await screen.findByText(/^Siste kjøring:/);
    await waitFor(() => expect(pending.fetches).toBe(1));
    expect(screen.queryByText(STALE)).toBeNull();
    expect(document.querySelector(".error-banner")).toBeNull();
  });

  it("vises ikke uten kjøring, og ikke uten endringer", async () => {
    stubApi({ [LATEST]: () => json(200, null) });
    pending.count = 3;
    renderPage();
    await screen.findByText(/Ingen MRP-kjøring ennå\./);
    await waitFor(() => expect(pending.fetches).toBe(1));
    expect(screen.queryByText(STALE)).toBeNull();
    cleanup();

    stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderPage();
    await screen.findByText(/^Siste kjøring:/);
    await waitFor(() => expect(pending.fetches).toBe(1));
    expect(screen.queryByText(STALE)).toBeNull();
  });
});

/** Radene i forslagstabellen som [endring, varenummer, klasse]. */
function proposalTableRows(): {
  change: string;
  item: string;
  removed: boolean;
}[] {
  const table = document.getElementById("proposals-table");
  if (!table) return [];
  return Array.from(table.querySelectorAll("tbody tr")).map((row) => ({
    change: row.querySelector(".proposals__change")?.textContent ?? "",
    item: row.querySelector("a strong")?.textContent ?? "",
    removed: row.classList.contains("proposals__removed"),
  }));
}

/** Teksten uten det som er `aria-hidden`, som en skjermleser leser den. */
function spokenText(element: HTMLElement): string {
  const copy = element.cloneNode(true) as HTMLElement;
  for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) {
    hidden.remove();
  }
  return copy.textContent ?? "";
}

function removedButton(): HTMLButtonElement | null {
  return screen.queryByRole("button", {
    name: /forslag som er borte siden forrige kjøring$/,
  });
}

function changeTags(card: HTMLElement): string[] {
  return Array.from(card.querySelectorAll(".tag")).map(
    (tag) => tag.textContent ?? "",
  );
}

function resolvedTexts(): string[] {
  const list = document.getElementById("messages-resolved");
  return list
    ? Array.from(list.querySelectorAll("li")).map((li) => li.textContent ?? "")
    : [];
}

async function showRun(run: MrpRun, heading: RegExp | string = /^Meldinger/) {
  stubApi({ [LATEST]: () => json(200, run), [RUNS]: () => json(201, run) });
  renderPage();
  await screen.findByRole("heading", { name: heading });
}

describe("FR-17, UX-DR8, UX-DR19: markeringer på /forslag (story 5.2)", () => {
  it("første kjøring: ingen merkelapper, ingen «Vis … borte» og ingen «Løst»", async () => {
    await showRun(scenarioARun(1), "Meldinger (3)");
    expect(messageCardsOnPage().map((card) => changeTags(card).length)).toEqual(
      [1, 1, 1],
    );
    expect(proposalTableRows().every((row) => row.change === "")).toBe(true);
    expect(removedButton()).toBeNull();
    expect(resolvedTexts()).toEqual([]);
  });

  it("B etter A: hovedmotoren øverst med «▲ Forverret: 9 → 11 uker», 11 nye, og 11 borte bak knappen", async () => {
    await showRun(
      withChanges(scenarioBRun(2), "A-B"),
      "Meldinger (3: 1 forverret)",
    );
    const [first] = messageCardsOnPage();
    expect(first.querySelector("a")?.getAttribute("href")).toBe("/mrp/MOT-210");
    expect(changeTags(first)).toEqual(["Forfalt", "▲ Forverret: 9 → 11 uker"]);
    expect(first.classList.contains("card--danger")).toBe(true);
    expect(first.querySelectorAll(".tag")[1].classList).toContain(
      "tag--danger",
    );
    // Pila er skjult for skjermleser, som leser «Forverret: 9 → 11 uker».
    expect(spokenText(first.querySelectorAll<HTMLElement>(".tag")[1])).toBe(
      "Forverret: 9 → 11 uker",
    );

    screen.getByRole("heading", { name: "Bestillingsforslag (19)" });
    const rows = proposalTableRows();
    expect(rows).toHaveLength(19);
    expect(rows.filter((row) => row.change === "ny")).toHaveLength(11);
    expect(rows.some((row) => row.removed)).toBe(false);

    const button = removedButton();
    expect(button?.textContent).toBe(
      "Vis 11 forslag som er borte siden forrige kjøring",
    );
    expect(button?.getAttribute("aria-expanded")).toBe("false");
    if (!button) throw new Error("fant ikke knappen");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(button.textContent).toBe(
      "Skjul 11 forslag som er borte siden forrige kjøring",
    );
    const all = proposalTableRows();
    expect(all).toHaveLength(30);
    const removed = all.filter((row) => row.removed);
    expect(removed).toHaveLength(11);
    expect(removed.every((row) => row.change === "borte")).toBe(true);
    // Fjernede står sortert sammen med de andre (vedtak 4), ikke til slutt.
    expect(all.slice(-11).every((row) => row.removed)).toBe(false);
    expect(all.slice(0, 19).every((row) => !row.removed)).toBe(false);
    expect(
      screen.getByRole("heading", { name: "Bestillingsforslag (19)" }),
    ).toBeTruthy();
  });

  it("C etter A: E2 og forslaget for GIR-220 har «ny», ingenting annet", async () => {
    await showRun(withChanges(scenarioCRun(2), "A-C"), "Meldinger (4: 1 ny)");
    const marked = messageCardsOnPage().filter(
      (card) => changeTags(card).length > 1,
    );
    expect(marked).toHaveLength(1);
    expect(marked[0].querySelector("a")?.getAttribute("href")).toBe(
      "/mrp/GIR-220",
    );
    expect(changeTags(marked[0])).toEqual(["Forfalt", "ny"]);
    expect(marked[0].querySelectorAll(".tag")[1].classList).toContain(
      "tag--change",
    );
    const newRows = proposalTableRows().filter((row) => row.change !== "");
    expect(newRows).toEqual([
      { change: "ny", item: "GIR-220", removed: false },
    ]);
    expect(removedButton()).toBeNull();
    expect(resolvedTexts()).toEqual([]);
  });

  it("E etter A: 6 forslag med «ny», «Vis 4 forslag …», ingen meldinger markert", async () => {
    await showRun(withChanges(scenarioERun(2), "A-E"), "Meldinger (3)");
    expect(
      proposalTableRows().filter((row) => row.change === "ny"),
    ).toHaveLength(6);
    expect(removedButton()?.textContent).toBe(
      "Vis 4 forslag som er borte siden forrige kjøring",
    );
    expect(
      messageCardsOnPage().every((card) => changeTags(card).length === 1),
    ).toBe(true);
  });

  it("A etter B: «▼ Forbedret: 11 → 9 uker» for MOT-210 i et grønt kort etter de rav", async () => {
    await showRun(
      withChanges(scenarioARun(2), "B-A"),
      "Meldinger (3: 1 forbedret)",
    );
    const cards = messageCardsOnPage();
    const last = cards.at(-1);
    if (!last) throw new Error("ingen kort");
    expect(last.querySelector("a")?.getAttribute("href")).toBe("/mrp/MOT-210");
    expect(changeTags(last)).toEqual(["Forfalt", "▼ Forbedret: 11 → 9 uker"]);
    expect(last.classList).toContain("card--success");
    expect(spokenText(last.querySelectorAll<HTMLElement>(".tag")[1])).toBe(
      "Forbedret: 11 → 9 uker",
    );
    expect(
      Array.from(last.querySelectorAll(".tag")).every((tag) =>
        tag.classList.contains("tag--success"),
      ),
    ).toBe(true);
    expect(cards.map((card) => card.className)).toEqual([
      "card card--danger",
      "card card--warning",
      "card card--success",
    ]);
    expect(
      proposalTableRows().filter((row) => row.change === "ny"),
    ).toHaveLength(11);
    expect(removedButton()?.textContent).toBe(
      "Vis 11 forslag som er borte siden forrige kjøring",
    );
  });

  it("A etter C: «Løst: …» for GIR-220 i grønt under meldingene, «Vis 1 forslag …», ingen «ny»", async () => {
    await showRun(withChanges(scenarioARun(2), "C-A"), "Meldinger (3: 1 løst)");
    expect(resolvedTexts()).toEqual([
      "Løst: Gir og propellanlegg (GIR-220) skulle vært bestilt for 1 uke siden. " +
        "Bestilles den nå, kommer den tidligst i uke 9.",
    ]);
    const resolved = document.getElementById("messages-resolved");
    expect(resolved?.querySelector("li")?.classList).toContain("card--success");
    const list = document.getElementById("messages-list");
    expect(
      list && resolved
        ? list.compareDocumentPosition(resolved) &
            Node.DOCUMENT_POSITION_FOLLOWING
        : 0,
    ).toBeTruthy();
    expect(removedButton()?.textContent).toBe(
      "Vis 1 forslag som er borte siden forrige kjøring",
    );
    expect(proposalTableRows().some((row) => row.change === "ny")).toBe(false);
    expect(
      messageCardsOnPage().every((card) => changeTags(card).length === 1),
    ).toBe(true);
  });

  it("ny ledetid: E1 «Endret: ledetid 20 → 22 uker» i rav, E2 forverret, forslag med «ny» og «borte»", async () => {
    const latest = scenarioARun(2);
    const [e1, e2] = latest.result.exceptions;
    if (
      e1.type !== "LEAD_TIME_EXCEEDS_HORIZON" ||
      e2.type !== "PAST_DUE_RELEASE"
    )
      throw new Error("uventet rekkefølge i fasiten");
    const newE1 = { ...e1, lead_time_weeks: 22 };
    const newE2 = { ...e2, release_week: -10, weeks_past_due: 11 };
    latest.result.exceptions = [newE1, newE2, latest.result.exceptions[2]];
    latest.result.items["MOT-210"].planned_orders = [
      { receipt_week: 12, release_week: -10, quantity: 1 },
    ];
    latest.changes = {
      planned_orders: {
        added: [
          { item: "MOT-210", quantity: 1, receipt_week: 12, release_week: -10 },
        ],
        removed: [
          { item: "MOT-210", quantity: 1, receipt_week: 12, release_week: -8 },
        ],
      },
      exceptions: {
        added: [],
        resolved: [],
        paired: [
          { before: e1, after: newE1, direction: "changed" },
          { before: e2, after: newE2, direction: "worsened" },
        ],
      },
      cells: [],
    };
    await showRun(latest, "Meldinger (3: 1 forverret, 1 endret)");
    const cards = messageCardsOnPage();
    expect(changeTags(cards[0])).toEqual([
      "Forfalt",
      "▲ Forverret: 9 → 11 uker",
    ]);
    const obs = cards.find((card) => changeTags(card)[0] === "Obs");
    if (!obs) throw new Error("fant ikke E1");
    expect(changeTags(obs)).toEqual(["Obs", "Endret: ledetid 20 → 22 uker"]);
    expect(obs.classList).toContain("card--warning");
    expect(obs.querySelectorAll(".tag")[1].classList).toContain("tag--change");

    expect(proposalTableRows().filter((row) => row.change === "ny")).toEqual([
      { change: "ny", item: "MOT-210", removed: false },
    ]);
    const button = removedButton();
    if (!button) throw new Error("fant ikke knappen");
    fireEvent.click(button);
    expect(proposalTableRows().filter((row) => row.removed)).toEqual([
      { change: "borte", item: "MOT-210", removed: true },
    ]);

    // Tiltak 23 R2 (vedtak 2): rødt bare på forslaget som finnes, ikke på det som er borte.
    const releaseCells = Array.from(
      document.querySelectorAll("#proposals-table tbody tr"),
    )
      .filter((row) => row.querySelector("a strong")?.textContent === "MOT-210")
      .map((row) => ({
        removed: row.classList.contains("proposals__removed"),
        text: row.querySelectorAll("td")[4].textContent,
        danger:
          row.querySelectorAll("td")[4].querySelector(".tag--danger") !== null,
      }));
    expect(releaseCells).toEqual([
      { removed: false, text: "u−10 forfalt", danger: true },
      { removed: true, text: "u−8 forfalt", danger: false },
    ]);
  });

  it("skjult seksjon: står skjult gjennom en ny kjøring, og overskriften viser endringene", async () => {
    const previous = scenarioARun(1);
    stubApi({
      [LATEST]: () => json(200, previous),
      [RUNS]: () => json(201, withChanges(scenarioBRun(2), "A-B")),
    });
    renderPage();
    await screen.findByRole("heading", { name: "Meldinger (3)" });
    fireEvent.click(toggleButton());
    expect(document.getElementById("messages-list")?.hidden).toBe(true);

    fireEvent.click(runButton());

    expect(
      await screen.findByRole("heading", {
        name: "Meldinger (3: 1 forverret)",
      }),
    ).toBeTruthy();
    expect(document.getElementById("messages-list")?.hidden).toBe(true);
    expect(toggleButton().getAttribute("aria-expanded")).toBe("false");
  });

  it("A etter C: «Skjul meldinger» skjuler også «Løst: …», og «Vis» viser den igjen", async () => {
    await showRun(withChanges(scenarioARun(2), "C-A"), "Meldinger (3: 1 løst)");
    const button = toggleButton();
    expect(button.getAttribute("aria-controls")).toBe(
      "messages-list messages-resolved",
    );
    const resolved = document.getElementById("messages-resolved");
    expect(resolved?.hidden).toBe(false);

    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById("messages-list")?.hidden).toBe(true);
    expect(resolved?.hidden).toBe(true);

    fireEvent.click(button);
    expect(resolved?.hidden).toBe(false);
    expect(resolvedTexts()).toHaveLength(1);
  });

  it("«Vis … borte» står gjennom en ny kjøring og nullstilles ved nytt sidebesøk", async () => {
    const before = withChanges(scenarioBRun(2), "A-B");
    const after = withChanges(scenarioBRun(3), "A-B");
    after.changes = before.changes;
    stubApi({
      [LATEST]: () => json(200, before),
      [RUNS]: () => json(201, after),
    });
    renderPage();
    await screen.findByRole("heading", { name: "Meldinger (3: 1 forverret)" });
    const button = removedButton();
    if (!button) throw new Error("fant ikke knappen");
    fireEvent.click(button);
    fireEvent.click(runButton());
    await screen.findByText(/^MRP er kjørt kl\./);
    expect(removedButton()?.getAttribute("aria-expanded")).toBe("true");
    cleanup();

    renderPage();
    await screen.findByRole("heading", { name: "Meldinger (3: 1 forverret)" });
    expect(removedButton()?.getAttribute("aria-expanded")).toBe("false");
  });

  it("uten meldinger i siste kjøring: tom tilstand med «Løst: …» under", async () => {
    const previous = scenarioARun(1);
    const latest = emptyRun(2);
    latest.result.items = scenarioARun().result.items;
    latest.changes = {
      ...emptyChanges(),
      exceptions: {
        added: [],
        paired: [],
        resolved: previous.result.exceptions,
      },
    };
    await showRun(latest, "Meldinger (0: 3 løst)");
    expect(screen.getByText("Ingen meldinger fra siste kjøring.")).toBeTruthy();
    expect(resolvedTexts()).toHaveLength(3);
    expect(document.getElementById("messages-resolved")?.hidden).toBe(false);
    expect(screen.queryByRole("button", { name: /meldinger$/ })).toBeNull();
  });

  it("uten forslag i siste kjøring: tom tilstand med knappen under, som viser de borte", async () => {
    const latest = emptyRun(2);
    latest.result.items = scenarioARun().result.items;
    for (const item of Object.values(latest.result.items))
      item.planned_orders = [];
    latest.changes = {
      ...emptyChanges(),
      planned_orders: {
        added: [],
        removed: [
          { item: "PLT-900", quantity: 25, receipt_week: 3, release_week: 0 },
        ],
      },
    };
    await showRun(latest, "Meldinger (0)");
    screen.getByRole("heading", { name: "Bestillingsforslag (0)" });
    const empty = screen.getByText(
      "Ingen bestillingsforslag fra siste kjøring.",
    );
    const button = removedButton();
    if (!button) throw new Error("fant ikke knappen");
    expect(
      empty.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(proposalTableRows()).toEqual([]);
    fireEvent.click(button);
    expect(proposalTableRows()).toEqual([
      { change: "borte", item: "PLT-900", removed: true },
    ]);
  });
});

describe("FR-19: «Last ned som CSV» på /forslag", () => {
  const CREATED = new Date(2026, 11, 11, 10, 42).toISOString();

  function downloadButton(): HTMLButtonElement | null {
    return screen.queryByRole("button", { name: "Last ned som CSV" });
  }

  afterEach(() => {
    vi.mocked(downloadCsv).mockClear();
  });

  it("A: knappen står ved overskriften, nås med tastatur og laster ned de 19 forslagene", async () => {
    const run = scenarioARun(1, CREATED);
    stubApi({ [LATEST]: () => json(200, run) });
    renderPage();
    await screen.findByRole("heading", { name: "Bestillingsforslag (19)" });

    const button = downloadButton();
    expect(button?.tagName).toBe("BUTTON");
    expect(button?.className).toBe("button-secondary");
    expect(button?.getAttribute("tabindex")).toBeNull();
    expect(button?.closest(".proposals__header")).not.toBeNull();
    expect(button?.getAttribute("aria-describedby")).toBe("proposals-heading");
    button?.focus();
    expect(document.activeElement).toBe(button);

    fireEvent.click(button as HTMLButtonElement);
    expect(downloadCsv).toHaveBeenCalledTimes(1);
    expect(downloadCsv).toHaveBeenCalledWith(
      proposalsFileName(CREATED),
      proposalsCsv(proposalRows(run.result)),
    );
    expect(proposalsFileName(CREATED)).toBe(
      "bestillingsforslag-2026-12-11-1042.csv",
    );
  });

  it("B etter A, borte forslag vist: fila har bare forslagene i B (vedtak 3)", async () => {
    const run = withChanges(scenarioBRun(2, CREATED), "A-B");
    stubApi({ [LATEST]: () => json(200, run) });
    renderPage();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Vis 11 forslag som er borte siden forrige kjøring",
      }),
    );

    fireEvent.click(downloadButton() as HTMLButtonElement);
    const current = proposalRows(run.result, run.changes).filter(
      (row) => row.status !== "removed",
    );
    expect(current).toHaveLength(19);
    expect(downloadCsv).toHaveBeenCalledTimes(1);
    expect(downloadCsv).toHaveBeenCalledWith(
      proposalsFileName(CREATED),
      proposalsCsv(current),
    );
  });

  it("kjøring uten forslag, men med borte forslag: ingen knapp", async () => {
    const run = withChanges(scenarioARun(2, CREATED), "A-B");
    for (const item of Object.values(run.result.items)) {
      item.planned_orders = [];
    }
    stubApi({ [LATEST]: () => json(200, run) });
    renderPage();
    await screen.findByText("Ingen bestillingsforslag fra siste kjøring.");
    expect(
      screen.getByRole("button", {
        name: /forslag som er borte siden forrige kjøring$/,
      }),
    ).toBeTruthy();
    expect(downloadButton()).toBeNull();
  });

  it("ingen kjøring: ingen knapp", async () => {
    stubApi({ [LATEST]: () => json(200, null) });
    renderPage();
    await screen.findByText(/Ingen MRP-kjøring ennå\./);
    expect(downloadButton()).toBeNull();
  });

  it("tiltak 26: ny kjøring på samme side gir fil med navn og innhold fra den nye kjøringen", async () => {
    const nextCreated = new Date(2026, 11, 11, 11, 5).toISOString();
    const next = withChanges(scenarioBRun(2, nextCreated), "A-B");
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1, CREATED)),
      [RUNS]: () => json(201, next),
    });
    renderPage();
    await screen.findByRole("heading", { name: "Bestillingsforslag (19)" });
    fireEvent.click(runButton());
    await screen.findByText(/^MRP er kjørt kl\./);

    fireEvent.click(downloadButton() as HTMLButtonElement);
    const current = proposalRows(next.result, next.changes).filter(
      (row) => row.status !== "removed",
    );
    expect(downloadCsv).toHaveBeenCalledTimes(1);
    expect(downloadCsv).toHaveBeenCalledWith(
      "bestillingsforslag-2026-12-11-1105.csv",
      proposalsCsv(current),
    );
    expect(proposalsCsv(current)).not.toBe(
      proposalsCsv(proposalRows(scenarioARun().result)),
    );
  });
});
