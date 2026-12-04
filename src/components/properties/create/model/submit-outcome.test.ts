import { describe, expect, it, vi } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { EMPTY_DRAW } from "@/components/properties/model/draw-state";
import { CLOSED_SQUARE, VALID_VALUES } from "./fixtures";
import { submitProperty } from "./submit-outcome";

const { errors, sessionEnded } = ptBR.properties.form;
const created = { ok: true, data: { status: "created", property: { id: "1" } } } as never;

describe("submitProperty", () => {
  it("CA09: a created property is created with its id", async () => {
    const send = vi.fn().mockResolvedValue(created);
    expect(await submitProperty(VALID_VALUES, CLOSED_SQUARE, send)).toEqual({ status: "created", id: "1" });
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ name: "Sítio Boa Vista" }));
  });

  it("CA07: a local problem is invalid and nothing is sent", async () => {
    const send = vi.fn();
    const outcome = await submitProperty(VALID_VALUES, EMPTY_DRAW, send);
    expect(outcome).toEqual({ status: "invalid", messages: { polygon: errors["polygon.required"] } });
    expect(send).not.toHaveBeenCalled();
  });

  it("CA08: server field errors are invalid with messages", async () => {
    const send = vi.fn().mockResolvedValue({ ok: true, data: { status: "invalid", fieldErrors: { name: ["name.duplicate"] } } });
    const outcome = await submitProperty(VALID_VALUES, CLOSED_SQUARE, send);
    expect(outcome).toEqual({ status: "invalid", messages: { name: errors["name.duplicate"] } });
  });

  it("CA17: unavailable fails with the save failure message", async () => {
    const send = vi.fn().mockResolvedValue({ ok: false, reason: "unavailable" });
    expect(await submitProperty(VALID_VALUES, CLOSED_SQUARE, send)).toEqual({ status: "failed", message: errors.saveFailed });
  });

  it("CA17: a rejected request is a failure too", async () => {
    const send = vi.fn().mockRejectedValue(new Error("network"));
    expect(await submitProperty(VALID_VALUES, CLOSED_SQUARE, send)).toEqual({ status: "failed", message: errors.saveFailed });
  });

  it("CA17: an ended session needs sign in", async () => {
    const send = vi.fn().mockResolvedValue({ ok: false, reason: "unauthenticated" });
    expect(await submitProperty(VALID_VALUES, CLOSED_SQUARE, send)).toEqual({ status: "needsSignIn", message: sessionEnded });
  });

  it("CA17: a server-side invalid reason is not a save failure", async () => {
    const send = vi.fn().mockResolvedValue({ ok: false, reason: "invalid" });
    const outcome = await submitProperty(VALID_VALUES, CLOSED_SQUARE, send);
    expect(outcome).toEqual({ status: "invalid", messages: { form: errors["input.invalid"] } });
  });
});
