// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import { Link, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SERVER_ERROR_TEXT } from "./proposals";
import { scenarioARun, scenarioBRun, withChanges } from "./scenarios.testdata";

// `navigation.ts` har tilstand på modulnivå (første lasting), så sidene og provideren
// importeres på nytt for hver test, som i `MrpPage.test.tsx`.
let MrpPage: typeof import("../pages/MrpPage").MrpPage;
let PlanPage: typeof import("../pages/PlanPage").PlanPage;
let ProposalsPage: typeof import("../pages/ProposalsPage").ProposalsPage;
let render: typeof import("./run.testutil").renderWithRun;

beforeEach(async () => {
  vi.resetModules();
  ({ MrpPage } = await import("../pages/MrpPage"));
  ({ PlanPage } = await import("../pages/PlanPage"));
  ({ ProposalsPage } = await import("../pages/ProposalsPage"));
  ({ renderWithRun: render } = await import("./run.testutil"));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const RUNS = "/api/mrp-runs";
const LATEST = "/api/mrp-runs/latest";
const PENDING = "/api/pending-changes";
const STALE = "Inndata er endret etter siste kjøring.";

type Handler = (method: string) => Response | Promise<Response>;

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

/** Erstatter `fetch` med svar per sti og gir loggen over kall som «METODE sti». */
function stubApi(routes: Record<string, Handler>): string[] {
  const calls: string[] = [];
  const defaults: Record<string, Handler> = {
    [PENDING]: () => json(200, { count: 0 }),
    "/api/items": () => json(200, []),
    "/api/mps-lines": () => json(200, []),
    "/api/scheduled-receipts": () => json(200, []),
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      calls.push(`${method} ${path}`);
      const handler = routes[path] ?? defaults[path];
      if (!handler) throw new Error(`uventet kall: ${method} ${path}`);
      return handler(method);
    }),
  );
  return calls;
}

/** Sidene med «Kjør MRP» og lenker som menyen og varelista. */
function renderApp(path: string) {
  return render(
    <>
      <Link to="/forslag">Til forslag</Link>
      <Link to="/mrp/RBE-000">Til RBE-000</Link>
      <Link to="/mrp/PLT-900">Til PLT-900</Link>
      <Link to="/plan">Til plan</Link>
      <Routes>
        <Route path="/forslag" element={<ProposalsPage />} />
        <Route path="/mrp" element={<MrpPage />} />
        <Route path="/mrp/:vare" element={<MrpPage />} />
        <Route path="/plan" element={<PlanPage />} />
      </Routes>
    </>,
    [path],
  );
}

function go(name: string) {
  fireEvent.click(screen.getByRole("link", { name }));
}

function runButton(): HTMLElement {
  return screen.getAllByRole("button", { name: /Kjør MRP|Kjører/ })[0];
}

const CONFIRMATION = /^MRP er kjørt kl\. \d\d:\d\d\.$/;

describe("Tiltak 16: kjørestatusen over rutene", () => {
  it("sidebytte under kjøring: «Kjører …» og vakten står på /mrp, og bekreftelsen vises der", async () => {
    const created = deferred<Response>();
    const calls = stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => created.promise,
    });
    renderApp("/forslag");
    await screen.findByRole("heading", { name: /^Meldinger/ });
    fireEvent.click(runButton());
    expect(runButton().textContent).toBe("Kjører …");

    go("Til RBE-000");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(runButton().textContent).toBe("Kjører …");
    expect(runButton().getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(runButton());
    expect(calls.filter((call) => call === `POST ${RUNS}`)).toHaveLength(1);

    await act(async () => created.resolve(json(201, scenarioARun(2))));
    expect(await screen.findByText(CONFIRMATION)).toBeTruthy();
    expect(runButton().textContent).toBe("Kjør MRP");
  });

  it("sidebytte under kjøring som feiler: feillinja vises på siden brukeren står på", async () => {
    const created = deferred<Response>();
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => created.promise,
    });
    renderApp("/forslag");
    await screen.findByRole("heading", { name: /^Meldinger/ });
    fireEvent.click(runButton());
    go("Til RBE-000");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    await act(async () => created.resolve(new Response("", { status: 502 })));
    expect(await screen.findByText(SERVER_ERROR_TEXT)).toBeTruthy();
  });

  it("tilbakestilling under kjøring: knappen på /plan er låst til svaret kommer", async () => {
    const created = deferred<Response>();
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => created.promise,
    });
    renderApp("/forslag");
    await screen.findByRole("heading", { name: /^Meldinger/ });
    fireEvent.click(runButton());
    go("Til plan");
    const reset = (await screen.findByRole("button", {
      name: "Tilbakestill til testdata …",
    })) as HTMLButtonElement;
    expect(reset.disabled).toBe(true);
    await act(async () => created.resolve(json(201, scenarioARun(2))));
    await waitFor(() => expect(reset.disabled).toBe(false));
  });

  it("hver side henter siste kjøring og antallet når den monteres, men ikke ved varebytte på /mrp", async () => {
    const calls = stubApi({ [LATEST]: () => json(200, scenarioARun(1)) });
    renderApp("/forslag");
    await screen.findByRole("heading", { name: /^Meldinger/ });
    await waitFor(() => expect(calls).toContain(`GET ${PENDING}`));
    expect(calls).toEqual([`GET ${LATEST}`, `GET ${PENDING}`]);

    go("Til RBE-000");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    await waitFor(() => expect(calls).toHaveLength(4));
    expect(calls.slice(2)).toEqual([`GET ${LATEST}`, `GET ${PENDING}`]);

    go("Til PLT-900");
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    expect(calls).toHaveLength(4);
  });
});

describe("Tiltak 23 R1: ingen gammel kjøring når hentingen ved sidebesøk feiler", () => {
  it("bare feillinja med «Prøv igjen», og «Prøv igjen» viser kjøringen fra svaret", async () => {
    let fails = false;
    stubApi({
      [LATEST]: () =>
        fails
          ? new Response("", { status: 502 })
          : json(200, withChanges(scenarioBRun(2), "A-B")),
    });
    renderApp("/forslag");
    await screen.findByRole("heading", { name: "Meldinger (3: 1 forverret)" });
    expect(screen.getByText(/^Siste kjøring:/)).toBeTruthy();

    fails = true;
    go("Til RBE-000");
    await screen.findByText(SERVER_ERROR_TEXT);
    expect(screen.queryByRole("region", { name: /^MRP-tabell/ })).toBeNull();
    expect(screen.queryByText(/^Siste kjøring:/)).toBeNull();
    expect(screen.queryByText("Henter …")).toBeNull();
    expect(document.querySelector(".changed-cell")).toBeNull();
    expect(screen.queryByText("ny")).toBeNull();

    fails = false;
    fireEvent.click(screen.getByRole("button", { name: "Prøv igjen" }));
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(screen.queryByText(SERVER_ERROR_TEXT)).toBeNull();
  });
});

describe("Vedtak 1: bekreftelsen og feillinja fjernes ved ny adresse", () => {
  it("fjernes ved bytte til en annen side og til en annen vare på /mrp", async () => {
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => json(201, scenarioARun(2)),
    });
    renderApp("/forslag");
    await screen.findByRole("heading", { name: /^Meldinger/ });
    fireEvent.click(runButton());
    await screen.findByText(CONFIRMATION);

    go("Til RBE-000");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(screen.queryByText(CONFIRMATION)).toBeNull();

    fireEvent.click(runButton());
    await screen.findByText(CONFIRMATION);
    go("Til PLT-900");
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    expect(screen.queryByText(CONFIRMATION)).toBeNull();
  });

  it("tiltak 23 R6: står ved klikk på lenken til siden brukeren står på", async () => {
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => json(201, scenarioARun(2)),
    });
    renderApp("/forslag");
    await screen.findByRole("heading", { name: /^Meldinger/ });
    fireEvent.click(runButton());
    await screen.findByText(CONFIRMATION);

    go("Til forslag");
    expect(screen.getByText(CONFIRMATION)).toBeTruthy();
  });

  it("tiltak 23 R6: står etter videresendingen fra /mrp/ med skråstrek til første vare", async () => {
    const created = deferred<Response>();
    stubApi({
      [LATEST]: () => json(200, null),
      [RUNS]: () => created.promise,
    });
    renderApp("/mrp/");
    await screen.findByText(/Ingen MRP-kjøring ennå\./);
    fireEvent.click(runButton());
    // Bekreftelsen settes i samme oppdatering som kjøringen, før videresendingen (funn 1).
    await act(async () => created.resolve(json(201, scenarioARun(1))));

    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(screen.getByText(CONFIRMATION)).toBeTruthy();
  });

  it("feillinja fjernes ved bytte til en annen side", async () => {
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => new Response("", { status: 502 }),
    });
    renderApp("/forslag");
    await screen.findByRole("heading", { name: /^Meldinger/ });
    fireEvent.click(runButton());
    await screen.findByText(SERVER_ERROR_TEXT);
    go("Til RBE-000");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(screen.queryByText(SERVER_ERROR_TEXT)).toBeNull();
  });
});

describe("Tiltak 21: statuslinjen blinker ikke etter en vellykket kjøring", () => {
  it("antallet settes til 0 før det hentes på nytt, og et eldre svar forkastes", async () => {
    const answers: ((response: Response) => void)[] = [];
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => json(201, scenarioARun(2)),
      [PENDING]: () =>
        new Promise<Response>((resolve) => {
          answers.push(resolve);
        }),
    });
    renderApp("/forslag");
    await screen.findByRole("heading", { name: /^Meldinger/ });
    await waitFor(() => expect(answers).toHaveLength(1));
    await act(async () => answers[0](json(200, { count: 2 })));
    expect(await screen.findByText(STALE)).toBeTruthy();

    // En ny henting fra et sidebesøk er underveis når kjøringen lykkes.
    go("Til RBE-000");
    await waitFor(() => expect(answers).toHaveLength(2));
    fireEvent.click(runButton());
    await screen.findByText(CONFIRMATION);
    expect(screen.queryByText(STALE)).toBeNull();
    await waitFor(() => expect(answers).toHaveLength(3));

    await act(async () => answers[1](json(200, { count: 2 })));
    expect(screen.queryByText(STALE)).toBeNull();
    await act(async () => answers[2](json(200, { count: 0 })));
    expect(screen.queryByText(STALE)).toBeNull();
  });

  it("henting av antallet etter kjøringen feiler: ingen linje", async () => {
    let count = 2;
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [RUNS]: () => {
        count = -1;
        return json(201, scenarioARun(2));
      },
      [PENDING]: () =>
        count < 0 ? json(500, { detail: "Intern feil" }) : json(200, { count }),
    });
    renderApp("/forslag");
    expect(await screen.findByText(STALE)).toBeTruthy();
    fireEvent.click(runButton());
    await screen.findByText(CONFIRMATION);
    expect(screen.queryByText(STALE)).toBeNull();
    expect(document.querySelector(".error-banner")).toBeNull();
  });
});
