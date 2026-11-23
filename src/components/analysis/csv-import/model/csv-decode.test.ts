import { describe, expect, it } from "vitest";
import { decodeCsvBytes } from "./csv-decode";
import { encodeLatin1, encodeUtf8 } from "./csv-fixtures";

describe("decodeCsvBytes", () => {
  it("decodes valid UTF-8", () => {
    expect(decodeCsvBytes(encodeUtf8("Fósforo;Alumínio"))).toBe("Fósforo;Alumínio");
  });

  it("CA21: falls back to ISO-8859-1 when bytes are not valid UTF-8", () => {
    const bytes = encodeLatin1("Fósforo;Matéria orgânica;Alumínio");
    expect(decodeCsvBytes(bytes)).toBe("Fósforo;Matéria orgânica;Alumínio");
  });

  it("CA21: strips a leading BOM", () => {
    const bytes = encodeUtf8("﻿Ponto;Argila");
    expect(decodeCsvBytes(bytes)).toBe("Ponto;Argila");
  });
});
