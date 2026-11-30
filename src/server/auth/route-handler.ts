import { AUTH_ERROR_CODES } from "@/lib/auth-rules";
import { describeErrorSafely } from "./safe-log";

export type AuthRequestHandler = (request: Request) => Promise<Response>;

export type AuthRouteLogger = Pick<Console, "error">;

export const AUTH_UNAVAILABLE_CODE = AUTH_ERROR_CODES.serviceUnavailable;

const INTERNAL_ERROR_STATUS = 500;

/** The reset link carries its token as a path segment. */
function loggablePath(url: string): string {
  return new URL(url).pathname.replace(/(\/reset-password\/)[^/]+/, "$1[token]");
}

function unavailableResponse(): Response {
  return Response.json(
    { code: AUTH_UNAVAILABLE_CODE, message: "Service temporarily unavailable" },
    { status: 503, headers: { "cache-control": "no-store" } },
  );
}

/**
 * Wraps the auth handler so an unavailable database (or missing configuration) answers a clean
 * 503 instead of leaking internals (CA23). The handler is resolved per request, so importing the
 * route never connects to the database.
 */
export function createAuthRouteHandler(
  resolveHandler: () => AuthRequestHandler,
  logger: AuthRouteLogger,
): AuthRequestHandler {
  return async (request) => {
    try {
      const response = await resolveHandler()(request);
      if (response.status < INTERNAL_ERROR_STATUS) return response;
      logger.error(`[auth] ${request.method} ${loggablePath(request.url)} answered ${response.status}`);
    } catch (error) {
      // Never the message: database errors carry the query and its parameters (tokens, e-mails).
      logger.error(`[auth] request failed: ${describeErrorSafely(error)}`);
    }
    return unavailableResponse();
  };
}
