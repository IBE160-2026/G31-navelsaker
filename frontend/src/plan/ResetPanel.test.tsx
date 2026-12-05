// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { SERVER_ERROR_TEXT } from "../mrp/proposals";
import { stubDialog } from "./dialog.testutil";
import { RESET_DONE, ResetPanel } from "./ResetPanel";

const OPENER = "Tilbakestill til testdata …";

function json(status: number, body: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** Stubber `fetch` med ett svar på `POST /api/reset`, eller et løfte som venter. */
function stubReset(answer: () => Response | Promise<Response>) {
  const fetch = vi.fn(async () => answer());
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function renderPanel(disabled = false) {
  const onReset = vi.fn();
  render(<ResetPanel disabled={disabled} onReset={onReset} />);
  return onReset;
}

const opener = () => screen.getByRole("button", { name: OPENER });
const dialog = () => screen.queryByRole("dialog");

function open() {
  fireEvent.click(opener());
}

async function confirmReset() {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Tilbakestill" }));
  });
}

beforeAll(stubDialog);

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("FR-3, UX-DR18: dialogen", () => {
  it("åpnes med tittel og forklaring, og fokus står på «Avbryt»", () => {
    const fetch = stubReset(() => json(204, undefined));
    renderPanel();
    open();
    const shown = dialog();
    expect(shown).toHaveProperty("open", true);
    expect(shown?.getAttribute("aria-labelledby")).toBe("reset-dialog-title");
    expect(
      screen.getByRole("dialog", { name: "Tilbakestille til testdata?" }),
    ).toBe(shown);
    // Vedtak 6: mengde per er med i forklaringen.
    expect(shown?.textContent).toContain(
      "Alle endringer i hovedplan, lager, åpne ordre, mengde per og varedata går tapt",
    );
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Avbryt" }),
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it("«Avbryt» lukker uten kall og gir fokus til knappen", () => {
    const fetch = stubReset(() => json(204, undefined));
    renderPanel();
    open();
    fireEvent.click(screen.getByRole("button", { name: "Avbryt" }));
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(opener());
    expect(fetch).not.toHaveBeenCalled();
  });

  it("Esc (hendelsen cancel) lukker uten kall og gir fokus til knappen", () => {
    const fetch = stubReset(() => json(204, undefined));
    renderPanel();
    open();
    const cancel = new Event("cancel", { cancelable: true });
    fireEvent(dialog() as HTMLDialogElement, cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(opener());
    expect(fetch).not.toHaveBeenCalled();
  });

  it("knappen er låst når siden sier det (vedtak 3)", () => {
    renderPanel(true);
    expect(opener()).toHaveProperty("disabled", true);
  });
});

describe("FR-3, UX-DR17: tilbakestillingen", () => {
  it("«Tilbakestill» sender POST /api/reset, lukker, bekrefter og gir fokus til knappen", async () => {
    const fetch = stubReset(() => json(204, undefined));
    const onReset = renderPanel();
    open();
    await confirmReset();
    expect(fetch).toHaveBeenCalledOnce();
    const [path, init] = fetch.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(path).toBe("/api/reset");
    expect(init.method).toBe("POST");
    expect(dialog()).toBeNull();
    expect(onReset).toHaveBeenCalledOnce();
    expect(screen.getByText(RESET_DONE).closest("[aria-live]")).toHaveProperty(
      "ariaLive",
      "polite",
    );
    expect(document.activeElement).toBe(opener());
  });

  it("bekreftelsen forsvinner etter 5 sekunder", async () => {
    stubReset(() => json(204, undefined));
    vi.useFakeTimers();
    renderPanel();
    open();
    await confirmReset();
    expect(screen.getByText(RESET_DONE)).toBeDefined();
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.queryByText(RESET_DONE)).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText(RESET_DONE)).toBeNull();
  });

  it("mens kallet pågår: knappene er låst, og Esc gjør ingenting", async () => {
    let answer!: (response: Response) => void;
    const fetch = stubReset(
      () =>
        new Promise<Response>((done) => {
          answer = done;
        }),
    );
    const onReset = renderPanel();
    open();
    fireEvent.click(screen.getByRole("button", { name: "Tilbakestill" }));
    expect(screen.getByRole("button", { name: "Avbryt" })).toHaveProperty(
      "disabled",
      true,
    );
    expect(screen.getByRole("button", { name: "Tilbakestill" })).toHaveProperty(
      "disabled",
      true,
    );
    fireEvent(
      dialog() as HTMLDialogElement,
      new Event("cancel", { cancelable: true }),
    );
    expect(dialog()).not.toBeNull();
    await act(async () => answer(json(204, undefined)));
    expect(fetch).toHaveBeenCalledOnce();
    expect(onReset).toHaveBeenCalledOnce();
    expect(dialog()).toBeNull();
  });
});

describe("vedtak 4 og 5: feil ved tilbakestilling", () => {
  const FIXTURE_MISSING =
    "Fant ikke fasitfila C:/borte/input.json. Sjekk RBE_FIXTURE_PATH.";

  it.each([
    [
      "500 med detail",
      () => json(500, { detail: FIXTURE_MISSING }),
      FIXTURE_MISSING,
    ],
    [
      "500 uten JSON",
      () => new Response("Internal Server Error", { status: 500 }),
      SERVER_ERROR_TEXT,
    ],
    [
      "403",
      () => json(403, { detail: "Forespørselen kom fra en annen side." }),
      "Forespørselen kom fra en annen side.",
    ],
    [
      "nettverk",
      () => {
        throw new TypeError("Failed to fetch");
      },
      SERVER_ERROR_TEXT,
    ],
  ])(
    "%s: dialogen lukkes, feillinje i boksen og fokus til knappen",
    async (_, answer, text) => {
      stubReset(answer);
      const onReset = renderPanel();
      open();
      await confirmReset();
      expect(dialog()).toBeNull();
      expect(screen.getByRole("alert").textContent).toBe(text);
      expect(screen.queryByText(RESET_DONE)).toBeNull();
      expect(onReset).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(opener());
    },
  );

  it("401: ingen feillinje, fordi AuthProvider tar over", async () => {
    stubReset(() => json(401, { detail: "Du er ikke logget inn." }));
    const onReset = renderPanel();
    open();
    await confirmReset();
    expect(dialog()).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(onReset).not.toHaveBeenCalled();
  });

  it("feillinja forsvinner når dialogen åpnes igjen", async () => {
    stubReset(() => json(500, { detail: FIXTURE_MISSING }));
    renderPanel();
    open();
    await confirmReset();
    expect(screen.getByRole("alert")).toBeDefined();
    open();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
