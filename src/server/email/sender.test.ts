import { describe, expect, it, vi } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { buildTransportOptions, readSmtpConfig, type EmailEnv } from "./config";
import { createEmailSender } from "./sender";

const data = { to: "ana@teste.local", name: "Ana", url: "https://app.test/reset?token=tk-123" };

const smtpEnv = {
  SMTP_HOST: "smtp.internal.test",
  SMTP_FROM: "no-reply@teste.local",
  SMTP_USER: "mailer",
  SMTP_PASSWORD: "s3cret",
};

const sensitive = [data.url, "tk-123", data.to, "mailer", "s3cret", "smtp.internal.test"];

const senders = [
  ["sendAccountConfirmationEmail", "accountConfirmation"],
  ["sendPasswordResetEmail", "passwordReset"],
] as const;

type SendMail = (mail: unknown) => Promise<unknown>;

function setup(env: EmailEnv, sendMail = vi.fn<SendMail>(async () => ({}))) {
  const logger = { info: vi.fn(), error: vi.fn() };
  const createTransport = vi.fn(() => ({ sendMail }));
  const sender = createEmailSender({ env, logger, createTransport });
  const logged = () => [...logger.info.mock.calls, ...logger.error.mock.calls].flat().join("\n");
  return { sender, logger, createTransport, sendMail, logged };
}

function failWith(error: unknown) {
  return vi.fn<SendMail>(async () => {
    throw error;
  });
}

function leakyError(extra: Record<string, unknown>) {
  return Object.assign(new Error(`failed: ${sensitive.join(" ")}`), extra);
}

describe.each(senders)("%s", (method, kind) => {
  it("CA22: sends through the configured SMTP server without logging the link", async () => {
    const { sender, createTransport, sendMail, logged } = setup({
      ...smtpEnv,
      NODE_ENV: "production",
    });

    await sender[method](data);

    expect(createTransport).toHaveBeenCalledWith(buildTransportOptions(readSmtpConfig(smtpEnv)!));
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        from: smtpEnv.SMTP_FROM,
        to: data.to,
        subject: ptBR.email[kind].subject,
        text: expect.stringContaining(data.url),
        html: expect.any(String),
      }),
    );
    expect(logged()).toBe("");
  });

  it.each([undefined, "development"])(
    "CA22: logs the link without SMTP when NODE_ENV is %s",
    async (nodeEnv) => {
      const { sender, logger, createTransport } = setup({ NODE_ENV: nodeEnv });

      await sender[method](data);

      expect(createTransport).not.toHaveBeenCalled();
      expect(logger.info).toHaveBeenCalledWith(expect.stringContaining(data.url));
      expect(logger.error).not.toHaveBeenCalled();
    },
  );

  it("CA22: logs only a safe error without SMTP in production", async () => {
    const { sender, logger, createTransport, logged } = setup({
      NODE_ENV: "production",
      SMTP_USER: "mailer",
      SMTP_PASSWORD: "s3cret",
    });

    await expect(sender[method](data)).resolves.toBeUndefined();

    expect(createTransport).not.toHaveBeenCalled();
    expect(logger.info).not.toHaveBeenCalled();
    expect(logger.error.mock.calls).toEqual([
      [`[email] ${kind} was not sent: SMTP_NOT_CONFIGURED`],
    ]);
    for (const secret of sensitive) expect(logged()).not.toContain(secret);
  });

  it.each(["production", "development"])(
    "CA22: resolves and logs only the error code when sending fails in %s",
    async (nodeEnv) => {
      const error = leakyError({ code: "EAUTH", response: "535 s3cret", command: "AUTH PLAIN" });
      const { sender, logger, logged } = setup({ ...smtpEnv, NODE_ENV: nodeEnv }, failWith(error));

      await expect(sender[method](data)).resolves.toBeUndefined();

      expect(logger.info).not.toHaveBeenCalled();
      expect(logger.error.mock.calls).toEqual([[`[email] ${kind} was not sent: EAUTH`]]);
      for (const secret of sensitive) expect(logged()).not.toContain(secret);
    },
  );
});

describe("safe error reason", () => {
  it.each([
    ["the error name when there is no code", leakyError({ name: "TypeError" }), "TypeError"],
    ["the name when the code is unsafe", leakyError({ code: data.url }), "Error"],
    ["a placeholder for unsafe code and name", { code: "x y", name: data.url }, "UNKNOWN_ERROR"],
    ["a placeholder for a thrown string", data.url, "UNKNOWN_ERROR"],
    ["a placeholder for null", null, "UNKNOWN_ERROR"],
  ])("logs %s", async (_label, error, reason) => {
    const { sender, logger } = setup(smtpEnv, failWith(error));

    await sender.sendPasswordResetEmail(data);

    expect(logger.error.mock.calls).toEqual([[`[email] passwordReset was not sent: ${reason}`]]);
  });

  it("resolves when the transport cannot be created", async () => {
    const logger = { info: vi.fn(), error: vi.fn() };
    const createTransport = () => {
      throw leakyError({ code: "ECONFIG" });
    };
    const sender = createEmailSender({ env: smtpEnv, logger, createTransport });

    await expect(sender.sendPasswordResetEmail(data)).resolves.toBeUndefined();
    expect(logger.error.mock.calls).toEqual([["[email] passwordReset was not sent: ECONFIG"]]);
  });
});
