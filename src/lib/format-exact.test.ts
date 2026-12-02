import { describe, expect, it } from "vitest";
import { numberField } from "@/server/schemas/fields";
import { formatExact } from "./format-exact";

describe("formatExact", () => {
  it.each([
    [4, "4"],
    [87.5, "87,5"],
    [0, "0"],
    [-0, "0"],
    [-1.25, "-1,25"],
    [1234567.5, "1234567,5"],
    [1e-7, "0,0000001"],
    [-1.5e-7, "-0,00000015"],
    [1e21, "1000000000000000000000"],
    [1.25e22, "12500000000000000000000"],
  ])("CA14: writes %s as pt-BR text without grouping or exponent", (value, text) => {
    expect(formatExact(value)).toBe(text);
  });

  it.each([0.1 + 0.2, 1 / 3, 2.123456789012345, 0.00001234567, Number.MIN_VALUE, Number.MAX_VALUE, 123456789.12345679, 5e-324])(
    "CA14: %s parses back to exactly the same number",
    (value) => {
      expect(numberField().parse(formatExact(value))).toBe(value);
    },
  );
});
