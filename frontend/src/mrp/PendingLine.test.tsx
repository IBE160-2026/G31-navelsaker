// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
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

  it("forsvinner linjen med fokus inne i seg, kalles onFocusLost (R2, vedtak 5 i tiltak 19)", () => {
    const onFocusLost = vi.fn();
    const { rerender } = render(
      <PendingLine
        count={1}
        running={false}
        onRun={noop}
        onFocusLost={onFocusLost}
      />,
    );
    screen.getByRole("button", { name: "Kjør MRP" }).focus();
    rerender(
      <PendingLine
        count={0}
        running={false}
        onRun={noop}
        onFocusLost={onFocusLost}
      />,
    );
    expect(onFocusLost).toHaveBeenCalledTimes(1);
  });

  it("forsvinner linjen mens fokus er et annet sted, kalles ikke onFocusLost", () => {
    const onFocusLost = vi.fn();
    const { rerender } = render(
      <>
        <button type="button">Annet</button>
        <PendingLine
          count={1}
          running={false}
          onRun={noop}
          onFocusLost={onFocusLost}
        />
      </>,
    );
    screen.getByRole("button", { name: "Annet" }).focus();
    rerender(
      <>
        <button type="button">Annet</button>
        <PendingLine
          count={null}
          running={false}
          onRun={noop}
          onFocusLost={onFocusLost}
        />
      </>,
    );
    expect(onFocusLost).not.toHaveBeenCalled();
  });
});
