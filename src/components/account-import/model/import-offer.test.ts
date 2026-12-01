import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { offerSummary } from "./offer-messages";
import { flush, template } from "./testing/fixtures";
import { ACCOUNT, BROWSER, createWorld, sessions, signedIn } from "./testing/offer-harness";

const HIDDEN = { open: false, step: null };
const OFFERED = { templates: [template("Local")], overrides: BROWSER.overrides };
const QUESTION = { open: true, step: { kind: "question", summary: offerSummary(OFFERED), importing: false, failure: null } };

describe("when to ask", () => {
  it("CA21/CT15: asks a registered user about the items missing from the account", async () => {
    const { offer } = await signedIn();
    expect(offer.getSnapshot()).toEqual(QUESTION);
  });

  it.each(["pending", "absent", "anonymous", "unconfirmed", "broken"] as const)("never asks with a %s session", async (kind) => {
    const { offer, load } = await signedIn(createWorld(), sessions[kind]);
    expect(offer.getSnapshot()).toEqual(HIDDEN);
    expect(load).not.toHaveBeenCalled();
  });

  it("shows nothing while the account data is loading", () => {
    const offer = createWorld().openPage();
    offer.setSession(sessions.ana);
    expect(offer.getSnapshot()).toEqual(HIDDEN);
  });

  it("CA23: shows nothing when the account data cannot be loaded", async () => {
    const world = createWorld();
    world.world.loadFails = true;
    const { offer } = await signedIn(world);
    expect(offer.getSnapshot()).toEqual(HIDDEN);
  });

  it("shows nothing when there is nothing to import", async () => {
    const world = createWorld();
    world.world.browser = ACCOUNT;
    const { offer } = await signedIn(world);
    expect(offer.getSnapshot()).toEqual(HIDDEN);
  });

  it("does not ask later about an item it saw in the account and the user then deleted", async () => {
    const world = createWorld();
    world.world.browser = ACCOUNT;
    await signedIn(world);
    world.world.account = { templates: [], overrides: {} };
    expect((await signedIn(world)).offer.getSnapshot()).toEqual(HIDDEN);
  });
});

describe("when the account is not even queried", () => {
  it("with nothing saved in this browser", async () => {
    const world = createWorld();
    world.world.browser = { templates: [], overrides: {} };
    const { offer, load } = await signedIn(world);
    expect(load).not.toHaveBeenCalled();
    expect(offer.getSnapshot()).toEqual(HIDDEN);
  });

  it("after a refusal, while another account is still queried", async () => {
    const world = createWorld();
    (await signedIn(world)).offer.decline();
    world.load.mockClear();
    await signedIn(world);
    expect(world.load).not.toHaveBeenCalled();
    await signedIn(world, sessions.bia);
    expect(world.load).toHaveBeenCalledTimes(1);
  });

  it("once every browser item is known to the account, until a new one appears", async () => {
    const world = createWorld();
    await (await signedIn(world)).offer.accept();
    world.load.mockClear();
    await signedIn(world);
    expect(world.load).not.toHaveBeenCalled();
    world.world.browser = { ...BROWSER, templates: [...BROWSER.templates, template("Novo")] };
    await signedIn(world);
    expect(world.load).toHaveBeenCalledTimes(1);
  });

  it("after the question was closed on this page", async () => {
    const { offer, load } = await signedIn();
    offer.dismiss();
    offer.setSession(sessions.absent);
    offer.setSession(sessions.ana);
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe("accepting", () => {
  it("CA21: copies only the offered items into the account asked, reloads it and reports", async () => {
    const { offer, port, onImported, world } = await signedIn();
    await offer.accept();
    expect(port.importTemplates).toHaveBeenCalledWith(OFFERED.templates, "u-ana");
    expect(port.importRules).toHaveBeenCalledWith(OFFERED.overrides, "u-ana");
    expect(onImported).toHaveBeenCalledTimes(1);
    expect(offer.getSnapshot()).toMatchObject({ open: true, step: { kind: "imported" } });
    expect(world.browser).toBe(BROWSER);
  });

  it("closes the report", async () => {
    const { offer } = await signedIn();
    await offer.accept();
    offer.dismiss();
    expect(offer.getSnapshot().open).toBe(false);
  });

  it("does not ask again about items deleted from the account, only about new browser items", async () => {
    const world = createWorld();
    const first = await signedIn(world);
    await first.offer.accept();
    world.world.account = { templates: [], overrides: {} };
    expect((await signedIn(world)).offer.getSnapshot()).toEqual(HIDDEN);
    world.world.browser = { ...BROWSER, templates: [...BROWSER.templates, template("Novo")] };
    const later = await signedIn(world);
    await later.offer.accept();
    expect(world.port.importTemplates).toHaveBeenLastCalledWith([template("Novo")], "u-ana");
    expect(world.port.importRules).toHaveBeenCalledTimes(1);
  });

  it("is busy while importing: repeated accept, decline and close do nothing", async () => {
    const { offer, port } = await signedIn();
    const running = offer.accept();
    expect(offer.getSnapshot()).toMatchObject({ open: true, step: { importing: true } });
    void offer.accept();
    offer.decline();
    offer.dismiss();
    expect(offer.getSnapshot()).toMatchObject({ open: true, step: { importing: true } });
    await running;
    expect(port.importTemplates).toHaveBeenCalledTimes(1);
  });

  it("CA23: a failure is shown, is not an answer and can be retried", async () => {
    const world = createWorld();
    const { offer, port, onImported } = await signedIn(world);
    port.importRules.mockResolvedValueOnce({ ok: false, reason: "unavailable" });
    await offer.accept();
    const failure = ptBR.accountImport.failures.generic;
    expect(offer.getSnapshot()).toMatchObject({ open: true, step: { kind: "question", importing: false, failure } });
    expect(onImported).toHaveBeenCalledTimes(1);
    expect((await signedIn(world)).offer.getSnapshot()).toEqual(QUESTION);
    await offer.accept();
    expect(offer.getSnapshot()).toMatchObject({ step: { kind: "imported" } });
  });
});

describe("reporting after a retry", () => {
  const texts = ptBR.accountImport;
  const unavailable = { ok: false, reason: "unavailable" } as const;
  const report = (message: string) => ({ open: true, step: { kind: "imported", message } });

  it("adds up what each attempt copied", async () => {
    const { offer, port } = await signedIn();
    port.importRules.mockResolvedValueOnce(unavailable);
    await offer.accept();
    port.importTemplates.mockResolvedValueOnce({ ok: true, data: 0 });
    await offer.accept();
    expect(offer.getSnapshot()).toEqual(report(texts.imported("1 template de CSV e 1 faixa personalizada")));
  });

  it("is neutral when a failed request may have copied items that cannot be counted", async () => {
    const { offer, port } = await signedIn();
    port.importTemplates.mockResolvedValueOnce(unavailable);
    await offer.accept();
    port.importTemplates.mockResolvedValueOnce({ ok: true, data: 0 });
    await offer.accept();
    expect(offer.getSnapshot()).toEqual(report(texts.importedAfterFailure));
  });

  it("does not carry the counts or the failure over to the next account", async () => {
    const { offer, port } = await signedIn();
    port.importRules.mockResolvedValueOnce(unavailable);
    await offer.accept();
    offer.setSession(sessions.bia);
    await flush();
    port.importTemplates.mockResolvedValueOnce({ ok: true, data: 0 });
    await offer.accept();
    expect(offer.getSnapshot()).toEqual(report(`${texts.imported("1 faixa personalizada")} ${texts.accountVersionKept}`));
  });
});

describe("refusing and closing", () => {
  it("CA21: a refusal copies nothing and is never asked again for that account in this browser", async () => {
    const world = createWorld();
    const { offer, port } = await signedIn(world);
    offer.decline();
    expect(offer.getSnapshot().open).toBe(false);
    expect(port.importTemplates).not.toHaveBeenCalled();
    expect(port.importRules).not.toHaveBeenCalled();
    world.world.browser = { ...BROWSER, templates: [...BROWSER.templates, template("Novo")] };
    expect((await signedIn(world)).offer.getSnapshot()).toEqual(HIDDEN);
    expect((await signedIn(world, sessions.bia)).offer.getSnapshot().open).toBe(true);
  });

  it("closing without answering hides it for this page only", async () => {
    const world = createWorld();
    const { offer } = await signedIn(world);
    offer.dismiss();
    expect(offer.getSnapshot().open).toBe(false);
    offer.setSession(sessions.absent);
    offer.setSession(sessions.ana);
    await flush();
    expect(offer.getSnapshot()).toEqual(HIDDEN);
    expect((await signedIn(world)).offer.getSnapshot()).toEqual(QUESTION);
  });

  it("ignores answers when nothing is being asked", async () => {
    const { offer, port, storage } = await signedIn(createWorld(), sessions.absent);
    await offer.accept();
    offer.decline();
    expect(port.importTemplates).not.toHaveBeenCalled();
    expect(storage.data.size).toBe(0);
  });
});

describe("account changes", () => {
  it.each(["absent", "anonymous"] as const)("CA08: closes when the session becomes %s", async (kind) => {
    const { offer } = await signedIn();
    offer.setSession(sessions[kind]);
    expect(offer.getSnapshot()).toEqual(HIDDEN);
  });

  it("asks the next account about its own missing items", async () => {
    const { offer, port } = await signedIn();
    offer.setSession(sessions.bia);
    expect(offer.getSnapshot()).toEqual(HIDDEN);
    await flush();
    await offer.accept();
    expect(port.importTemplates).toHaveBeenCalledWith(OFFERED.templates, "u-bia");
  });

  it("ignores the result of an import of the previous account, which is not recorded as answered", async () => {
    const world = createWorld();
    const { offer, port, onImported } = await signedIn(world);
    const running = offer.accept();
    offer.setSession(sessions.absent);
    await running;
    expect(offer.getSnapshot()).toEqual(HIDDEN);
    expect(port.importRules).not.toHaveBeenCalled();
    expect(onImported).not.toHaveBeenCalled();
    expect((await signedIn(world)).offer.getSnapshot()).toEqual(QUESTION);
  });

  it("an import of the previous account still running leaves the next account's question alone", async () => {
    const { offer, port, onImported } = await signedIn();
    let answer = () => {};
    port.importTemplates.mockImplementationOnce(() => new Promise((resolve) => (answer = () => resolve({ ok: true, data: 1 }))));
    const running = offer.accept();
    offer.setSession(sessions.bia);
    await flush();
    const question = offer.getSnapshot();
    expect(question).toEqual(QUESTION);
    answer();
    await running;
    expect(offer.getSnapshot()).toBe(question);
    expect(port.importRules).not.toHaveBeenCalled();
    expect(onImported).not.toHaveBeenCalled();
  });

  it("keeps the same snapshot while nothing changes", async () => {
    const { offer } = await signedIn();
    const before = offer.getSnapshot();
    offer.setSession(sessions.ana);
    expect(offer.getSnapshot()).toBe(before);
  });
});
