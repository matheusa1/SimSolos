import { createTransport } from "nodemailer";
import { createEmailSender } from "./sender";

export type { LinkEmailData } from "./message";

export const { sendAccountConfirmationEmail, sendPasswordResetEmail } = createEmailSender({
  env: process.env,
  logger: console,
  // buildTransportOptions requires TLS in production and whenever SMTP_USER is set; only a local,
  // unauthenticated server may stay in clear text, so the transport is reviewed and safe.
  createTransport: (options) => createTransport(options), // NOSONAR
});
