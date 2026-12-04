import { describe, expect, it } from "vitest";
import { AuthBaseUrlMissingError, AuthSecretMissingError, readAuthConfig } from "./config";

const SECRET = "a-test-secret-with-more-than-32-characters";

describe("readAuthConfig", () => {
  it("fails closed in production when BETTER_AUTH_SECRET is missing", () => {
    expect(() => readAuthConfig({ NODE_ENV: "production" })).toThrow(AuthSecretMissingError);
    expect(() => readAuthConfig({ NODE_ENV: "production", BETTER_AUTH_SECRET: "  " })).toThrow(
      AuthSecretMissingError,
    );
  });

  it("does not expose the secret in the error message", () => {
    expect(() => readAuthConfig({ NODE_ENV: "production" })).toThrow("BETTER_AUTH_SECRET is not set");
  });

  it("fails closed in production without BETTER_AUTH_URL, so e-mail links never follow the Host header", () => {
    const env = { NODE_ENV: "production", BETTER_AUTH_SECRET: SECRET, BETTER_AUTH_URL: " " };
    expect(() => readAuthConfig(env)).toThrow(AuthBaseUrlMissingError);
  });

  it("returns the secret and base URL when they are set", () => {
    const config = readAuthConfig({
      NODE_ENV: "production",
      BETTER_AUTH_SECRET: SECRET,
      BETTER_AUTH_URL: "https://simsolo.example",
    });
    expect(config).toEqual({ secret: SECRET, baseURL: "https://simsolo.example" });
  });

  it("leaves the secret to the library default outside production", () => {
    expect(readAuthConfig({ NODE_ENV: "development" })).toEqual({ secret: undefined, baseURL: undefined });
  });
});
