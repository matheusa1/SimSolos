import { describe, expect, it } from "vitest";
import { interpretedAtText, shownInterpretedAt } from "./interpreted-at";

const ISO = "2026-12-01T01:05:00.000Z";

describe("interpretation date and time", () => {
  it("CA13: formats in pt-BR in the given time zone, even when the day changes", () => {
    expect(interpretedAtText(ISO, "America/Sao_Paulo")).toBe("30/11/2026, 22:05");
    expect(interpretedAtText(ISO, "Asia/Tokyo")).toBe("01/12/2026, 10:05");
  });

  it("CA13: uses the viewer's own zone when none is given", () => {
    const viewerZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    expect(interpretedAtText(ISO)).toBe(interpretedAtText(ISO, viewerZone));
  });

  it("CA13: marks the server rendering as UTC and the browser one as local time", () => {
    expect(shownInterpretedAt(ISO, false)).toBe("01/12/2026, 01:05 (UTC)");
    expect(shownInterpretedAt(ISO, true)).toBe(interpretedAtText(ISO));
  });

  it("CA13: midnight is written as 00", () => {
    expect(interpretedAtText("2026-11-30T00:00:00.000Z", "UTC")).toBe("30/11/2026, 00:00");
  });
});
