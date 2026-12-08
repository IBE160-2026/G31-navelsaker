// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PendingLine, pendingText } from "./PendingLine";

const noop = () => {};

afterEach(cleanup);

describe("UX-DR16: linjen om ikke-kjørte endringer (story 4.6)", () => {
  it("entall ved 1 og flertall ellers", () => {
    expect(pendingText(1)).toBe(
      "Du har 1 endring som ikke er tatt med i MRP ennå.",
    );
    expect(pendingText(2)).toBe(
      "Du har 2 endringer som ikke er tatt med i MRP ennå.",
    );
  });

  it.each([0, null])("ingen linje ved %s", (count) => {
    const { container } = render(
      <PendingLine count={count} running={false} onRun={noop} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("den lille «Kjør MRP», beskrevet av teksten i linjen", () => {
    render(<PendingLine count={3} running={false} onRun={noop} />);
    const button = screen.getByRole("button", { name: "Kjør MRP" });
    expect(button.classList.contains("button-primary--small")).toBe(true);
    const description = document.getElementById(
      button.getAttribute("aria-describedby") ?? "",
    );
    expect(description?.textContent).toBe(pendingText(3));
  });

  it("viser «Kjører …» og er låst mens kjøringen pågår", () => {
    render(<PendingLine count={1} running onRun={noop} />);
    const button = screen.getByRole("button", { name: "Kjører …" });
    expect(button.getAttribute("aria-disabled")).toBe("true");
  });

  it("ligger ikke i en live-region (vedtak 7)", () => {
    render(<PendingLine count={1} running={false} onRun={noop} />);
    const line = document.querySelector(".pending-line");
    expect(line?.closest("[aria-live]")).toBeNull();
  });
});
