// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, RequireAuth } from "../auth/AuthProvider";
import { scenarioARun } from "../mrp/scenarios.testdata";
import { MrpPage } from "../pages/MrpPage";
import { ProposalsPage } from "../pages/ProposalsPage";
import { AppLayout } from "./AppLayout";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/**
 * Rutene som i `App`, uten `renderWithRun`: kjørestatusen kommer bare fra `RunProvider` i
 * `AppLayout` (tiltak 16).
 */
function renderApp(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route path="forslag" element={<ProposalsPage />} />
              <Route path="mrp" element={<MrpPage />} />
              <Route path="mrp/:vare" element={<MrpPage />} />
            </Route>
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("Tiltak 16: RunProvider ligger i AppLayout", () => {
  it("sidene rendres i AppLayout, og «Kjører …» står etter sidebytte under en kjøring", async () => {
    let finish!: (response: Response) => void;
    const created = new Promise<Response>((resolve) => {
      finish = resolve;
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (path: string) => {
        if (path === "/api/auth/me") return json(200, { username: "demo" });
        if (path === "/api/pending-changes") return json(200, { count: 0 });
        if (path === "/api/mrp-runs/latest") return json(200, scenarioARun(1));
        if (path === "/api/mrp-runs") return created;
        throw new Error(`uventet kall: ${path}`);
      }),
    );
    renderApp("/forslag");
    await screen.findByRole("heading", { name: /^Meldinger/ });

    fireEvent.click(screen.getByRole("button", { name: "Kjør MRP" }));
    fireEvent.click(screen.getByRole("link", { name: "MRP-tabell" }));

    await screen.findByRole("region", { name: "MRP-tabell for RBE-000" });
    const button = screen.getByRole("button", { name: "Kjører …" });
    expect(button.getAttribute("aria-disabled")).toBe("true");

    await act(async () => finish(json(201, scenarioARun(2))));
    expect(
      await screen.findByText(/^MRP er kjørt kl\. \d\d:\d\d\.$/),
    ).toBeTruthy();
  });
});
