import { redirect } from "next/navigation";
import { AUTH_ROUTES } from "@/lib/auth-routes";
import { listPropertiesAction } from "@/server/properties/actions";
import { propertiesListView, type PropertiesListView } from "./model/list-view";

/** Loads the list on the server; an ended session goes to sign-in, like the page guard. */
export async function loadPropertiesView(available: boolean): Promise<PropertiesListView> {
  if (!available) return { kind: "unavailable" };
  const view = propertiesListView(await listPropertiesAction());
  if (view.kind === "signIn") redirect(AUTH_ROUTES.login);
  return view;
}
