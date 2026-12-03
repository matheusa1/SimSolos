import { redirect } from "next/navigation";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { getSessionUser } from "@/server/auth/get-session-user";
import { listPropertyMapItemsAction } from "@/server/properties/actions";
import { decidePropertiesAccess } from "@/server/properties/page-access";
import { propertyMapView, type PropertyMapView } from "./model/map-view";

/** Loads the screen on the server: visitors stay on it, an ended session goes to sign-in. */
export async function loadMapScreen(): Promise<PropertyMapView> {
  const access = decidePropertiesAccess(await getSessionUser());
  if (access.kind === "redirect") return propertyMapView("visitor");
  if (access.kind === "unavailable") return { kind: "unavailable" };
  const view = propertyMapView(await listPropertyMapItemsAction());
  if (view.kind === "signIn") redirect(AUTH_ROUTES.login);
  return view;
}
