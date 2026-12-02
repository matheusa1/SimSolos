import type { AccountResult } from "@/server/account/with-account";
import type { LinkedProperty } from "./property-link";

type ListResult = AccountResult<readonly LinkedProperty[]>;
type LoaderOptions = { list: () => Promise<ListResult>; onResult: (result: ListResult) => void };

const UNAVAILABLE: ListResult = { ok: false, reason: "unavailable" };

/** Only the latest load counts; a visitor never reaches the Server Function. */
export function createLinkLoader({ list, onResult }: LoaderOptions) {
  let ticket = 0;
  return {
    async load(authenticated: boolean): Promise<void> {
      const mine = ++ticket;
      if (!authenticated) return;
      const result = await list().catch(() => UNAVAILABLE);
      if (mine === ticket) onResult(result);
    },
    /** Choosing, removing, closing or unmounting drops whatever is still in flight. */
    cancel(): void {
      ticket += 1;
    },
  };
}
