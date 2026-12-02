import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { readConfirmationLink, readResetLink } from "./link-params";

const { invalidLink } = ptBR.auth;

describe("confirmation landing", () => {
  it("CA06: is confirmed when the callback carries no error", () => {
    expect(readConfirmationLink({})).toEqual({ status: "confirmed" });
  });

  it("CA06: reports an expired link", () => {
    expect(readConfirmationLink({ error: "TOKEN_EXPIRED" })).toEqual({
      status: "invalidLink",
      message: invalidLink.confirmationExpired,
    });
  });

  it.each(["INVALID_TOKEN", "USER_NOT_FOUND", "SOMETHING_ELSE", ""])("CA06: reports the invalid link (%j)", (error) => {
    expect(readConfirmationLink({ error })).toEqual({ status: "invalidLink", message: invalidLink.confirmation });
  });

  it("reads the first value of a repeated parameter", () => {
    expect(readConfirmationLink({ error: ["TOKEN_EXPIRED", "x"] })).toEqual({
      status: "invalidLink",
      message: invalidLink.confirmationExpired,
    });
  });
});

describe("reset password page", () => {
  const refused = { status: "invalidLink", message: invalidLink.passwordReset };

  it("CA09: is ready with a token", () => {
    expect(readResetLink({ token: "abc" })).toEqual({ status: "ready", token: "abc" });
  });

  it("reads the first token of a repeated parameter", () => {
    expect(readResetLink({ token: ["abc", "def"] })).toEqual({ status: "ready", token: "abc" });
  });

  it.each([{ error: "INVALID_TOKEN" }, { error: "INVALID_TOKEN", token: "abc" }, { error: "" }, {}, { token: "" }])(
    "CA09: refuses the link %j",
    (params) => {
      expect(readResetLink(params)).toEqual(refused);
    },
  );
});
