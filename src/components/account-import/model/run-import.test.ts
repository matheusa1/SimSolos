import { describe, expect, it, vi } from "vitest";
import { MAX_IMPORT_SIZE } from "@/server/templates/template-input";
import type { ImportData } from "./importable-items";
import { runImport, type ImportPort } from "./run-import";
import { template } from "./testing/fixtures";

const many = (count: number) => Array.from({ length: count }, (_, index) => template(`T${index}`));

function fakePort(replaced: Partial<ImportPort> = {}) {
  const port = {
    importTemplates: vi.fn<ImportPort["importTemplates"]>(async (list) => ({ ok: true, data: list.length })),
    importRules: vi.fn<ImportPort["importRules"]>(async (bounds) => ({ ok: true, data: { added: Object.keys(bounds).length, overrides: {} } })),
  };
  return Object.assign(port, replaced);
}

const ONE_OF_EACH: ImportData = { templates: many(1), overrides: { calcium: [1] } };

const run = (port: ImportPort, data = ONE_OF_EACH, isCurrent = () => true) => runImport({ port, data, userId: "u1", isCurrent, timeoutMs: 30 });

describe("runImport", () => {
  it("CA21: sends templates and rules for the account asked and adds up what was copied", async () => {
    const port = fakePort();
    expect(await run(port)).toEqual({ ok: true, added: { templates: 1, rules: 1 } });
    expect(port.importTemplates).toHaveBeenCalledWith(many(1), "u1");
    expect(port.importRules).toHaveBeenCalledWith({ calcium: [1] }, "u1");
  });

  it("splits the templates into chunks the server accepts", async () => {
    const port = fakePort();
    const outcome = await run(port, { templates: many(MAX_IMPORT_SIZE * 2 + 1), overrides: {} });
    expect(outcome).toEqual({ ok: true, added: { templates: MAX_IMPORT_SIZE * 2 + 1, rules: 0 } });
    expect(port.importTemplates.mock.calls.map(([list]) => list.length)).toEqual([MAX_IMPORT_SIZE, MAX_IMPORT_SIZE, 1]);
    expect(port.importRules).not.toHaveBeenCalled();
  });

  it("calls nothing for the templates when there are only rules", async () => {
    const port = fakePort();
    await run(port, { templates: [], overrides: { calcium: [1] } });
    expect(port.importTemplates).not.toHaveBeenCalled();
  });

  it("stops at the first refusal and reports why", async () => {
    const port = fakePort({ importTemplates: vi.fn(async () => ({ ok: false, reason: "unauthenticated" }) as const) });
    expect(await run(port)).toEqual({ ok: false, reason: "unauthenticated", added: { templates: 0, rules: 0 } });
    expect(port.importRules).not.toHaveBeenCalled();
  });

  it("reports a failure of the rules with what was copied before it", async () => {
    const port = fakePort({ importRules: vi.fn(async () => ({ ok: false, reason: "unavailable" }) as const) });
    expect(await run(port)).toEqual({ ok: false, reason: "unavailable", added: { templates: 1, rules: 0 } });
  });

  it.each([
    ["throws", () => Promise.reject(new Error("network"))],
    ["never answers", () => new Promise<never>(() => undefined)],
  ])("CA23: treats a request that %s as unavailable", async (_case, importTemplates) => {
    expect(await run(fakePort({ importTemplates }))).toMatchObject({ ok: false, reason: "unavailable" });
  });

  it("sends nothing else once the account asked is no longer the current one", async () => {
    let current = true;
    const importTemplates = vi.fn<ImportPort["importTemplates"]>(async () => {
      current = false;
      return { ok: true, data: 1 };
    });
    const port = fakePort({ importTemplates });
    expect(await run(port, { templates: many(MAX_IMPORT_SIZE + 1), overrides: { calcium: [1] } }, () => current)).toBeNull();
    expect(importTemplates).toHaveBeenCalledTimes(1);
    expect(port.importRules).not.toHaveBeenCalled();
  });
});
