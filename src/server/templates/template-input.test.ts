import { describe, expect, it } from "vitest";
import { AccountError } from "@/server/account/with-account";
import {
  MAX_HEADER_LENGTH,
  MAX_IMPORT_SIZE,
  MAX_TEMPLATE_NAME_LENGTH,
  parseImportInput,
  parseSaveInput,
  parseTemplateName,
} from "./template-input";

const mapping = { delimiter: ";", columns: { clayPercent: { header: "Argila", unit: "percent" } } };

function reason(run: () => unknown): string | undefined {
  try {
    run();
    return undefined;
  } catch (error) {
    return error instanceof AccountError ? error.reason : "other";
  }
}

describe("parseSaveInput", () => {
  it("accepts a well-formed payload, keeping the replace flag", () => {
    expect(parseSaveInput({ name: " Lab ", mapping, replace: true })).toEqual({ name: " Lab ", mapping, replace: true });
  });

  it("defaults replace to false when it is not exactly true", () => {
    expect(parseSaveInput({ name: "Lab", mapping, replace: "yes" }).replace).toBe(false);
  });

  it("lets an empty name through so the repository answers empty-name", () => {
    expect(parseSaveInput({ name: "  ", mapping }).name).toBe("  ");
  });

  it.each([
    ["a non-object payload", "x"],
    ["a non-string name", { name: 1, mapping }],
    ["an unknown delimiter", { name: "Lab", mapping: { ...mapping, delimiter: "|" } }],
    ["an unknown element", { name: "Lab", mapping: { delimiter: ";", columns: { foo: { header: "a", unit: "none" } } } }],
    ["a unit not allowed for the element", { name: "Lab", mapping: { delimiter: ";", columns: { phosphorus: { header: "P", unit: "percent" } } } }],
    ["a name over the limit", { name: "a".repeat(MAX_TEMPLATE_NAME_LENGTH + 1), mapping }],
    ["a header over the limit", { name: "Lab", mapping: { delimiter: ";", columns: { clayPercent: { header: "h".repeat(MAX_HEADER_LENGTH + 1), unit: "percent" } } } }],
  ])("rejects %s as invalid", (_case, raw) => {
    expect(reason(() => parseSaveInput(raw))).toBe("invalid");
  });

  it("accepts a name at the limit once trimmed", () => {
    const name = ` ${"a".repeat(MAX_TEMPLATE_NAME_LENGTH)} `;
    expect(parseSaveInput({ name, mapping }).name).toBe(name);
  });
});

describe("parseTemplateName", () => {
  it("returns a string name", () => {
    expect(parseTemplateName("Lab")).toBe("Lab");
  });

  it("rejects a non-string name as invalid", () => {
    expect(reason(() => parseTemplateName(null))).toBe("invalid");
  });
});

describe("parseImportInput", () => {
  it("CA21: keeps well-formed entries with trimmed names and ignores malformed ones", () => {
    const raw = [{ name: " Lab A ", mapping }, { name: "Bad", mapping: {} }, "junk", { name: "", mapping }];
    expect(parseImportInput(raw)).toEqual([{ name: "Lab A", mapping }]);
  });

  it("ignores entries over the length limits", () => {
    const longHeader = { delimiter: ";", columns: { clayPercent: { header: "h".repeat(MAX_HEADER_LENGTH + 1), unit: "percent" } } };
    const raw = [{ name: "a".repeat(MAX_TEMPLATE_NAME_LENGTH + 1), mapping }, { name: "Lab", mapping: longHeader }];
    expect(parseImportInput(raw)).toEqual([]);
  });

  it("keeps only the first entry of each name, ignoring case", () => {
    const raw = [{ name: "Lab", mapping }, { name: " LAB ", mapping: { ...mapping, delimiter: "," } }];
    expect(parseImportInput(raw)).toEqual([{ name: "Lab", mapping }]);
  });

  it("rejects a payload that is not an array", () => {
    expect(reason(() => parseImportInput({}))).toBe("invalid");
  });

  it("rejects an import larger than the limit", () => {
    const raw = Array.from({ length: MAX_IMPORT_SIZE + 1 }, (_, index) => ({ name: `Lab ${index}`, mapping }));
    expect(reason(() => parseImportInput(raw))).toBe("invalid");
  });
});
