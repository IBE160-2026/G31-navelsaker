import { describe, expect, it } from "vitest";
import { ApiError, NetworkError } from "../api/client";
import { SERVER_ERROR_TEXT } from "../mrp/proposals";
import { intInput, saveErrors } from "./fields";

const FIELDS = ["week", "quantity"];

describe("FR-8: saveErrors", () => {
  it("401 gir ingen tekst, fordi AuthProvider sender til innlogging", () => {
    expect(
      saveErrors(new ApiError(401, "Du er ikke logget inn."), FIELDS),
    ).toEqual({ fields: {}, row: null });
  });

  it.each([
    [403, "Forespørselen kom fra en annen side."],
    [404, "Fant ikke MPS-linjen 7."],
  ])("%i gir teksten fra backend i raden", (status, detail) => {
    expect(saveErrors(new ApiError(status, detail), FIELDS)).toEqual({
      fields: {},
      row: detail,
    });
  });

  it.each([
    ["500", new ApiError(500, "Internal Server Error")],
    ["nettverksfeil", new NetworkError()],
  ])("%s gir standardteksten", (_, error) => {
    expect(saveErrors(error, FIELDS)).toEqual({
      fields: {},
      row: SERVER_ERROR_TEXT,
    });
  });

  it("422 fordeler feilene på feltene i raden og resten i raden", () => {
    const error = new ApiError(422, "", [
      { type: "value_error", loc: ["body", "week"], msg: "Uke." },
      { type: "value_error", loc: ["body", "week"], msg: "Uke igjen." },
      { type: "value_error", loc: ["body", "item"], msg: "Vare." },
      { type: "missing", loc: ["body"], msg: "Kropp." },
    ]);
    expect(saveErrors(error, FIELDS)).toEqual({
      fields: { week: "Uke." },
      row: "Uke igjen. Vare. Kropp.",
    });
  });
});

describe("FR-8: intInput", () => {
  it.each([
    ["14", 14],
    ["-1", -1],
    [" 3 ", 3],
    ["1,5", "1,5"],
    ["abc", "abc"],
    ["", ""],
    ["\u22121", "\u22121"],
  ])("«%s» sendes som %j", (value, expected) => {
    expect(intInput(value)).toEqual(expected);
  });
});
