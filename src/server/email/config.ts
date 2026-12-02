import type { SMTPTransportOptions } from "nodemailer";

export type EmailEnv = Readonly<Record<string, string | undefined>>;

export type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  from: string;
  auth?: { user: string; pass: string };
};

const STARTTLS_PORT = 587;
const IMPLICIT_TLS_PORT = 465;
const MAX_PORT = 65_535;
const HANDSHAKE_TIMEOUT_MS = 5_000;
const SOCKET_TIMEOUT_MS = 10_000;

function parsePort(value: string | undefined, fallback: number): number {
  const port = Number(value);
  return Number.isInteger(port) && port > 0 && port <= MAX_PORT ? port : fallback;
}

function readAuth(env: EmailEnv): SmtpConfig["auth"] {
  const user = env.SMTP_USER?.trim();
  return user ? { user, pass: env.SMTP_PASSWORD ?? "" } : undefined;
}

export function readSmtpConfig(env: EmailEnv): SmtpConfig | null {
  const host = env.SMTP_HOST?.trim();
  const from = env.SMTP_FROM?.trim();
  if (!host || !from) return null;
  const secure = env.SMTP_SECURE?.trim() === "true";
  const port = parsePort(env.SMTP_PORT, secure ? IMPLICIT_TLS_PORT : STARTTLS_PORT);
  return { host, from, port, secure, auth: readAuth(env) };
}

/** Tokens and credentials never travel in clear text: STARTTLS is mandatory with auth or in production. */
export function buildTransportOptions(config: SmtpConfig, production = false): SMTPTransportOptions {
  const { host, port, secure, auth } = config;
  return {
    requireTLS: !secure && (production || auth !== undefined),
    host,
    port,
    secure,
    auth,
    dnsTimeout: HANDSHAKE_TIMEOUT_MS,
    connectionTimeout: HANDSHAKE_TIMEOUT_MS,
    greetingTimeout: HANDSHAKE_TIMEOUT_MS,
    socketTimeout: SOCKET_TIMEOUT_MS,
  };
}
