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
      <PendingLine
        count={count}
        onStart={noop}
        onSuccess={noop}
        onError={noop}
      />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("den lille «Kjør MRP» i linjen", () => {
    render(
      <PendingLine count={3} onStart={noop} onSuccess={noop} onError={noop} />,
    );
    const button = screen.getByRole("button", { name: "Kjør MRP" });
    expect(button.className).toBe("button-primary button-primary--small");
  });
});
