import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { PROPERTIES_ROUTES } from "@/lib/properties-routes";
import { parseOrigin, postCreateDestination } from "./destination";

describe("parseOrigin", () => {
  it("CA15: recognises the import origin", () => {
    expect(parseOrigin("import")).toBe("import");
  });

  it("ignores anything else, including repeated parameters", () => {
    expect(parseOrigin(["import", "x"])).toBeUndefined();
    expect(parseOrigin("other")).toBeUndefined();
    expect(parseOrigin(undefined)).toBeUndefined();
  });
});

describe("postCreateDestination", () => {
  it("CA09: with a completion callback, hands over to it without navigating", () => {
    expect(postCreateDestination(undefined, true)).toEqual({ kind: "callback" });
  });

  it("CA09: the callback wins over the import origin", () => {
    expect(postCreateDestination("import", true)).toEqual({ kind: "callback" });
  });

  it("CA06: without an origin, goes to the list", () => {
    expect(postCreateDestination(undefined)).toEqual({ kind: "navigate", href: PROPERTIES_ROUTES.list });
  });

  it("CA15: from the import, shows the return message with a list link", () => {
    expect(postCreateDestination("import")).toEqual({
      kind: "message",
      message: ptBR.properties.form.returnFromImport,
      href: PROPERTIES_ROUTES.list,
    });
  });
});
