import { describe, expect, it } from "vitest";
import { MAX_HEADER_LENGTH, MAX_TEMPLATE_NAME_LENGTH } from "@/server/templates/template-input";
import { isEmptyData, keysInAccount, keysOf, offerOf, type ImportData } from "./importable-items";
import { NO_KEYS, template } from "./testing/fixtures";

const EMPTY: ImportData = { templates: [], overrides: {} };

describe("offerOf", () => {
  it("CA21/CT15: offers the templates and rules the account does not have, comparing names without case", () => {
    const browser = { templates: [template("comum"), template("Local")], overrides: { calcium: [2.5, 4.5], potassium: [1, 2] } };
    const account = { templates: [template(" Comum ")], overrides: { potassium: [3, 4] } };
    expect(offerOf(browser, account, NO_KEYS)).toEqual({ templates: [template("Local")], overrides: { calcium: [2.5, 4.5] } });
  });

  it("offers nothing when the account already has everything or the browser has nothing", () => {
    const data = { templates: [template("Lab")], overrides: { calcium: [2.5, 4.5] } };
    expect(isEmptyData(offerOf(data, data, NO_KEYS))).toBe(true);
    expect(isEmptyData(offerOf(EMPTY, EMPTY, NO_KEYS))).toBe(true);
  });

  it("does not offer what this account already knew, even if it is no longer in the account", () => {
    const browser = { templates: [template("Antigo"), template("Novo")], overrides: { calcium: [2.5, 4.5] } };
    const known = { templates: ["antigo"], rules: ["calcium"] };
    expect(offerOf(browser, EMPTY, known)).toEqual({ templates: [template("Novo")], overrides: {} });
  });

  it("leaves out the entries the server would ignore", () => {
    const longName = template("n".repeat(MAX_TEMPLATE_NAME_LENGTH + 1));
    const longHeader = template("Header", "h".repeat(MAX_HEADER_LENGTH + 1));
    const limit = template("n".repeat(MAX_TEMPLATE_NAME_LENGTH), "h".repeat(MAX_HEADER_LENGTH));
    const offer = offerOf({ templates: [longName, longHeader, limit], overrides: {} }, EMPTY, NO_KEYS);
    expect(offer.templates).toEqual([limit]);
  });
});

describe("keys", () => {
  it("identifies templates by their trimmed lowercase name and rules by id", () => {
    expect(keysOf({ templates: [template(" Lab A ")], overrides: { calcium: [1] } })).toEqual({ templates: ["lab a"], rules: ["calcium"] });
  });

  it("lists the browser items the account has", () => {
    const browser = { templates: [template("comum"), template("Local")], overrides: { calcium: [1], potassium: [2] } };
    const account = { templates: [template("Comum"), template("Other")], overrides: { potassium: [3] } };
    expect(keysInAccount(browser, account)).toEqual({ templates: ["comum"], rules: ["potassium"] });
  });
});
