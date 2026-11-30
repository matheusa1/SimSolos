import { createTransport } from "nodemailer";
import { createEmailSender } from "./sender";

export type { LinkEmailData } from "./message";

export const { sendAccountConfirmationEmail, sendPasswordResetEmail } = createEmailSender({
  env: process.env,
  logger: console,
  createTransport: (options) => createTransport(options),
});
