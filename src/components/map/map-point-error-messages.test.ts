import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { toMapPointErrorMessages } from "./map-point-error-messages";

const t = ptBR.common.map;

describe("toMapPointErrorMessages", () => {
  it("CA13: maps every missing field to its required message", () => {
    expect(toMapPointErrorMessages({ name: "required", x: "required", y: "required" })).toEqual({
      name: t.nameRequired,
      x: t.longitudeRequired,
      y: t.latitudeRequired,
    });
  });

  it("CA13: maps invalid coordinates to their range messages", () => {
    expect(toMapPointErrorMessages({ x: "invalid", y: "invalid" })).toEqual({
      x: t.longitudeInvalid,
      y: t.latitudeInvalid,
    });
  });

  it("CA13: returns no message for fields without errors", () => {
    expect(toMapPointErrorMessages({})).toStrictEqual({});
  });
});
