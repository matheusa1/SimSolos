import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { NO_SYNC_NOTICE, syncNoticeAfter } from "./sampling-sync-notice";

describe("syncNoticeAfter", () => {
  it("CA02: a failed save or rewrite shows the notice that the sampling was not saved", () => {
    expect(syncNoticeAfter(NO_SYNC_NOTICE, "failed")).toEqual({ message: ptBR.csvImport.samples.syncFailed, retryable: true });
  });

  it("CA02: the notice stays while the failure is the latest outcome (choosing another sample is no outcome)", () => {
    const shown = syncNoticeAfter(NO_SYNC_NOTICE, "failed");
    expect(syncNoticeAfter(shown, "failed")).toBe(shown);
  });

  it.each(["saved", "reset"] as const)("CA02: a later %s outcome hides it", (event) => {
    expect(syncNoticeAfter(syncNoticeAfter(NO_SYNC_NOTICE, "failed"), event)).toBe(NO_SYNC_NOTICE);
  });

  it("a sampling too large to save is explained, with no retry", () => {
    expect(syncNoticeAfter(NO_SYNC_NOTICE, "too-large")).toEqual({ message: ptBR.csvImport.samples.syncTooLarge, retryable: false });
  });

  it("nothing is shown before any failure", () => {
    expect(NO_SYNC_NOTICE).toBeNull();
    expect(syncNoticeAfter(NO_SYNC_NOTICE, "saved")).toBeNull();
  });
});
