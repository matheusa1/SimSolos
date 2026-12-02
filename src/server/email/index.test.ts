import { afterEach, describe, expect, it, vi } from "vitest";

const nodemailer = vi.hoisted(() => {
  const sendMail = vi.fn(async () => ({}));
  return { sendMail, createTransport: vi.fn(() => ({ sendMail })) };
});

vi.mock("nodemailer", () => ({ createTransport: nodemailer.createTransport }));

const data = { to: "ana@teste.local", name: "Ana", url: "https://app.test/verify?token=tk-123" };

describe("email module", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("CA22: sends both e-mails through nodemailer using the process env at call time", async () => {
    const { sendAccountConfirmationEmail, sendPasswordResetEmail } = await import("./index");
    vi.stubEnv("SMTP_HOST", "smtp.internal.test");
    vi.stubEnv("SMTP_FROM", "no-reply@teste.local");

    await sendAccountConfirmationEmail(data);
    await sendPasswordResetEmail(data);

    expect(nodemailer.createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ host: "smtp.internal.test" }),
    );
    expect(nodemailer.sendMail).toHaveBeenCalledTimes(2);
  });
});
