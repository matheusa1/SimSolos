const SAFE_CODE = /^[A-Z][A-Z0-9_]{0,39}$/;
const SAFE_NAME = /^[A-Za-z]{0,35}Error$/;
const UNKNOWN_REASON = "UNKNOWN_ERROR";

// Only identifier-shaped values reach the log: messages and SMTP responses may carry secrets.
export function safeErrorReason(error: unknown): string {
  if (typeof error !== "object" || error === null) return UNKNOWN_REASON;
  const { code, name } = error as { code?: unknown; name?: unknown };
  if (typeof code === "string" && SAFE_CODE.test(code)) return code;
  if (typeof name === "string" && SAFE_NAME.test(name)) return name;
  return UNKNOWN_REASON;
}
