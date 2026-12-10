/**
 * Testhjelper for sidetestene (tiltak 16): sidene får kjørestatusen fra `RunProvider`, som i
 * appen ligger i `AppLayout`. `renderWithRun` legger `ui` (vanligvis `<Routes>`) inne i
 * `MemoryRouter` og `RunProvider`, og `wrap` gir det samme rundt `ui` når testen eier
 * `MemoryRouter` selv, for eksempel bak `AuthProvider`.
 */
import { render } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { RunProvider } from "./RunProvider";

export function renderWithRun(ui: ReactNode, initialEntries: string[] = ["/"]) {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <RunProvider>{ui}</RunProvider>
    </MemoryRouter>,
  );
}
