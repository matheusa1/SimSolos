import { getAuth } from "@/server/auth/get-auth";
import { createAuthRouteHandler } from "@/server/auth/route-handler";

// The auth instance is resolved per request: importing the route never connects to the database.
const handler = createAuthRouteHandler(() => getAuth().handler, console);

export { handler as GET, handler as POST };
