import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { makeSample, makeState } from "./sampling-fixtures";
import { createSamplingSession, SYNC_DELAY_MS } from "./sampling-sync-session";
import type { SamplingSyncDeps } from "./sampling-sync-queue";
import { selectSample, type SamplesState } from "./samples-state";

const base = makeState([makeSample(1), makeSample(2)])!;
const farm = { id: "p1", name: "Farm" };
const formOf = (state: SamplesState, overrides = {}) => ({
  ...state.samples.find((sample) => sample.id === state.selectedId)!.values,
  ...overrides,
});
const snap = (state: SamplesState, values = formOf(state), averageMode = false) => ({ state, linked: null, values, averageMode });
const typed = (phosphorus: string) => snap(base, formOf(base, { phosphorus }));
const wait = () => vi.advanceTimersByTimeAsync(SYNC_DELAY_MS);

function setup(account: "registered" | "anonymous" | "loading" = "registered") {
  let created = 0;
  const save = vi.fn<SamplingSyncDeps["save"]>(async () => ({ ok: true, data: { id: `s${++created}` } }));
  const update = vi.fn<SamplingSyncDeps["update"]>(async () => ({ ok: true, data: undefined }));
  const onNotice = vi.fn();
  const onName = vi.fn();
  const session = createSamplingSession({ save, update, onNotice, onName });
  session.setAccount(account);
  const sentPhosphorus = () => update.mock.calls.map(([id, doc]) => [id, doc.samples[0]!.values.phosphorus]);
  return { session, save, update, onNotice, onName, sentPhosphorus };
}

/** A saved sampling already on the screen. */
async function opened() {
  const context = setup();
  context.session.open(base, null, { restoredId: "r1", name: "Saved" });
  return context;
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("creating", () => {
  it("CA07: a sampling built by hand is saved when it is born, with the generic name", async () => {
    const { session, save } = setup();
    session.createManual(base, null);
    await wait();
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]![0]).toMatchObject({ fileName: null, name: ptBR.csvImport.samples.defaultSamplingName });
    expect(session.currentId()).toBe("s1");
  });

  it("CA07: an imported one takes the file name", () => {
    const { session, save } = setup();
    session.open(base, farm, { fileName: "a.csv" });
    expect(save.mock.calls[0]![0]).toMatchObject({ fileName: "a.csv", name: "a.csv", propertyId: "p1" });
  });

  it("while the account loads it is held, and saved once with the latest edits", async () => {
    const { session, save } = setup("loading");
    session.createManual(base, null);
    session.track(typed("99"));
    await wait();
    expect(save).not.toHaveBeenCalled();
    session.setAccount("registered");
    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]![0].samples[0]!.values.phosphorus).toBe("99");
  });
});

describe("rewriting", () => {
  it("CA07: typed values still on the form are saved after a short delay, only the latest", async () => {
    const { session, update, sentPhosphorus } = await opened();
    session.track(typed("9"));
    await vi.advanceTimersByTimeAsync(SYNC_DELAY_MS - 1);
    session.track(typed("99"));
    await vi.advanceTimersByTimeAsync(SYNC_DELAY_MS - 1);
    expect(update).not.toHaveBeenCalled();
    await wait();
    expect(sentPhosphorus()).toEqual([["r1", "99"]]);
  });

  it("CA07: re-tracking the same content does not postpone the save", async () => {
    const { session, update } = await opened();
    session.track(typed("9"));
    await vi.advanceTimersByTimeAsync(SYNC_DELAY_MS - 1);
    session.track(typed("9"));
    await vi.advanceTimersByTimeAsync(1);
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("choosing a sample without changes, or another V% target, rewrites nothing", async () => {
    const { session, update } = await opened();
    const second = selectSample(base, "sample-2");
    session.track(snap(base, formOf(base, { targetBaseSaturation: "80" })));
    session.track(snap(second, formOf(second, { targetBaseSaturation: "80" })));
    await wait();
    expect(update).not.toHaveBeenCalled();
  });

  it("an edit undone before the delay ends sends nothing", async () => {
    const { session, update } = await opened();
    session.track(typed("9"));
    session.track(snap(base));
    await wait();
    expect(update).not.toHaveBeenCalled();
  });

  it("in the average mode the form is not a sample", async () => {
    const { session, update } = await opened();
    session.track(snap(base, formOf(base, { phosphorus: "50" }), true));
    await wait();
    expect(update).not.toHaveBeenCalled();
  });

  it.each([
    ["link", { ...snap(base), linked: farm }],
    ["sample list", snap(makeState([makeSample(1)])!)],
    ["sample name", snap(makeState([makeSample(1, { name: "North" }), makeSample(2)])!)],
  ])("CA07: a change of the %s rewrites the same sampling", async (_, snapshot) => {
    const { session, save, update } = await opened();
    session.track(snapshot);
    await wait();
    expect(update.mock.calls.map(([id]) => id)).toEqual(["r1"]);
    expect(save).not.toHaveBeenCalled();
  });
});

describe("leaving a sampling with a pending edit", () => {
  it("closing sends it at once and forgets the id", async () => {
    const { session, update, sentPhosphorus } = await opened();
    session.track(typed("99"));
    session.close();
    expect(sentPhosphorus()).toEqual([["r1", "99"]]);
    expect(session.currentId()).toBeNull();
    session.track(typed("1"));
    await wait();
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("opening another sends it to the previous one only", async () => {
    const { session, sentPhosphorus } = await opened();
    session.track(typed("99"));
    session.open(base, null, { restoredId: "r2", name: "Other" });
    await wait();
    expect(sentPhosphorus()).toEqual([["r1", "99"]]);
    expect(session.currentId()).toBe("r2");
  });

  it("an edit made while the previous is still being created is not lost", async () => {
    const { session, update, sentPhosphorus } = setup();
    session.createManual(base, null);
    session.track(typed("99"));
    session.close();
    await wait();
    expect(update).toHaveBeenCalledTimes(1);
    expect(sentPhosphorus()).toEqual([["s1", "99"]]);
  });

  it("flush sends it at once (hidden tab)", async () => {
    const { session, update } = await opened();
    session.track(typed("99"));
    session.flush();
    expect(update).toHaveBeenCalledTimes(1);
  });
});

describe("name", () => {
  it("CA08: renaming rewrites the sampling at once and publishes the name", async () => {
    const { session, update, onName } = await opened();
    expect(session.rename("  North  ")).toBe(true);
    expect(update.mock.calls[0]![1].name).toBe("North");
    expect(onName).toHaveBeenLastCalledWith("North");
  });

  it("CA08: an empty name is refused and the previous one stays", async () => {
    const { session, update, onName } = await opened();
    expect(session.rename("   ")).toBe(false);
    expect(onName).toHaveBeenLastCalledWith("Saved");
    expect(update).not.toHaveBeenCalled();
  });

  it("closing clears it", async () => {
    const { session, onName } = await opened();
    session.close();
    expect(onName).toHaveBeenLastCalledWith(null);
  });
});

describe("visitor", () => {
  it("CA13: nothing is ever sent, though the sampling can be named", async () => {
    const { session, save, update, onName } = setup("anonymous");
    session.createManual(base, null);
    session.track(typed("99"));
    session.rename("North");
    session.retry();
    session.close();
    await wait();
    expect(save).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(onName).toHaveBeenCalledWith("North");
  });

  it("CA13: leaving the account drops the pending edit", async () => {
    const { session, update } = await opened();
    session.track(typed("99"));
    session.setAccount("anonymous");
    await wait();
    expect(update).not.toHaveBeenCalled();
  });
});

describe("failures", () => {
  it("CA14: retry sends the latest version, including the pending edit, to the same sampling", async () => {
    const { session, update, onNotice, sentPhosphorus } = await opened();
    update.mockResolvedValueOnce({ ok: false, reason: "unavailable" });
    session.track(typed("1"));
    await wait();
    expect(onNotice).toHaveBeenLastCalledWith("failed");
    session.track(typed("2"));
    session.retry();
    expect(sentPhosphorus()).toEqual([["r1", "1"], ["r1", "2"]]);
  });

  it("CA14: a failed creation is retried once with the latest version", async () => {
    const { session, save } = setup();
    save.mockResolvedValueOnce({ ok: false, reason: "unavailable" });
    session.createManual(base, null);
    await wait();
    session.track(typed("2"));
    session.retry();
    expect(save).toHaveBeenCalledTimes(2);
    expect(save.mock.calls[1]![0].clientKey).toBe(save.mock.calls[0]![0].clientKey);
    expect(save.mock.calls[1]![0].samples[0]!.values.phosphorus).toBe("2");
  });

  it("CA11: a deleted sampling is reported with its own notice", async () => {
    const { session, update, onNotice } = await opened();
    update.mockResolvedValueOnce({ ok: false, reason: "notFound" });
    session.track(typed("1"));
    await wait();
    expect(onNotice).toHaveBeenLastCalledWith("not-found");
  });

  it("a late result of a closed sampling raises no notice", async () => {
    const { session, update, onNotice } = await opened();
    update.mockResolvedValueOnce({ ok: false, reason: "unavailable" });
    session.track(typed("1"));
    session.close();
    await wait();
    expect(onNotice).toHaveBeenLastCalledWith("reset");
  });
});
