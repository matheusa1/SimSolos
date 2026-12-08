import { describe, expect, it, vi } from "vitest";
import type { SavedSampling } from "@/server/sampling/get-sampling";
import { samplingPageState } from "./sampling-page-state";

const ID = "5c1f0a52-3d4e-4f6a-8b7c-9d0e1f2a3b4c";
const now = new Date("2026-12-01T10:00:00.000Z");

function savedSampling(changes: Partial<SavedSampling> = {}): SavedSampling {
  const sample = (position: number, status: "ok" | "incomplete") => ({
    position,
    clientId: `sample-${position}`,
    name: `A${position + 1}`,
    status,
    origin: "csv" as const,
    values: { clayPercent: "35" },
    calculated: [],
    location: { lng: -47, lat: -22 },
  });
  return {
    id: ID,
    name: "Talhão norte",
    fileName: "amostras.csv",
    propertyId: "prop-1",
    propertyName: "Fazenda",
    createdAt: now,
    updatedAt: now,
    samples: [sample(0, "ok"), sample(1, "incomplete")],
    ...changes,
  };
}

const loading = (saved: SavedSampling) => vi.fn(async () => ({ ok: true as const, data: saved }));

describe("samplingPageState", () => {
  it("CA05: without the sampling parameter nothing is loaded", async () => {
    const load = vi.fn();
    expect(await samplingPageState({ sampling: undefined, analysis: undefined }, load)).toEqual({ kind: "none" });
    expect(load).not.toHaveBeenCalled();
  });

  it("an analysis in the same address takes precedence: the sampling is not loaded", async () => {
    const load = vi.fn();
    expect(await samplingPageState({ sampling: ID, analysis: "other" }, load)).toEqual({ kind: "none" });
    expect(load).not.toHaveBeenCalled();
  });

  it("CA09: restores the name and the samples as saved, with the link and the positions", async () => {
    const state = await samplingPageState({ sampling: ID, analysis: undefined }, loading(savedSampling()));
    if (state.kind !== "restorable") throw new Error(`unexpected state ${state.kind}`);
    expect(state.id).toBe(ID);
    expect(state.name).toBe("Talhão norte");
    expect(state.linked).toEqual({ id: "prop-1", name: "Fazenda" });
    expect(state.samples.map((sample) => [sample.name, sample.status, sample.location])).toEqual([
      ["A1", "ok", { lng: -47, lat: -22 }],
      ["A2", "incomplete", { lng: -47, lat: -22 }],
    ]);
  });

  it.each(["", "abc", ["a", "b"], ID])("CA08: hands the untrusted parameter %j to the loader", async (raw) => {
    const load = vi.fn(async () => ({ ok: false as const, reason: "notFound" as const }));
    await samplingPageState({ sampling: raw, analysis: undefined }, load);
    expect(load).toHaveBeenCalledWith(raw);
  });

  it.each(["notFound", "invalid", "unauthenticated", "unavailable"] as const)(
    "CA08/CA09: a %s failure shows only the unavailable notice, with no data",
    async (reason) => {
      const state = await samplingPageState({ sampling: ID, analysis: undefined }, async () => ({ ok: false, reason }));
      expect(state).toEqual({ kind: "unavailable" });
    },
  );
});
