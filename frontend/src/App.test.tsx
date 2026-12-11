// @vitest-environment jsdom
/**
 * Rutene i `App` (R5 fra retrospektiven av epic 5, vedtak 6 i story 6.1): hver side på sin
 * adresse, en ukjent sti, og at `/mrp` og `/mrp/:vare` er én rute, så et klikk på
 * «MRP-tabell» i menyen fra en vare ikke monterer siden på nytt (FR-15, FR-17, UX-DR21).
 */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MrpRun } from "./api/mrp";
import {
  scenarioARun,
  scenarioBRun,
  withChanges,
} from "./mrp/scenarios.testdata";

// `navigation.ts` har tilstand på modulnivå (første lasting), så hver test importerer appen
// på nytt, som i `MrpPage.test.tsx`.
let App: typeof import("./App").App;
let AuthProvider: typeof import("./auth/AuthProvider").AuthProvider;

beforeEach(async () => {
  vi.resetModules();
  ({ App } = await import("./App"));
  ({ AuthProvider } = await import("./auth/AuthProvider"));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const LATEST = "/api/mrp-runs/latest";
const PENDING = "/api/pending-changes";
const RUNS = "/api/mrp-runs";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/**
 * `fetch` der `me` gir demo og `routes` svarer på resten. Andre adresser får aldri svar, så
 * sidene står i lastetilstanden. `calls` teller kallene per «METODE sti».
 */
function stubApi(
  routes: Record<string, () => Response>,
  me: () => Response = () => json(200, { username: "demo" }),
) {
  const calls: Record<string, number> = {};
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init?: RequestInit) => {
      const call = `${init?.method ?? "GET"} ${path}`;
      calls[call] = (calls[call] ?? 0) + 1;
      if (path === "/api/auth/me") return me();
      const handler = routes[path];
      return handler ? handler() : new Promise<Response>(() => {});
    }),
  );
  return calls;
}

/** Adressen nå, og nettleserens Tilbake. */
function Probe() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid="location">{pathname}</output>
      <button type="button" onClick={() => navigate(-1)}>
        Tilbake
      </button>
    </>
  );
}

function renderApp(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <App />
      </AuthProvider>
      <Probe />
    </MemoryRouter>,
  );
}

function location(): string {
  return screen.getByTestId("location").textContent ?? "";
}

function menu(name: string) {
  fireEvent.click(screen.getByRole("link", { name }));
}

function showPreviousBox(): HTMLInputElement | null {
  return screen.queryByRole("checkbox", {
    name: "Vis verdier fra forrige kjøring",
  }) as HTMLInputElement | null;
}

describe("R5: rutene i App", () => {
  it.each([
    ["/", "Velkommen"],
    ["/forslag", "Bestillingsforslag og meldinger"],
    ["/mrp", "MRP-tabell"],
    ["/mrp/PLT-900", "MRP-tabell"],
    ["/bom", "BOM-tre"],
    ["/plan", "MPS og lager"],
    ["/finnes-ikke", "Fant ikke siden"],
    ["/mrp/PLT-900/mer", "Fant ikke siden"],
  ])("%s gir siden «%s»", async (path, title) => {
    stubApi({});
    renderApp(path);
    expect(
      await screen.findByRole("heading", { level: 1, name: title }),
    ).toBeTruthy();
    expect(location()).toBe(path);
  });

  it("/logg-inn uten innlogging gir innloggingssiden", async () => {
    stubApi({}, () => json(401, { detail: "Ikke innlogget" }));
    renderApp("/logg-inn");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Logg inn" }),
    ).toBeTruthy();
  });
});

describe("FR-15, FR-17: én rute for /mrp (vedtak 6)", () => {
  /**
   * B etter A på `/mrp/PLT-900`: «Kjør MRP» gir en ny kjøring med endringer, så bekreftelsen
   * står, og boksen «Vis verdier fra forrige kjøring» slås på.
   */
  async function openWithBoxOn() {
    const latest: MrpRun = withChanges(scenarioBRun(2), "A-B");
    const calls = stubApi({
      [LATEST]: () => json(200, latest),
      [PENDING]: () => json(200, { count: 0 }),
      [RUNS]: () => json(201, withChanges(scenarioBRun(3), "A-B")),
    });
    renderApp("/mrp/PLT-900");
    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    fireEvent.click(screen.getByRole("button", { name: "Kjør MRP" }));
    await screen.findByText(/^MRP er kjørt kl\. \d\d:\d\d\.$/);
    const box = showPreviousBox();
    if (!box) throw new Error("avkrysningsboksen mangler");
    fireEvent.click(box);
    expect(box.checked).toBe(true);
    return calls;
  }

  it("menyklikk fra en vare: RBE-000, boksen på, fokus på H1, bekreftelsen borte, ingen ny henting", async () => {
    const calls = await openWithBoxOn();
    const before = { ...calls };

    menu("MRP-tabell");

    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(location()).toBe("/mrp/RBE-000");
    expect(showPreviousBox()?.checked).toBe(true);
    await waitFor(() =>
      expect(document.activeElement).toBe(
        screen.getByRole("heading", { level: 1, name: "MRP-tabell" }),
      ),
    );
    expect(screen.queryByText(/^MRP er kjørt kl\./)).toBeNull();
    expect(calls[`GET ${LATEST}`]).toBe(before[`GET ${LATEST}`]);
    expect(calls[`GET ${PENDING}`]).toBe(before[`GET ${PENDING}`]);
  });

  it("Tilbake etter menyklikket: PLT-900 med boksen på", async () => {
    await openWithBoxOn();
    menu("MRP-tabell");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });

    fireEvent.click(screen.getByRole("button", { name: "Tilbake" }));

    await screen.findByRole("region", { name: "MRP-tabell for PLT-900" });
    expect(location()).toBe("/mrp/PLT-900");
    expect(showPreviousBox()?.checked).toBe(true);
  });

  it("bort fra /mrp og tilbake med menyen: boksen er av", async () => {
    await openWithBoxOn();
    menu("Bestillingsforslag og meldinger");
    await screen.findByRole("heading", {
      level: 1,
      name: "Bestillingsforslag og meldinger",
    });
    menu("MRP-tabell");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(showPreviousBox()?.checked).toBe(false);
  });

  it.each(["/mrp", "/mrp/"])(
    "%s uten kjøring: tom tilstand og ingen videresending",
    async (path) => {
      stubApi({
        [LATEST]: () => json(200, null),
        [PENDING]: () => json(200, { count: 0 }),
      });
      renderApp(path);
      await screen.findByText(/Ingen MRP-kjøring ennå\./);
      expect(location()).toBe(path);
    },
  );

  it("første kjøring på /mrp sender videre til RBE-000", async () => {
    stubApi({
      [LATEST]: () => json(200, scenarioARun(1)),
      [PENDING]: () => json(200, { count: 0 }),
    });
    renderApp("/mrp");
    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    expect(location()).toBe("/mrp/RBE-000");
  });
});
