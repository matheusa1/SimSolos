import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SavedSampling } from "@/server/sampling/get-sampling";
import type { SamplingDocument } from "@/server/sampling/types";
import { makeSample, makeState } from "./sampling-fixtures";
import { createQueueRegistry } from "./sampling-queue-registry";
import { createSamplingSession, SYNC_DELAY_MS, type SamplingSessionDeps } from "./sampling-sync-session";

const base = makeState([makeSample(1, { name: "  North " }), makeSample(2)])!;
const T0 = new Date("2026-12-01T10:00:00Z");
const LATER = new Date("2026-12-02T10:00:00Z");
const OK = { ok: true, data: { updatedAt: LATER } } as const;
const wait = () => vi.advanceTimersByTimeAsync(SYNC_DELAY_MS);
const lost = () => Promise.reject(new Error("response lost"));

/** What reading back gives: trimmed names, rows by position and reordered value keys (jsonb). */
function asSaved(document: SamplingDocument): SavedSampling {
  const samples = document.samples.map(({ values, ...sample }, position) => ({
    ...sample,
    position,
    name: sample.name.trim(),
    values: Object.fromEntries(Object.entries(values).reverse()),
  }));
  const meta = { id: "r1", fileName: null, propertyName: null, createdAt: T0, updatedAt: LATER };
  return { ...meta, name: document.name.trim(), propertyId: document.propertyId, samples };
}

function setup() {
  const registry = createQueueRegistry();
  const update = vi.fn<SamplingSessionDeps["update"]>(lost);
  const save = vi.fn<SamplingSessionDeps["save"]>(lost);
  const screen = () => {
    const session = createSamplingSession({ save, update, onNotice: vi.fn(), onName: vi.fn(), registry });
    session.setAccount("registered", "u1");
    return session;
  };
  return { update, screen };
}

async function type(session: ReturnType<ReturnType<typeof setup>["screen"]>, phosphorus: string) {
  const values = { ...base.samples[0]!.values, phosphorus };
  session.track({ state: base, linked: null, values, averageMode: false });
  await wait();
}

async function openAndType(context: ReturnType<typeof setup>) {
  const session = context.screen();
  session.open(base, null, { restoredId: "r1", name: "Saved", updatedAt: T0 });
  await type(session, "50");
  return session;
}

async function reopen(context: ReturnType<typeof setup>, server: SavedSampling) {
  const next = context.screen();
  const result = await next.reload("r1", async () => ({ ok: true, data: server }));
  if (result?.kind !== "restore") throw new Error("not restored");
  return { next, result, phosphorus: result.content.samples[0]!.values.phosphorus };
}

const sentDocument = (context: ReturnType<typeof setup>, call: number) => context.update.mock.calls[call]![1];

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("reopening after a response was lost", () => {
  it("keeps the pending copy and adopts the server time when the server holds what was sent", async () => {
    const context = setup();
    await openAndType(context);
    const { next, result, phosphorus } = await reopen(context, asSaved(sentDocument(context, 0)));
    expect(result).toMatchObject({ outdated: false, updatedAt: LATER });
    expect(phosphorus).toBe("50");
    context.update.mockResolvedValue(OK);
    next.open(base, null, { restoredId: "r1", name: "Saved", updatedAt: result.updatedAt });
    next.retry();
    await wait();
    expect(next.hasUnsaved()).toBe(false);
  });

  it("keeps what was typed after the write whose response was lost", async () => {
    const context = setup();
    const session = await openAndType(context);
    await type(session, "77");
    const { result, phosphorus } = await reopen(context, asSaved(sentDocument(context, 0)));
    expect(result.outdated).toBe(false);
    expect(phosphorus).toBe("77");
  });

  it("still drops the copy when the server holds something else", async () => {
    const context = setup();
    await openAndType(context);
    const other = asSaved(sentDocument(context, 0));
    const { result } = await reopen(context, { ...other, name: "Elsewhere" });
    expect(result.outdated).toBe(true);
  });

  it("does not take a write the server answered it refused as one of ours", async () => {
    const context = setup();
    context.update.mockResolvedValue({ ok: false, reason: "propertyNotFound" });
    await openAndType(context);
    const { result } = await reopen(context, asSaved(sentDocument(context, 0)));
    expect(result.outdated).toBe(true);
  });

  it("forgets earlier lost writes once a later one is confirmed", async () => {
    const context = setup();
    context.update.mockImplementationOnce(lost).mockResolvedValueOnce({ ok: true, data: { updatedAt: T0 } });
    const session = await openAndType(context);
    await type(session, "60");
    await type(session, "70");
    const { result } = await reopen(context, asSaved(sentDocument(context, 0)));
    expect(result.outdated).toBe(true);
  });

  it("still recognizes the first lost write after many failed ones", async () => {
    const context = setup();
    const session = await openAndType(context);
    for (let value = 0; value < 30; value += 1) await type(session, `${value}`);
    const { result, phosphorus } = await reopen(context, asSaved(sentDocument(context, 0)));
    expect(result.outdated).toBe(false);
    expect(phosphorus).toBe("29");
  });
});
