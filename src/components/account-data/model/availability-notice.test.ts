import { describe, expect, it } from "vitest";
import { availabilityNoticeOf } from "./availability-notice";

const texts = { loading: "Carregando…", unavailable: "Indisponível.", unverified: "Sessão não verificada." };

describe("availabilityNoticeOf", () => {
  it("has no notice once the data is ready", () => {
    expect(availabilityNoticeOf("ready", texts)).toBeNull();
  });

  it.each(["loading", "unavailable", "unverified"] as const)("CA23: says when the data is %s", (availability) => {
    expect(availabilityNoticeOf(availability, texts)).toEqual({ kind: availability, text: texts[availability] });
  });
});
