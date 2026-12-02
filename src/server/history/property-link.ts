import { AccountError } from "@/server/account/with-account";
import type { Database } from "@/server/db/database";
import { findOwnedProperty } from "@/server/properties/properties-repository";

/**
 * Only the user's own property can be linked (CA16). A missing, malformed or foreign id is
 * "notFound", the same answer for all, so other accounts' properties stay invisible (CA11).
 */
export async function assertLinkableProperty(db: Database, userId: string, propertyId: string | null): Promise<void> {
  if (propertyId === null) return;
  if (!(await findOwnedProperty(db, userId, propertyId))) throw new AccountError("notFound");
}
