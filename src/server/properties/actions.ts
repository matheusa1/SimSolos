"use server";

import { AccountError, withAccount, type AccountResult } from "@/server/account";
import {
  createProperty,
  deleteProperty,
  findOwnedPropertyGeometry,
  listProperties,
  type CreatePropertyResult,
  type PropertySummary,
} from "./properties-repository";
import { parsePropertyInput, type GeoJsonPolygon } from "./property-input";
import { listPropertyMapItems, type PropertyMapItem } from "./property-map-repository";

// Server Functions are reachable by direct POST: payloads are untrusted and the owner comes only from the session.

/** An id from the client; anything but a string is "notFound", like a missing or foreign property (CA17). */
function requirePropertyId(raw: unknown): string {
  if (typeof raw !== "string") throw new AccountError("notFound");
  return raw;
}

/** Server Action: the signed-in user's properties, newest first (CA07). */
export async function listPropertiesAction(): Promise<AccountResult<PropertySummary[]>> {
  return withAccount(({ db, userId }) => listProperties(db, userId));
}

/** Server Action: the signed-in user's properties for the map, with polygon and sampling figures (CA03, CA05). */
export async function listPropertyMapItemsAction(): Promise<AccountResult<PropertyMapItem[]>> {
  return withAccount(({ db, userId }) => listPropertyMapItems(db, userId));
}

/**
 * Server Action: creates a property of the signed-in user. Invalid input is a domain outcome with
 * per-field error codes (not an account failure), so the form can show them (CA09, CA11).
 */
export async function createPropertyAction(raw: unknown): Promise<AccountResult<CreatePropertyResult>> {
  return withAccount(async ({ db, userId }) => {
    const parsed = parsePropertyInput(raw);
    if (!parsed.ok) return { status: "invalid", fieldErrors: parsed.fieldErrors };
    return createProperty(db, userId, parsed.data);
  });
}

/** Server Action: deletes one of the signed-in user's properties, after the UI confirmed it (CA10). */
export async function deletePropertyAction(id: unknown): Promise<AccountResult<void>> {
  return withAccount(({ db, userId }) => deleteProperty(db, userId, requirePropertyId(id)));
}

/** Server Action: the polygon of one of the signed-in user's properties, to draw it on a map (CA14). */
export async function getPropertyGeometryAction(id: unknown): Promise<AccountResult<GeoJsonPolygon>> {
  return withAccount(async ({ db, userId }) => {
    const geometry = await findOwnedPropertyGeometry(db, userId, requirePropertyId(id));
    if (!geometry) throw new AccountError("notFound");
    return geometry;
  });
}
