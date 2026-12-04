import { describe, expect, it } from "vitest";
import { loadAccountData, type AccountDataPort } from "./load-account-data";
import { template } from "./testing/fixtures";

const templates: AccountDataPort["listTemplates"] = async () => ({ ok: true, data: [template("Lab")] });
const bounds: AccountDataPort["getBounds"] = async () => ({ ok: true, data: { calcium: [1] } });
const failed = async () => ({ ok: false, reason: "unavailable" }) as const;

describe("loadAccountData", () => {
  it("joins the templates and the bounds of the account", async () => {
    const load = loadAccountData({ listTemplates: templates, getBounds: bounds });
    expect(await load()).toEqual({ ok: true, data: { templates: [template("Lab")], overrides: { calcium: [1] } } });
  });

  it.each([
    ["templates", { listTemplates: failed, getBounds: bounds }],
    ["bounds", { listTemplates: templates, getBounds: failed }],
  ])("CA23: fails as a whole when the %s cannot be loaded", async (_case, port) => {
    expect(await loadAccountData(port)()).toEqual({ ok: false, reason: "unavailable" });
  });
});
