import { describe, expect, it } from "vitest";
import { AccountError } from "@/server/account/with-account";
import { parseRuleBounds, parseRuleId } from "./validation";

function reasonOf(run: () => unknown): string | undefined {
  try {
    run();
    return undefined;
  } catch (error) {
    return error instanceof AccountError ? error.reason : "unexpected";
  }
}

describe("rule bounds validation", () => {
  it("accepts valid bounds of an editable rule, copying them", () => {
    const bounds = [2.5, 4.5];
    const parsed = parseRuleBounds("calcium", bounds);
    expect(parsed).toEqual({ ruleId: "calcium", bounds });
    expect(parsed.bounds).not.toBe(bounds);
  });

  it("accepts the default bounds (they mean restoring the rule)", () => {
    expect(parseRuleBounds("calcium", [2, 4])).toEqual({ ruleId: "calcium", bounds: [2, 4] });
  });

  it.each([
    ["an unknown rule", "retired-rule", [1, 2]],
    ["a fixed rule", "clay", [10, 20, 30]],
    ["a non-string rule id", 42, [1, 2]],
    ["bounds that are not a list", "calcium", "2.5,4.5"],
    ["bounds with non-numbers", "calcium", ["2.5", "4.5"]],
    ["the wrong number of bounds", "calcium", [2.5]],
    ["bounds out of order", "calcium", [4.5, 2.5]],
    ["bounds out of range", "base-saturation", [25, 50, 70, 101]],
    ["bounds with too many decimals", "calcium", [2.555, 4.5]],
    ["non-finite bounds", "calcium", [2.5, Number.POSITIVE_INFINITY]],
  ])("rejects %s as invalid", (_, ruleId, bounds) => {
    expect(reasonOf(() => parseRuleBounds(ruleId, bounds))).toBe("invalid");
  });

  it("accepts the id of an editable rule", () => {
    expect(parseRuleId("potassium")).toBe("potassium");
  });

  it.each([["retired-rule"], ["clay"], [null], [{ id: "calcium" }]])("rejects the rule id %j as invalid", (ruleId) => {
    expect(reasonOf(() => parseRuleId(ruleId))).toBe("invalid");
  });
});
