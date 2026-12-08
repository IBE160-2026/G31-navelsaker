// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { Item, MpsLine, ScheduledReceipt } from "../api/plan";
import { pendingStub, servePending } from "../mrp/pending.testutil";
import { SERVER_ERROR_TEXT } from "../mrp/proposals";
import { scenarioARun } from "../mrp/scenarios.testdata";
import { stubDialog } from "../plan/dialog.testutil";
import { RESET_DONE } from "../plan/ResetPanel";
import { PlanPage } from "./PlanPage";

type Call = { method: string; path: string; body: unknown };
type Override = (call: Call) => Response | undefined;

function json(status: number, body: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function invalid(...errors: [string, string][]): Response {
  return json(422, {
    detail: errors.map(([field, msg]) => ({
      type: "value_error",
      loc: ["body", field],
      msg,
    })),
  });
}

let pending = pendingStub();

/** Teller som backend (AD-6): +1 per vellykket lagring, 0 etter kjøring og tilbakestilling. */
function countRevision({ method, path }: Call, response: Response) {
  if (method === "GET" || !response.ok) return;
  if (path === "/api/mrp-runs" || path === "/api/reset") pending.count = 0;
  else pending.count++;
}

/**
 * Et lite API i minnet med hovedplan, åpne ordre og varer. Skrivende kall endrer tilstanden, så
 * hentingen etter lagring viser endringen. `override` kan svare på et kall i stedet.
 */
function fakeApi(
  options: {
    mps?: MpsLine[];
    receipts?: ScheduledReceipt[];
    override?: Override;
    /** Venter med å svare på et kall til løftet er innfridd. */
    delay?: (call: Call) => Promise<void> | undefined;
  } = {},
) {
  const items: Item[] = [
    item("GIR-220", "Gir og propellanlegg", 1),
    item("MOT-210", "Hovedmotor (import)", 0),
    { ...item("RBE-000", "Testfartøy", 0), level_zero: true },
  ];
  let mps: MpsLine[] = options.mps ?? [
    { id: 1, item: "RBE-000", week: 12, quantity: 1, hull_no: 1 },
    { id: 2, item: "RBE-000", week: 16, quantity: 1, hull_no: 2 },
  ];
  let receipts: ScheduledReceipt[] = options.receipts ?? [
    {
      id: 1,
      item: "MOT-210",
      week: 7,
      quantity: 1,
      note: "Bekreftet",
    },
  ];
  let nextId = 10;
  const calls: Call[] = [];
  pending = pendingStub();

  function handle({ method, path, body }: Call): Response {
    const [, , resource, id] = path.split("/");
    const values = body as Record<string, never>;
    if (path === "/api/mrp-runs/latest") return json(200, null);
    if (resource === "items") {
      if (method === "GET") return json(200, items);
      const found = items.find((row) => row.id === decodeURIComponent(id));
      if (!found) return json(404, { detail: "Fant ikke varen." });
      found.on_hand = values.on_hand;
      return json(200, found);
    }
    const isMps = resource === "mps-lines";
    const rows: { id: number }[] = isMps ? mps : receipts;
    if (method === "GET") return json(200, rows);
    if (method === "POST") {
      const row = { id: nextId++, ...values };
      if (isMps) mps = [...mps, row as MpsLine];
      else receipts = [...receipts, row as ScheduledReceipt];
      return json(201, row);
    }
    const index = rows.findIndex((row) => row.id === Number(id));
    if (index < 0) return json(404, { detail: `Fant ikke ${id}.` });
    if (method === "DELETE") {
      if (isMps) mps = mps.filter((row) => row.id !== Number(id));
      else receipts = receipts.filter((row) => row.id !== Number(id));
      return json(204, undefined);
    }
    const row = { id: Number(id), ...values };
    if (isMps)
      mps = mps.map((old) => (old.id === row.id ? (row as MpsLine) : old));
    else
      receipts = receipts.map((old) =>
        old.id === row.id ? (row as ScheduledReceipt) : old,
      );
    return json(200, row);
  }

  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init?: RequestInit) => {
      const served = servePending(path, pending);
      if (served) return served;
      const call = {
        method: init?.method ?? "GET",
        path,
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      };
      calls.push(call);
      await options.delay?.(call);
      const response = options.override?.(call) ?? handle(call);
      countRevision(call, response);
      return response;
    }),
  );
  /** De skrivende kallene, med metode, sti og kropp. */
  const writes = () => calls.filter((call) => call.method !== "GET");
  return { calls, writes };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

function item(id: string, name: string, onHand: number): Item {
  return {
    id,
    name,
    source: "make",
    unit: "stk",
    on_hand: onHand,
    lead_time_weeks: 2,
    lot_rule: "L4L",
    lot_quantity: null,
    level_zero: false,
  };
}

async function renderPage() {
  render(
    <MemoryRouter initialEntries={["/plan"]}>
      <Routes>
        <Route path="/plan" element={<PlanPage />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByRole("heading", { name: /Hovedplan \(MPS\)/ });
}

function section(name: RegExp): HTMLElement {
  return screen.getByRole("region", { name });
}

const mpsSection = () => section(/Hovedplan/);
const receiptsSection = () => section(/Åpne ordre/);
const itemsSection = () => section(/Lagerbeholdning/);

function rowOf(
  text: string,
  scope: () => HTMLElement = () => document.body,
): HTMLElement {
  const cell = within(scope()).getByText(text, { selector: "td, td *" });
  const row = cell.closest("tr");
  if (!row) throw new Error(`fant ikke raden for ${text}`);
  return row;
}

function field(label: string): HTMLInputElement {
  return screen.getByLabelText(label) as HTMLInputElement;
}

function type(label: string, value: string) {
  fireEvent.change(field(label), { target: { value } });
}

async function press(label: string, key: "Enter" | "Escape") {
  await act(async () => {
    fireEvent.keyDown(field(label), { key });
  });
}

function button(scope: HTMLElement, name: string): HTMLButtonElement {
  return within(scope).getByRole("button", { name });
}

const RESET_OPENER = "Tilbakestill til testdata …";

beforeAll(stubDialog);

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("FR-5–FR-7: /plan", () => {
  it("viser hovedplan, åpne ordre og lagerbeholdning under hverandre med «Kjør MRP»", async () => {
    fakeApi();
    await renderPage();
    const headings = screen
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(headings).toEqual([
      "Hovedplan (MPS) · RBE-000 Testfartøy",
      "Åpne ordre",
      "Lagerbeholdning · ved start av uke 1",
      "Testdata",
    ]);
    expect(screen.getByRole("button", { name: "Kjør MRP" })).toBeTruthy();
    expect(rowOf("Byggenr. 2").textContent).toContain("u16");
    expect(rowOf("Hovedmotor (import)", receiptsSection).textContent).toContain(
      "u7",
    );
    expect(document.title).toBe("MPS og lager – Red Ball Express");
  });

  it("FR-5: Enter lagrer byggenr. 2 med hele raden, viser «✓ Lagret.» og gir fokus til «Endre»", async () => {
    const api = fakeApi();
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 2"), "Endre"));
    expect(document.activeElement).toBe(field("Leveringsuke for byggenr. 2"));
    type("Leveringsuke for byggenr. 2", "14");
    await press("Leveringsuke for byggenr. 2", "Enter");

    expect(api.writes()).toEqual([
      {
        method: "PUT",
        path: "/api/mps-lines/2",
        body: { item: "RBE-000", hull_no: 2, week: 14, quantity: 1 },
      },
    ]);
    expect(within(mpsSection()).getByText("✓ Lagret.")).toBeTruthy();
    expect(rowOf("Byggenr. 2").textContent).toContain("u14");
    expect(document.activeElement).toBe(button(rowOf("Byggenr. 2"), "Endre"));
  });

  it("FR-7: PUT for en åpen ordre sender notatet som er lagret (vedtak 2)", async () => {
    const api = fakeApi();
    await renderPage();
    fireEvent.click(
      button(rowOf("Hovedmotor (import)", receiptsSection), "Endre"),
    );
    type("Antall for MOT-210", "2");
    await act(async () => {
      fireEvent.click(button(receiptsSection(), "Lagre"));
    });
    expect(api.writes()).toEqual([
      {
        method: "PUT",
        path: "/api/scheduled-receipts/1",
        body: { item: "MOT-210", week: 7, quantity: 2, note: "Bekreftet" },
      },
    ]);
    expect(within(receiptsSection()).getByText("✓ Lagret.")).toBeTruthy();
  });

  it("FR-6: lager for GIR-220 til 0 sender PATCH med on_hand", async () => {
    const api = fakeApi();
    await renderPage();
    fireEvent.click(button(rowOf("Gir og propellanlegg"), "Endre"));
    type("Beholdning for GIR-220", "0");
    await press("Beholdning for GIR-220", "Enter");
    expect(api.writes()).toEqual([
      { method: "PATCH", path: "/api/items/GIR-220", body: { on_hand: 0 } },
    ]);
    expect(within(itemsSection()).getByText("✓ Lagret.")).toBeTruthy();
  });

  it("FR-5: ny MPS-linje får byggenummer høyeste + 1 og varen på nivå 0 (vedtak 1)", async () => {
    const api = fakeApi();
    await renderPage();
    fireEvent.click(button(mpsSection(), "+ Legg til byggenummer"));
    expect(field("Byggenummer for ny linje").value).toBe("3");
    expect(document.activeElement).toBe(field("Byggenummer for ny linje"));
    type("Leveringsuke for ny linje", "15");
    await press("Leveringsuke for ny linje", "Enter");
    expect(api.writes()).toEqual([
      {
        method: "POST",
        path: "/api/mps-lines",
        body: { item: "RBE-000", hull_no: 3, week: 15, quantity: 1 },
      },
    ]);
    expect(document.activeElement).toBe(button(rowOf("Byggenr. 3"), "Endre"));
  });

  it("FR-7: ny åpen ordre sender valgt vare og tomt notat", async () => {
    const api = fakeApi();
    await renderPage();
    fireEvent.click(button(receiptsSection(), "+ Legg til åpen ordre"));
    fireEvent.change(field("Vare for ny åpen ordre"), {
      target: { value: "GIR-220" },
    });
    type("Mottak for ny åpen ordre", "5");
    type("Antall for ny åpen ordre", "2");
    await press("Antall for ny åpen ordre", "Enter");
    expect(api.writes()).toEqual([
      {
        method: "POST",
        path: "/api/scheduled-receipts",
        body: { item: "GIR-220", week: 5, quantity: 2, note: "" },
      },
    ]);
  });

  it("Esc avbryter uten kall og gir fokus til «Endre»", async () => {
    const api = fakeApi();
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 2"), "Endre"));
    type("Leveringsuke for byggenr. 2", "3");
    await press("Leveringsuke for byggenr. 2", "Escape");
    expect(api.writes()).toEqual([]);
    expect(rowOf("Byggenr. 2").textContent).toContain("u16");
    expect(document.activeElement).toBe(button(rowOf("Byggenr. 2"), "Endre"));
  });

  it("«Avbryt» på en rad som finnes: ingen kall, opprinnelig verdi og fokus til «Endre»", async () => {
    const api = fakeApi();
    await renderPage();
    fireEvent.click(button(rowOf("Gir og propellanlegg"), "Endre"));
    type("Beholdning for GIR-220", "7");
    fireEvent.click(button(itemsSection(), "Avbryt"));
    expect(api.writes()).toEqual([]);
    const row = rowOf("Gir og propellanlegg");
    expect(row.textContent).toContain("1");
    expect(row.textContent).not.toContain("7");
    expect(document.activeElement).toBe(button(row, "Endre"));
  });

  it("mens raden lagrer: Esc og «Avbryt» gjør ingenting, og dobbel Enter gir ett kall", async () => {
    const pending = deferred<void>();
    const api = fakeApi({
      delay: ({ method }) => (method === "PUT" ? pending.promise : undefined),
    });
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 2"), "Endre"));
    type("Leveringsuke for byggenr. 2", "14");
    await press("Leveringsuke for byggenr. 2", "Enter");
    await press("Leveringsuke for byggenr. 2", "Enter");
    await press("Leveringsuke for byggenr. 2", "Escape");
    fireEvent.click(button(mpsSection(), "Avbryt"));
    expect(field("Leveringsuke for byggenr. 2").value).toBe("14");
    await act(async () => pending.resolve());
    await waitFor(() =>
      expect(within(mpsSection()).getByText("✓ Lagret.")).toBeTruthy(),
    );
    expect(api.writes().filter((call) => call.method === "PUT")).toHaveLength(
      1,
    );
    expect(rowOf("Byggenr. 2").textContent).toContain("u14");
  });

  it("varene i visningen lenker til MRP-tabellen", async () => {
    fakeApi();
    await renderPage();
    const link = within(
      rowOf("Hovedmotor (import)", receiptsSection),
    ).getByRole("link");
    expect(link.getAttribute("href")).toBe("/mrp/MOT-210");
    expect(
      within(rowOf("Gir og propellanlegg", itemsSection))
        .getByRole("link")
        .getAttribute("href"),
    ).toBe("/mrp/GIR-220");
  });

  it("en avbrutt ny rad forsvinner, og fokus går til «+ Legg til …»", async () => {
    fakeApi({ receipts: [] });
    await renderPage();
    const add = button(receiptsSection(), "+ Legg til åpen ordre");
    fireEvent.click(add);
    fireEvent.click(button(receiptsSection(), "Avbryt"));
    expect(
      within(receiptsSection()).getByText("Ingen åpne ordre."),
    ).toBeTruthy();
    expect(document.activeElement).toBe(add);
  });

  it("bare én rad om gangen: de andre knappene er låst", async () => {
    fakeApi();
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 2"), "Endre"));
    expect(button(rowOf("Byggenr. 1"), "Endre").disabled).toBe(true);
    expect(button(rowOf("Byggenr. 1"), "Slett").disabled).toBe(true);
    expect(button(rowOf("Gir og propellanlegg"), "Endre").disabled).toBe(true);
    expect(button(mpsSection(), "+ Legg til byggenummer").disabled).toBe(true);
    expect(button(receiptsSection(), "+ Legg til åpen ordre").disabled).toBe(
      true,
    );
    // Vedtak 3 i story 4.3: tilbakestillingen er også låst.
    expect(button(section(/Testdata/), RESET_OPENER).disabled).toBe(true);
  });

  it("også under bekreftelse av sletting er tilbakestillingen låst (vedtak 3 i 4.3)", async () => {
    fakeApi();
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 2"), "Slett"));
    expect(button(section(/Testdata/), RESET_OPENER).disabled).toBe(true);
  });
});

describe("FR-8, UX-DR15: feil ved lagring", () => {
  it("lager −1: meldingen står under feltet med aria, og fokus går til feltet", async () => {
    const api = fakeApi({
      override: ({ method }) =>
        method === "PATCH"
          ? invalid(["on_hand", "Lagerbeholdningen kan ikke være negativ."])
          : undefined,
    });
    await renderPage();
    fireEvent.click(button(rowOf("Gir og propellanlegg"), "Endre"));
    type("Beholdning for GIR-220", "-1");
    button(itemsSection(), "Lagre").focus();
    await act(async () => {
      fireEvent.click(button(itemsSection(), "Lagre"));
    });

    const input = field("Beholdning for GIR-220");
    const message = screen.getByText(
      "Lagerbeholdningen kan ikke være negativ.",
    );
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(message.id);
    expect(input.closest("td")?.contains(message)).toBe(true);
    expect(input.value).toBe("-1");
    expect(document.activeElement).toBe(input);
    expect(api.writes()[0].body).toEqual({ on_hand: -1 });
    expect(within(itemsSection()).queryByText("✓ Lagret.")).toBeNull();
  });

  it("flere feil: én melding per felt, og fokus til første felt med feil", async () => {
    fakeApi({
      override: ({ method }) =>
        method === "PUT"
          ? invalid(
              ["week", "Uke må være mellom 1 og 16."],
              ["quantity", "Antall må være minst 1."],
            )
          : undefined,
    });
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 2"), "Endre"));
    type("Leveringsuke for byggenr. 2", "0");
    type("Antall for byggenr. 2", "0");
    field("Antall for byggenr. 2").focus();
    await press("Antall for byggenr. 2", "Enter");
    expect(screen.getByText("Uke må være mellom 1 og 16.")).toBeTruthy();
    expect(screen.getByText("Antall må være minst 1.")).toBeTruthy();
    expect(document.activeElement).toBe(field("Leveringsuke for byggenr. 2"));
  });

  it.each(["1,5", "abc", ""])(
    "ikke heltall: «%s» sendes som tekst, så backend avgjør",
    async (value) => {
      const api = fakeApi({
        override: ({ method }) =>
          method === "PUT"
            ? invalid(["week", "Må være et heltall."])
            : undefined,
      });
      await renderPage();
      fireEvent.click(button(rowOf("Byggenr. 2"), "Endre"));
      type("Leveringsuke for byggenr. 2", value);
      await press("Leveringsuke for byggenr. 2", "Enter");
      expect(api.writes()[0].body).toMatchObject({ week: value });
      expect(screen.getByText("Må være et heltall.")).toBeTruthy();
    },
  );

  it("feil på et felt som ikke er i raden står i feillinja, og fokus går til første felt", async () => {
    fakeApi({
      override: ({ method }) =>
        method === "POST"
          ? invalid(["item", "Hovedplanen kan bare gjelde RBE-000."])
          : undefined,
    });
    await renderPage();
    fireEvent.click(button(mpsSection(), "+ Legg til byggenummer"));
    type("Leveringsuke for ny linje", "10");
    field("Leveringsuke for ny linje").focus();
    await press("Leveringsuke for ny linje", "Enter");
    const message = screen.getByRole("alert");
    expect(message.textContent).toBe("Hovedplanen kan bare gjelde RBE-000.");
    const first = field("Byggenummer for ny linje");
    expect(first.getAttribute("aria-describedby")).toBe(message.id);
    expect(document.activeElement).toBe(first);
  });

  it("henting som feiler etter lagring: lagret, feillinje øverst og ingen ny POST", async () => {
    let posted = false;
    const api = fakeApi({
      receipts: [],
      override: ({ method, path }) => {
        if (method === "POST") posted = true;
        return posted && method === "GET" && path === "/api/scheduled-receipts"
          ? json(500, {})
          : undefined;
      },
    });
    await renderPage();
    fireEvent.click(button(receiptsSection(), "+ Legg til åpen ordre"));
    type("Mottak for ny åpen ordre", "5");
    type("Antall for ny åpen ordre", "2");
    await press("Antall for ny åpen ordre", "Enter");
    expect(within(receiptsSection()).getByText("✓ Lagret.")).toBeTruthy();
    expect(screen.queryByLabelText("Mottak for ny åpen ordre")).toBeNull();
    expect(screen.getByRole("button", { name: "Prøv igjen" })).toBeTruthy();
    expect(api.writes()).toHaveLength(1);
  });

  it("duplikat byggenummer står under byggenummeret i en ny rad", async () => {
    fakeApi({
      override: ({ method }) =>
        method === "POST"
          ? invalid(["hull_no", "Byggenr. 2 finnes allerede."])
          : undefined,
    });
    await renderPage();
    fireEvent.click(button(mpsSection(), "+ Legg til byggenummer"));
    type("Byggenummer for ny linje", "2");
    type("Leveringsuke for ny linje", "10");
    await press("Leveringsuke for ny linje", "Enter");
    const input = field("Byggenummer for ny linje");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(input);
  });

  it.each([
    [
      "404",
      () => json(404, { detail: "Fant ikke MPS-linjen 2." }),
      "Fant ikke MPS-linjen 2.",
    ],
    [
      "500",
      () => json(500, { detail: "Internal Server Error" }),
      SERVER_ERROR_TEXT,
    ],
  ])(
    "%s: feillinje i raden, verdiene beholdes og fokus går til første felt",
    async (_, reply, text) => {
      fakeApi({
        override: ({ method }) => (method === "PUT" ? reply() : undefined),
      });
      await renderPage();
      fireEvent.click(button(rowOf("Byggenr. 2"), "Endre"));
      type("Antall for byggenr. 2", "4");
      field("Antall for byggenr. 2").focus();
      await press("Antall for byggenr. 2", "Enter");
      const message = screen.getByText(text);
      expect(field("Antall for byggenr. 2").value).toBe("4");
      expect(document.activeElement).toBe(field("Leveringsuke for byggenr. 2"));
      expect(
        field("Leveringsuke for byggenr. 2").getAttribute("aria-describedby"),
      ).toBe(message.id);
    },
  );

  it("nettverksfeil gir standardteksten i raden", async () => {
    fakeApi({
      override: ({ method }) => {
        if (method === "PUT") throw new TypeError("Failed to fetch");
        return undefined;
      },
    });
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 2"), "Endre"));
    type("Antall for byggenr. 2", "4");
    await press("Antall for byggenr. 2", "Enter");
    expect(screen.getByText(SERVER_ERROR_TEXT)).toBeTruthy();
    expect(field("Antall for byggenr. 2").value).toBe("4");
    expect(document.activeElement).toBe(field("Leveringsuke for byggenr. 2"));
  });
});

describe("FR-5, FR-7: sletting", () => {
  it("«Slett» gir bekreftelse i raden med fokus på «Nei», og «Nei» gir fokus til «Slett»", async () => {
    const api = fakeApi();
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 2"), "Slett"));
    expect(rowOf("Byggenr. 2").textContent).toContain("Slette byggenr. 2?");
    expect(document.activeElement).toBe(button(rowOf("Byggenr. 2"), "Nei"));
    fireEvent.click(button(rowOf("Byggenr. 2"), "Nei"));
    expect(api.writes()).toEqual([]);
    expect(document.activeElement).toBe(button(rowOf("Byggenr. 2"), "Slett"));
  });

  it("Esc fra «Ja» avbryter slettingen", async () => {
    const api = fakeApi();
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 2"), "Slett"));
    fireEvent.keyDown(button(rowOf("Byggenr. 2"), "Ja"), { key: "Escape" });
    expect(api.writes()).toEqual([]);
    expect(document.activeElement).toBe(button(rowOf("Byggenr. 2"), "Slett"));
  });

  it("«Ja» sletter, viser «✓ Slettet.» og gir fokus til «+ Legg til …» (vedtak 3)", async () => {
    const api = fakeApi();
    await renderPage();
    fireEvent.click(
      button(rowOf("Hovedmotor (import)", receiptsSection), "Slett"),
    );
    expect(rowOf("Hovedmotor (import)", receiptsSection).textContent).toContain(
      "Slette åpen ordre for MOT-210 i u7?",
    );
    await act(async () => {
      fireEvent.click(
        button(rowOf("Hovedmotor (import)", receiptsSection), "Ja"),
      );
    });
    expect(api.writes()).toEqual([
      { method: "DELETE", path: "/api/scheduled-receipts/1", body: undefined },
    ]);
    expect(
      within(receiptsSection()).getByText("Ingen åpne ordre."),
    ).toBeTruthy();
    expect(within(receiptsSection()).getByText("✓ Slettet.")).toBeTruthy();
    expect(document.activeElement).toBe(
      button(receiptsSection(), "+ Legg til åpen ordre"),
    );
  });

  it("feil ved sletting står i raden, og bekreftelsen blir stående", async () => {
    fakeApi({
      override: ({ method }) =>
        method === "DELETE"
          ? json(404, { detail: "Fant ikke MPS-linjen 2." })
          : undefined,
    });
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 2"), "Slett"));
    await act(async () => {
      fireEvent.click(button(rowOf("Byggenr. 2"), "Ja"));
    });
    expect(screen.getByRole("alert").textContent).toBe(
      "Fant ikke MPS-linjen 2.",
    );
    expect(button(rowOf("Byggenr. 2"), "Nei")).toBeTruthy();
  });
});

describe("tomme tilstander og henting", () => {
  it("tom hovedplan og ingen åpne ordre viser tekstene fra EXPERIENCE.md", async () => {
    fakeApi({ mps: [], receipts: [] });
    await renderPage();
    expect(
      within(mpsSection()).getByText(
        "Ingen byggenummer i planen. MRP gir da ingen behov.",
      ),
    ).toBeTruthy();
    expect(
      within(receiptsSection()).getByText("Ingen åpne ordre."),
    ).toBeTruthy();
    fireEvent.click(button(mpsSection(), "+ Legg til byggenummer"));
    expect(field("Byggenummer for ny linje").value).toBe("1");
  });

  it("henting som feiler gir feillinje med «Prøv igjen»", async () => {
    let fail = true;
    fakeApi({
      override: ({ path }) =>
        fail && path === "/api/items" ? json(500, {}) : undefined,
    });
    render(
      <MemoryRouter initialEntries={["/plan"]}>
        <PlanPage />
      </MemoryRouter>,
    );
    await screen.findByText(SERVER_ERROR_TEXT);
    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Prøv igjen" }));
    await screen.findByRole("heading", { name: /Hovedplan \(MPS\)/ });
  });
});

describe("UX-DR17: bekreftelsen", () => {
  it("forsvinner etter 5 sekunder", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fakeApi();
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 2"), "Endre"));
    await press("Leveringsuke for byggenr. 2", "Enter");
    expect(within(mpsSection()).getByText("✓ Lagret.")).toBeTruthy();
    await act(async () => {
      vi.advanceTimersByTime(4900);
    });
    expect(within(mpsSection()).queryByText("✓ Lagret.")).toBeTruthy();
    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    await waitFor(() =>
      expect(within(mpsSection()).queryByText("✓ Lagret.")).toBeNull(),
    );
  });

  it("en ny bekreftelse starter tiden på nytt", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fakeApi();
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 2"), "Endre"));
    await press("Leveringsuke for byggenr. 2", "Enter");
    await act(async () => {
      vi.advanceTimersByTime(4000);
    });
    fireEvent.click(button(rowOf("Byggenr. 1"), "Endre"));
    await press("Leveringsuke for byggenr. 1", "Enter");
    await act(async () => {
      vi.advanceTimersByTime(4000);
    });
    expect(within(mpsSection()).queryByText("✓ Lagret.")).toBeTruthy();
    await act(async () => {
      vi.advanceTimersByTime(1100);
    });
    await waitFor(() =>
      expect(within(mpsSection()).queryByText("✓ Lagret.")).toBeNull(),
    );
  });
});

describe("FR-3: tilbakestilling på /plan (story 4.3)", () => {
  it("henter tabellene og siste kjøring på nytt, og «MRP er kjørt kl. …» forsvinner", async () => {
    let reset = false;
    const changed: MpsLine = {
      id: 1,
      item: "RBE-000",
      week: 4,
      quantity: 1,
      hull_no: 1,
    };
    const seeded: MpsLine[] = [
      { id: 1, item: "RBE-000", week: 12, quantity: 1, hull_no: 1 },
      { id: 2, item: "RBE-000", week: 16, quantity: 1, hull_no: 2 },
    ];
    const { calls } = fakeApi({
      mps: [changed],
      override: ({ method, path }) => {
        if (path === "/api/mrp-runs/latest") {
          return json(200, reset ? null : scenarioARun(1));
        }
        if (method === "POST" && path === "/api/mrp-runs") {
          return json(201, scenarioARun(2));
        }
        if (method === "POST" && path === "/api/reset") {
          reset = true;
          return json(204, undefined);
        }
        if (reset && path === "/api/mps-lines") return json(200, seeded);
        return undefined;
      },
    });
    await renderPage();
    expect(screen.getByText(/^Siste kjøring:/)).toBeDefined();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Kjør MRP" }));
    });
    expect(screen.getByText(/^MRP er kjørt kl\./)).toBeDefined();
    expect(rowOf("Byggenr. 1").textContent).toContain("u4");

    fireEvent.click(screen.getByRole("button", { name: RESET_OPENER }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Tilbakestill" }));
    });

    await waitFor(() =>
      expect(rowOf("Byggenr. 2").textContent).toContain("u16"),
    );
    expect(rowOf("Byggenr. 1").textContent).toContain("u12");
    expect(screen.queryByText(/^Siste kjøring:/)).toBeNull();
    expect(screen.queryByText(/^MRP er kjørt kl\./)).toBeNull();
    expect(screen.getByText(RESET_DONE)).toBeDefined();
    const after = calls.slice(
      calls.findIndex((call) => call.path === "/api/reset") + 1,
    );
    expect(after.map((call) => call.path).sort()).toEqual([
      "/api/items",
      "/api/mps-lines",
      "/api/mrp-runs/latest",
      "/api/scheduled-receipts",
    ]);
  });
});

describe("UX-DR16: linjen om ikke-kjørte endringer på /plan (story 4.6)", () => {
  const LINE = /som ikke er tatt med i MRP ennå\./;
  const line = () => document.querySelector<HTMLElement>(".pending-line");

  it("vises etter en lagring, teller opp, og «Kjør MRP» i linjen fjerner den med bekreftelsen øverst", async () => {
    fakeApi({
      override: ({ method, path }) =>
        method === "POST" && path === "/api/mrp-runs"
          ? json(201, scenarioARun(1))
          : undefined,
    });
    await renderPage();
    expect(line()).toBeNull();

    fireEvent.click(button(rowOf("Byggenr. 2"), "Endre"));
    type("Leveringsuke for byggenr. 2", "14");
    await press("Leveringsuke for byggenr. 2", "Enter");
    await screen.findByText(
      "Du har 1 endring som ikke er tatt med i MRP ennå.",
    );

    fireEvent.click(button(rowOf("Byggenr. 1"), "Endre"));
    type("Leveringsuke for byggenr. 1", "11");
    await press("Leveringsuke for byggenr. 1", "Enter");
    await screen.findByText(
      "Du har 2 endringer som ikke er tatt med i MRP ennå.",
    );

    const small = button(line() as HTMLElement, "Kjør MRP");
    small.focus();
    await act(async () => {
      fireEvent.click(small);
    });
    await waitFor(() => expect(line()).toBeNull());
    expect(screen.getByText(/^MRP er kjørt kl\./)).toBeTruthy();
    expect(screen.getByText(/^Siste kjøring:/)).toBeTruthy();
    // R2, vedtak 5 i tiltak 19: fokus til «Kjør MRP» øverst, ikke til `body`.
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Kjør MRP" }),
    );
  });

  it("står ved feil på kjøringen fra linjen, med feillinjen øverst", async () => {
    fakeApi({
      override: ({ method, path }) =>
        method === "POST" && path === "/api/mrp-runs"
          ? json(500, { detail: "Intern feil" })
          : undefined,
    });
    pending.count = 2;
    await renderPage();
    await screen.findByText(LINE);
    const small = button(line() as HTMLElement, "Kjør MRP");
    small.focus();
    await act(async () => {
      fireEvent.click(small);
    });
    expect(screen.getByText(SERVER_ERROR_TEXT)).toBeTruthy();
    expect(line()?.textContent).toContain("2 endringer");
    expect(document.activeElement).toBe(small);
  });

  it("vises etter sletting av en rad", async () => {
    fakeApi();
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 2"), "Slett"));
    await act(async () => {
      fireEvent.click(button(rowOf("Byggenr. 2"), "Ja"));
    });
    await screen.findByText(
      "Du har 1 endring som ikke er tatt med i MRP ennå.",
    );
  });

  it("de to «Kjør MRP» deler én vakt: trykk øverst og så i linjen gir ett kall", async () => {
    const created = deferred<void>();
    const api = fakeApi({
      delay: ({ method, path }) =>
        method === "POST" && path === "/api/mrp-runs"
          ? created.promise
          : undefined,
      override: ({ method, path }) =>
        method === "POST" && path === "/api/mrp-runs"
          ? json(201, scenarioARun(1))
          : undefined,
    });
    pending.count = 1;
    await renderPage();
    await screen.findByText(LINE);
    const [top, small] = screen.getAllByRole("button", { name: "Kjør MRP" });
    fireEvent.click(top);
    fireEvent.click(small);
    expect(
      screen
        .getAllByRole("button", { name: "Kjører …" })
        .map((b) => b.getAttribute("aria-disabled")),
    ).toEqual(["true", "true"]);
    await act(async () => created.resolve());
    expect(api.writes()).toEqual([
      { method: "POST", path: "/api/mrp-runs", body: undefined },
    ]);
    await waitFor(() => expect(line()).toBeNull());
  });

  it("forsvinner etter tilbakestilling", async () => {
    fakeApi({
      override: ({ method, path }) =>
        method === "POST" && path === "/api/reset"
          ? json(204, undefined)
          : undefined,
    });
    pending.count = 3;
    await renderPage();
    await screen.findByText(LINE);
    fireEvent.click(screen.getByRole("button", { name: RESET_OPENER }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Tilbakestill" }));
    });
    await waitFor(() => expect(line()).toBeNull());
  });

  it("vises ikke når hentingen av antallet feiler, og ingen feilmelding (vedtak 5)", async () => {
    fakeApi();
    pending.count = 2;
    pending.fail = true;
    await renderPage();
    await waitFor(() => expect(pending.fetches).toBe(1));
    expect(line()).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.querySelector(".error-banner")).toBeNull();
  });
});

describe("R1: tilbakestilling og kjøring (vedtak 3 i tiltak 19)", () => {
  const isRun = ({ method, path }: Call) =>
    method === "POST" && path === "/api/mrp-runs";

  it.each([
    ["lykkes", 201],
    ["feiler", 500],
  ])(
    "tilbakestillingen er låst mens kjøringen pågår, og låses opp når den %s",
    async (_, status) => {
      const created = deferred<void>();
      fakeApi({
        delay: (call) => (isRun(call) ? created.promise : undefined),
        override: (call) =>
          isRun(call)
            ? status === 201
              ? json(201, scenarioARun(1))
              : json(500, { detail: "Intern feil" })
            : undefined,
      });
      await renderPage();
      const opener = screen.getByRole("button", { name: RESET_OPENER });
      expect(opener.hasAttribute("disabled")).toBe(false);
      fireEvent.click(screen.getByRole("button", { name: "Kjør MRP" }));
      expect(opener.hasAttribute("disabled")).toBe(true);
      await act(async () => created.resolve());
      expect(opener.hasAttribute("disabled")).toBe(false);
    },
  );

  it("etter tilbakestilling gir to raske trykk på «Kjør MRP» ett kall, og bekreftelsen fra før er borte", async () => {
    const created = deferred<void>();
    let runs = 0;
    const api = fakeApi({
      delay: (call) =>
        isRun(call) && runs === 1 ? created.promise : undefined,
      override: (call) => {
        if (isRun(call)) return json(201, scenarioARun(++runs));
        if (call.method === "POST" && call.path === "/api/reset")
          return json(204, undefined);
        return undefined;
      },
    });
    await renderPage();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Kjør MRP" }));
    });
    expect(screen.getByText(/^MRP er kjørt kl\./)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: RESET_OPENER }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Tilbakestill" }));
    });
    await screen.findByText(RESET_DONE);
    expect(screen.queryByText(/^MRP er kjørt kl\./)).toBeNull();
    const runCalls = () =>
      api.writes().filter((call) => call.path === "/api/mrp-runs").length;
    const before = runCalls();
    const top = screen.getByRole("button", { name: "Kjør MRP" });
    fireEvent.click(top);
    fireEvent.click(top);
    await act(async () => created.resolve());
    expect(runCalls() - before).toBe(1);
  });

  it("feillinjen fra en kjøring som feilet, er borte etter tilbakestilling", async () => {
    fakeApi({
      override: (call) => {
        if (isRun(call)) return json(500, { detail: "Intern feil" });
        if (call.method === "POST" && call.path === "/api/reset")
          return json(204, undefined);
        return undefined;
      },
    });
    await renderPage();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Kjør MRP" }));
    });
    expect(screen.getByText(SERVER_ERROR_TEXT)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: RESET_OPENER }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Tilbakestill" }));
    });
    await screen.findByText(RESET_DONE);
    expect(screen.queryByText(SERVER_ERROR_TEXT)).toBeNull();
  });
});

describe("R4: bare svar på siste henting av en tabell brukes (vedtak 4 i tiltak 19)", () => {
  const isGet =
    (path: string) =>
    ({ method, path: called }: Call) =>
      method === "GET" && called === path;
  const isMpsGet = isGet("/api/mps-lines");
  const isReceiptsGet = isGet("/api/scheduled-receipts");

  /**
   * Andre henting av hovedplanen feiler, så «Prøv igjen» vises. Tredje er «Prøv igjen», som
   * venter til `retried` innfris og svarer `retriedMps`. «Prøv igjen» henter de åpne ordrene
   * med mottak i uke 9, så det synes om de blir vist.
   */
  function retryAnsweringLate(retriedMps: () => Response) {
    const retried = deferred<void>();
    // Nummeret på hver henting, satt når kallet kommer, før det venter.
    const numbers = new Map<Call, number>();
    let mpsGets = 0;
    let receiptsGets = 0;
    fakeApi({
      delay: (call) => {
        if (isMpsGet(call)) numbers.set(call, ++mpsGets);
        if (isReceiptsGet(call)) numbers.set(call, ++receiptsGets);
        return isMpsGet(call) && numbers.get(call) === 3
          ? retried.promise
          : undefined;
      },
      override: (call) => {
        const number = numbers.get(call);
        if (isReceiptsGet(call) && number === 2)
          return json(200, [
            { id: 1, item: "MOT-210", week: 9, quantity: 1, note: "Bekreftet" },
          ] satisfies ScheduledReceipt[]);
        if (!isMpsGet(call)) return undefined;
        if (number === 2) return json(500, { detail: "Intern feil" });
        if (number === 3) return retriedMps();
        return undefined;
      },
    });
    return retried;
  }

  async function retryThenSave() {
    await renderPage();
    fireEvent.click(button(rowOf("Byggenr. 1"), "Endre"));
    type("Leveringsuke for byggenr. 1", "11");
    await press("Leveringsuke for byggenr. 1", "Enter");
    fireEvent.click(await screen.findByRole("button", { name: "Prøv igjen" }));
    fireEvent.click(button(rowOf("Byggenr. 2"), "Endre"));
    type("Leveringsuke for byggenr. 2", "14");
    await press("Leveringsuke for byggenr. 2", "Enter");
    await waitFor(() =>
      expect(rowOf("Byggenr. 2").textContent).toContain("u14"),
    );
  }

  function expectSavedPlanAndRetriedReceipts() {
    expect(rowOf("Byggenr. 1").textContent).toContain("u11");
    expect(rowOf("Byggenr. 2").textContent).toContain("u14");
    expect(rowOf("MOT-210", receiptsSection).textContent).toContain("u9");
    expect(screen.queryByText(SERVER_ERROR_TEXT)).toBeNull();
  }

  it("«Prøv igjen» som svarer etter en lagring, overskriver ikke hovedplanen, men viser de andre tabellene", async () => {
    const retried = retryAnsweringLate(() =>
      json(200, [
        { id: 1, item: "RBE-000", week: 12, quantity: 1, hull_no: 1 },
        { id: 2, item: "RBE-000", week: 16, quantity: 1, hull_no: 2 },
      ] satisfies MpsLine[]),
    );
    await retryThenSave();
    await act(async () => retried.resolve());
    expectSavedPlanAndRetriedReceipts();
  });

  it("feiler hovedplanen i en «Prøv igjen» som er forkastet, vises ingen feillinje", async () => {
    const retried = retryAnsweringLate(() =>
      json(500, { detail: "Intern feil" }),
    );
    await retryThenSave();
    await act(async () => retried.resolve());
    expectSavedPlanAndRetriedReceipts();
  });
});
