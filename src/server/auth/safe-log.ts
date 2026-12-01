/**
 * Log-safe descriptions of errors and messages. Database errors carry the failing SQL and its
 * parameters (session tokens, e-mails, password hashes, reset tokens) in `message`, so a log line
 * may only hold error names, identifier-like codes and sanitized static text.
 */

const MAX_CAUSE_DEPTH = 4;
const IDENTIFIER = /^[A-Za-z0-9_.-]{1,64}$/;
const FAILED_QUERY = /failed query|params:/i;
const STATEMENT_VERB = /\b(select|insert|update|delete)\b/i;
const STATEMENT_CLAUSE = /\b(from|into|set)\b/i;
/** Bounded like RFC 5321 (local part 64, label 63) so a long run of word characters cannot backtrack quadratically. */
const EMAIL = /[\w.%+-]{1,64}@[\w-]{1,63}(?:\.[\w-]{1,63})+/g;
const SECRET_QUERY_PARAM = /([?&](?:token|code|email|password|secret)[^=]*=)[^&\s]*/gi;

type ErrorShape = Error & { code?: unknown; status?: unknown; body?: { code?: unknown } };

function identifier(value: unknown): string | undefined {
  return typeof value === "string" && IDENTIFIER.test(value) ? value : undefined;
}

function describeOne(error: ErrorShape): string {
  const name = identifier(error.name) ?? "Error";
  const codes = [error.status, error.code, error.body?.code].map(identifier).filter(Boolean);
  return codes.length > 0 ? `${name}(${codes.join(", ")})` : name;
}

/** `Name(code) <- CauseName(code)`: never the message, the stack nor any other property. */
export function describeErrorSafely(error: unknown): string {
  if (!(error instanceof Error)) return error === null ? "null" : typeof error;
  const parts: string[] = [];
  let current: unknown = error;
  while (current instanceof Error && parts.length < MAX_CAUSE_DEPTH) {
    parts.push(describeOne(current as ErrorShape));
    current = current.cause;
  }
  return parts.join(" <- ");
}

/** SQL-looking text: a statement verb, then a clause keyword later on the same line. Linear, no backtracking. */
function looksLikeQuery(message: string): boolean {
  if (FAILED_QUERY.test(message)) return true;
  return message.split("\n").some((line) => {
    const verb = STATEMENT_VERB.exec(line);
    if (!verb) return false;
    return STATEMENT_CLAUSE.test(line.slice(verb.index + verb[0].length + 1));
  });
}

/** First line of a string message with queries, e-mails and token-like URL parameters redacted. */
export function sanitizeLogMessage(message: unknown): string {
  if (typeof message !== "string") return describeErrorSafely(message);
  if (looksLikeQuery(message)) return "[database query failed]";
  const firstLine = message.split("\n", 1)[0] ?? "";
  return firstLine.replace(SECRET_QUERY_PARAM, "$1[redacted]").replace(EMAIL, "[email]");
}
