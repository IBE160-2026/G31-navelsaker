// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Link, MemoryRouter, Route, Routes, useLocation } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// `navigation.ts` har tilstand på modulnivå, så hver test importerer modulene på nytt.
let PageTitle: typeof import("./PageTitle").PageTitle;
let rememberInitialLocation: typeof import("./navigation").rememberInitialLocation;
let KEEP_FOCUS: typeof import("./navigation").KEEP_FOCUS;

beforeEach(async () => {
  vi.resetModules();
  ({ PageTitle } = await import("./PageTitle"));
  ({ rememberInitialLocation, KEEP_FOCUS } = await import("./navigation"));
});

afterEach(() => {
  cleanup();
});

function Page({ title, to }: { title: string; to: string }) {
  return (
    <>
      <PageTitle title={title} />
      <Link to={to}>Gå videre</Link>
      <Link to={to} state={KEEP_FOCUS}>
        Velg uten fokus
      </Link>
    </>
  );
}

function ItemPage() {
  return (
    <PageTitle title="Side C" documentTitle="Side C: X-1 – Red Ball Express" />
  );
}

/** Som `App`: melder fra om første adresse. */
function TestApp() {
  rememberInitialLocation(useLocation().key);
  return (
    <Routes>
      <Route path="/a" element={<Page title="Side A" to="/b" />} />
      <Route path="/b" element={<Page title="Side B" to="/a" />} />
      <Route path="/c" element={<ItemPage />} />
    </Routes>
  );
}

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <TestApp />
    </MemoryRouter>,
  );
}

describe("NFR-6, UX-DR21: PageTitle", () => {
  it("tar ikke fokus ved første lasting, men setter dokumenttittelen", () => {
    renderAt("/a");
    const heading = screen.getByRole("heading", { name: "Side A" });
    expect(document.activeElement).not.toBe(heading);
    expect(document.activeElement).toBe(document.body);
    expect(document.title).toBe("Side A – Red Ball Express");
  });

  it("flytter fokus til H1 ved sidebytte, også tilbake til første side", () => {
    renderAt("/a");
    fireEvent.click(screen.getByRole("link", { name: "Gå videre" }));
    const second = screen.getByRole("heading", { name: "Side B" });
    expect(document.activeElement).toBe(second);
    expect(document.title).toBe("Side B – Red Ball Express");

    fireEvent.click(screen.getByRole("link", { name: "Gå videre" }));
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Side A" }),
    );
  });

  it("UX-DR21, story 3.4: KEEP_FOCUS i location.state flytter ikke fokus", () => {
    renderAt("/a");
    const link = screen.getByRole("link", { name: "Velg uten fokus" });
    link.focus();
    fireEvent.click(link);
    expect(screen.getByRole("heading", { name: "Side B" })).toBeTruthy();
    expect(document.activeElement).not.toBe(
      screen.getByRole("heading", { name: "Side B" }),
    );
    expect(document.title).toBe("Side B – Red Ball Express");

    fireEvent.click(screen.getByRole("link", { name: "Gå videre" }));
    expect(document.activeElement).toBe(
      screen.getByRole("heading", { name: "Side A" }),
    );
  });

  it("story 3.4: egen dokumenttittel i stedet for «{title} – Red Ball Express»", () => {
    renderAt("/c");
    expect(screen.getByRole("heading", { name: "Side C" })).toBeTruthy();
    expect(document.title).toBe("Side C: X-1 – Red Ball Express");
  });
});
