import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { fieldMessages } from "./error-messages";

const { errors } = ptBR.properties.form;

describe("fieldMessages", () => {
  it("CA08: maps each field's first code to its message", () => {
    const messages = fieldMessages({ name: ["name.duplicate"], polygon: ["polygon.selfIntersecting"] });
    expect(messages).toEqual({ name: errors["name.duplicate"], polygon: errors["polygon.selfIntersecting"] });
  });

  it("the root error becomes the form message", () => {
    expect(fieldMessages({ "": ["input.invalid"] })).toEqual({ form: errors["input.invalid"] });
  });

  it("an unknown code falls back to the generic message", () => {
    const unknown = fieldMessages({ notes: ["notes.weird" as "notes.tooLong"] });
    expect(unknown).toEqual({ notes: errors.unknown });
  });

  it("an empty list yields no message", () => {
    expect(fieldMessages({ name: [] })).toEqual({});
  });
});
