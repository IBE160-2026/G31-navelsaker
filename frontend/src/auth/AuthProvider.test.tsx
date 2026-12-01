// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { apiFetch } from "../api/client";
import { AuthProvider, useAuth } from "./AuthProvider";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** Alle verdier av `notice` som er rendret, i rekkefølge. */
let seen: string[] = [];
let logout: () => Promise<void>;

function Probe() {
  const auth = useAuth();
  logout = auth.logout;
  const value = `${auth.user?.username ?? "ingen"}/${auth.notice ?? "-"}`;
  if (seen.at(-1) !== value) seen.push(value);
  return <p data-testid="state">{value}</p>;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  seen = [];
});

describe("FR-1: utlogging i AuthProvider", () => {
  /*
   * `apiFetch` kaller handleren for 401 og kaster, og `logout` fanger feilen i samme oppgave,
   * så React rendrer bare sluttilstanden. For å se vakten `loggingOutRef` gir testen også et
   * annet kall 401 mens utloggingen venter på svar: uten vakten blir det «expired» da.
   */
  it("401 på utlogging gir utlogget uten meldingen om utløpt sesjon", async () => {
    let resolveLogout!: (response: Response) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (path: string) => {
        if (path === "/api/auth/me") return json(200, { username: "demo" });
        if (path === "/api/mrp-runs/latest") {
          return json(401, { detail: "Du er ikke logget inn." });
        }
        if (path === "/api/auth/logout") {
          return new Promise<Response>((resolve) => {
            resolveLogout = resolve;
          });
        }
        throw new Error(`uventet kall: ${path}`);
      }),
    );
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );
    expect((await screen.findByTestId("state")).textContent).toBe("demo/-");

    let done!: Promise<void>;
    await act(async () => {
      done = logout();
    });
    await act(async () => {
      await apiFetch("/api/mrp-runs/latest").catch(() => undefined);
    });
    expect(screen.getByTestId("state").textContent).toBe("demo/-");
    await act(async () => {
      resolveLogout(json(401, { detail: "Du er ikke logget inn." }));
      await done;
    });

    expect(screen.getByTestId("state").textContent).toBe("ingen/signed-out");
    expect(seen).toEqual(["demo/-", "ingen/signed-out"]);
  });
});
