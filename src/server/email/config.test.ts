import { describe, expect, it } from "vitest";
import { buildTransportOptions, readSmtpConfig } from "./config";

const env = { SMTP_HOST: "smtp.example.com", SMTP_FROM: "SimSolo <no-reply@example.com>" };

describe("readSmtpConfig", () => {
  it.each([
    ["nothing is set", {}],
    ["host is missing", { SMTP_FROM: env.SMTP_FROM }],
    ["from is missing", { SMTP_HOST: env.SMTP_HOST }],
    ["host and from are blank", { SMTP_HOST: "  ", SMTP_FROM: "" }],
  ])("CA22: is not configured when %s", (_label, source) => {
    expect(readSmtpConfig(source)).toBeNull();
  });

  it("CA22: needs only host and from, without auth, on port 587", () => {
    expect(readSmtpConfig(env)).toEqual({
      host: env.SMTP_HOST,
      from: env.SMTP_FROM,
      port: 587,
      secure: false,
      auth: undefined,
    });
  });

  it("CA22: reads port, implicit TLS and credentials", () => {
    const config = readSmtpConfig({
      ...env,
      SMTP_PORT: "2525",
      SMTP_SECURE: "true",
      SMTP_USER: "mailer",
      SMTP_PASSWORD: "s3cret",
    });

    expect(config).toMatchObject({
      port: 2525,
      secure: true,
      auth: { user: "mailer", pass: "s3cret" },
    });
  });

  it("ignores the password when no user is set", () => {
    expect(readSmtpConfig({ ...env, SMTP_PASSWORD: "s3cret" })?.auth).toBeUndefined();
  });

  it.each(["", "abc", "0", "-1", "70000", "25.5"])("falls back to the default port for %j", (port) => {
    expect(readSmtpConfig({ ...env, SMTP_PORT: port })?.port).toBe(587);
  });

  it("defaults to port 465 with implicit TLS", () => {
    expect(readSmtpConfig({ ...env, SMTP_SECURE: "true" })?.port).toBe(465);
  });
});

describe("buildTransportOptions", () => {
  const base = { host: env.SMTP_HOST, from: env.SMTP_FROM, port: 587, secure: false };
  const auth = { user: "mailer", pass: "s3cret" };

  it.each([
    ["credentials are sent", { ...base, auth }, false, true],
    ["running in production", base, true, true],
    ["a local server has no auth outside production", base, false, false],
    ["TLS is already implicit", { ...base, secure: true, auth }, true, false],
  ])("CA22: requires STARTTLS correctly when %s", (_label, config, production, expected) => {
    expect(buildTransportOptions(config, production).requireTLS).toBe(expected);
  });

  it("uses short SMTP timeouts and keeps the connection settings", () => {
    const options = buildTransportOptions({
      host: env.SMTP_HOST,
      from: env.SMTP_FROM,
      port: 587,
      secure: false,
    });

    expect(options).toMatchObject({ host: env.SMTP_HOST, port: 587, secure: false });
    for (const key of ["dnsTimeout", "connectionTimeout", "greetingTimeout", "socketTimeout"] as const) {
      expect(options[key]).toBeGreaterThan(0);
      expect(options[key]).toBeLessThanOrEqual(10_000);
    }
  });
});
