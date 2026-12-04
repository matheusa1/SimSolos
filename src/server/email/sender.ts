import type { SMTPTransportOptions } from "nodemailer";
import { buildTransportOptions, readSmtpConfig, type EmailEnv, type SmtpConfig } from "./config";
import { safeErrorReason } from "./error-reason";
import { renderEmail, type EmailKind, type EmailMessage, type LinkEmailData } from "./message";

export type EmailLogger = Pick<Console, "info" | "error">;

export type MailTransport = {
  sendMail(message: EmailMessage & { from: string }): Promise<unknown>;
};

export type EmailSenderDependencies = {
  env: EmailEnv;
  logger: EmailLogger;
  createTransport: (options: SMTPTransportOptions) => MailTransport;
};

export type EmailSender = {
  sendAccountConfirmationEmail(data: LinkEmailData): Promise<void>;
  sendPasswordResetEmail(data: LinkEmailData): Promise<void>;
};

export function createEmailSender(dependencies: EmailSenderDependencies): EmailSender {
  return {
    sendAccountConfirmationEmail: (data) => deliver(dependencies, "accountConfirmation", data),
    sendPasswordResetEmail: (data) => deliver(dependencies, "passwordReset", data),
  };
}

// Never rejects: a delivery failure must not change the response (account enumeration).
async function deliver(
  dependencies: EmailSenderDependencies,
  kind: EmailKind,
  data: LinkEmailData,
): Promise<void> {
  try {
    const config = readSmtpConfig(dependencies.env);
    if (!config) return handleMissingSmtp(dependencies, kind, data);
    await sendThroughSmtp(dependencies, config, renderEmail(kind, data));
  } catch (error) {
    logFailure(dependencies.logger, kind, safeErrorReason(error));
  }
}

async function sendThroughSmtp(
  { env, createTransport }: EmailSenderDependencies,
  config: SmtpConfig,
  message: EmailMessage,
): Promise<void> {
  const transport = createTransport(buildTransportOptions(config, env.NODE_ENV === "production"));
  await transport.sendMail({ from: config.from, ...message });
}

function handleMissingSmtp(
  { env, logger }: EmailSenderDependencies,
  kind: EmailKind,
  { url }: LinkEmailData,
): void {
  if (env.NODE_ENV === "production") return logFailure(logger, kind, "SMTP_NOT_CONFIGURED");
  logger.info(`[email] SMTP not configured, ${kind} link: ${url}`);
}

function logFailure(logger: EmailLogger, kind: EmailKind, reason: string): void {
  logger.error(`[email] ${kind} was not sent: ${reason}`);
}
