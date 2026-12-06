import { withAccount, type AccountContext, type AccountResult } from "@/server/account";
import type { SamplingWriteResult } from "./types";
import { MissingPropertyError } from "./write-samples";

/** Like `withAccount`, but a missing linked property is answered apart from a missing sampling (CA11). */
export async function withSamplingWrite<T>(operation: (context: AccountContext) => Promise<T>): Promise<SamplingWriteResult<T>> {
  let propertyMissing = false;
  const result: AccountResult<T> = await withAccount(async (context) => {
    try {
      return await operation(context);
    } catch (error) {
      propertyMissing = error instanceof MissingPropertyError;
      throw error;
    }
  });
  return propertyMissing ? { ok: false, reason: "propertyNotFound" } : result;
}
