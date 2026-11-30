import { describe, expect, it } from "vitest";
import { ptBR } from "@/i18n/pt-BR";
import { renderEmail } from "./message";

const data = {
  to: "ana@teste.local",
  name: "Ana",
  url: "https://app.test/verify?token=abc&next=%2F",
};

describe("renderEmail", () => {
  it.each(["accountConfirmation", "passwordReset"] as const)(
    "CA22: renders the %s e-mail with pt-BR texts and the link",
    (kind) => {
      const message = renderEmail(kind, data);

      expect(message.subject).toBe(ptBR.email[kind].subject);
      expect(message.to).toBe(data.to);
      expect(message.text).toContain("Olá, Ana!");
      expect(message.text).toContain(data.url);
      expect(message.text).toContain(ptBR.email[kind].body);
      expect(message.html).toContain('href="https://app.test/verify?token=abc&amp;next=%2F"');
      expect(message.html).toContain(ptBR.email[kind].action);
    },
  );

  it("uses different subjects for confirmation and reset", () => {
    expect(renderEmail("accountConfirmation", data).subject).not.toBe(
      renderEmail("passwordReset", data).subject,
    );
  });

  it("escapes the user's name in the HTML body", () => {
    const { html } = renderEmail("passwordReset", {
      ...data,
      name: `<a href="x">'Eve' & co</a>`,
    });

    expect(html).toContain("&lt;a href=&quot;x&quot;&gt;&#39;Eve&#39; &amp; co&lt;/a&gt;");
    expect(html).not.toContain('<a href="x">');
  });

  it("keeps replacement patterns in the name literal", () => {
    expect(renderEmail("passwordReset", { ...data, name: "$& $1" }).text).toContain("Olá, $& $1!");
  });
});
