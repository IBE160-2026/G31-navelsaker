// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { scenarioARun } from "../mrp/scenarios.testdata";
import { HomePage } from "./HomePage";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function stubLatest(response: () => Promise<Response>) {
  vi.stubGlobal("fetch", vi.fn(response));
}

function statusLine(): HTMLElement {
  const line = document.querySelector<HTMLElement>(".status-line");
  if (!line) throw new Error("fant ikke statuslinjen");
  return line;
}

function renderHome() {
  render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("FR-16, UX-DR4: statuslinjen på startsiden", () => {
  it("viser ingenting før latest har svart, så tidspunktet og lenken, uten antall", async () => {
    let resolve!: (response: Response) => void;
    stubLatest(() => new Promise((done) => (resolve = done)));
    renderHome();
    expect(statusLine().textContent).toBe("");

    await act(async () => resolve(json(200, scenarioARun(1))));
    expect(statusLine().textContent).toMatch(
      /^Siste MRP-kjøring: i dag kl\. \d\d:\d\d\. Resultatet ligger under Bestillingsforslag og meldinger\.$/,
    );
    expect(
      screen
        .getByRole("link", { name: "Bestillingsforslag og meldinger" })
        .getAttribute("href"),
    ).toBe("/forslag");
    expect(screen.queryByRole("button", { name: "Kjør MRP" })).toBeNull();
  });

  it("uten kjøring: «Ingen MRP-kjøring ennå.»", async () => {
    stubLatest(async () => json(200, null));
    renderHome();
    await screen.findByText("Ingen MRP-kjøring ennå.");
  });

  it("ved feil: ingenting", async () => {
    stubLatest(async () => new Response("", { status: 502 }));
    renderHome();
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    await act(async () => {});
    expect(statusLine().textContent).toBe("");
  });

  it("latest gir 200 med index.html: ingenting, som ved feil (R3)", async () => {
    stubLatest(
      async () => new Response("<!doctype html><html></html>", { status: 200 }),
    );
    renderHome();
    await waitFor(() => expect(fetch).toHaveBeenCalled());
    await act(async () => {});
    expect(statusLine().textContent).toBe("");
  });
});
