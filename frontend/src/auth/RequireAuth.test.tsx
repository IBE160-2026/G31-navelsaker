// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LoginPage } from "../pages/LoginPage";
import { AuthProvider, RequireAuth, useAuth } from "./AuthProvider";

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** `me` svarer med `meStatus`, innlogging gir demo, og utlogging gir 204. */
function stubAuth(meStatus: 200 | 401) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string) => {
      if (path === "/api/auth/me") {
        return meStatus === 200
          ? json(200, { username: "demo" })
          : json(401, { detail: "Du er ikke logget inn." });
      }
      if (path === "/api/auth/login") return json(200, { username: "demo" });
      if (path === "/api/auth/logout")
        return new Response(null, { status: 204 });
      throw new Error(`uventet kall: ${path}`);
    }),
  );
}

/** Viser adressen siden står på, og har en knapp for å logge ut. */
function Probe() {
  const { pathname, search, hash } = useLocation();
  const { logout } = useAuth();
  return (
    <>
      <p data-testid="where">{`${pathname}${search}${hash}`}</p>
      <button type="button" onClick={() => void logout()}>
        Logg ut
      </button>
    </>
  );
}

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/logg-inn" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route path="*" element={<Probe />} />
          </Route>
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  );
}

async function logIn() {
  await screen.findByRole("heading", { name: "Logg inn" });
  fireEvent.change(screen.getByLabelText("Brukernavn"), {
    target: { value: "demo" },
  });
  fireEvent.change(screen.getByLabelText("Passord"), {
    target: { value: "hemmelig" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Logg inn" }));
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("FR-1, NFR-6: RequireAuth", () => {
  it("en dyp lenke med ? og # huskes gjennom innloggingen", async () => {
    stubAuth(401);
    renderAt("/mrp/PLT-900?uke=3#tabell");
    await logIn();
    expect((await screen.findByTestId("where")).textContent).toBe(
      "/mrp/PLT-900?uke=3#tabell",
    );
  });

  it("etter egen utlogging huskes ingen adresse, så ny innlogging går til /", async () => {
    stubAuth(200);
    renderAt("/forslag?x=1#y");
    expect((await screen.findByTestId("where")).textContent).toBe(
      "/forslag?x=1#y",
    );

    fireEvent.click(screen.getByRole("button", { name: "Logg ut" }));
    await logIn();
    expect((await screen.findByTestId("where")).textContent).toBe("/");
  });
});
