import { describe, expect, it } from "vitest";
import { z } from "zod";
import { numberField } from "./fields";
import { parseInput } from "./parse";

const schema = z.object({
  lime: z.object({ prnt: numberField({ min: 0, minInclusive: false }) }),
  products: z.array(z.object({ prnt: numberField({ min: 0, minInclusive: false }) })),
});

describe("parseInput", () => {
  it("should return the parsed data on success", () => {
    expect(parseInput(schema, { lime: { prnt: "85" }, products: [{ prnt: 90 }] })).toEqual({
      ok: true,
      data: { lime: { prnt: 85 }, products: [{ prnt: 90 }] },
    });
  });

  it("should key field errors by dot path", () => {
    expect(parseInput(schema, { lime: { prnt: "0" }, products: [{ prnt: 1 }, { prnt: "" }] })).toEqual({
      ok: false,
      fieldErrors: {
        "lime.prnt": ["Valor deve ser maior que 0"],
        "products.1.prnt": ["Campo obrigatório"],
      },
    });
  });

  it("should accumulate several messages for the same field", () => {
    const multi = z.object({ a: z.string() }).superRefine((_, ctx) => {
      ctx.addIssue({ code: "custom", path: ["a"], message: "um" });
      ctx.addIssue({ code: "custom", path: ["a"], message: "dois" });
    });
    expect(parseInput(multi, { a: "x" })).toEqual({ ok: false, fieldErrors: { a: ["um", "dois"] } });
  });

  it("should report a non-object input with a pt-BR message under the root key", () => {
    const result = parseInput(schema, null);
    expect(result).toEqual({ ok: false, fieldErrors: { "": ["Dados inválidos"] } });
  });
});
