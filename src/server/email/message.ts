import { ptBR } from "@/i18n/pt-BR";

export type EmailKind = "accountConfirmation" | "passwordReset";

export type LinkEmailData = { to: string; name: string; url: string };

export type EmailMessage = { to: string; subject: string; text: string; html: string };

const HTML_ENTITIES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => HTML_ENTITIES[character] ?? character);
}

function renderText(kind: EmailKind, greeting: string, url: string): string {
  const { body, action } = ptBR.email[kind];
  return [greeting, body, `${action}: ${url}`, ptBR.email.ignoreNotice].join("\n\n");
}

function renderHtml(kind: EmailKind, greeting: string, url: string): string {
  const { body, action } = ptBR.email[kind];
  return [
    `<p>${escapeHtml(greeting)}</p>`,
    `<p>${escapeHtml(body)}</p>`,
    `<p><a href="${escapeHtml(url)}">${escapeHtml(action)}</a></p>`,
    `<p>${escapeHtml(ptBR.email.ignoreNotice)}</p>`,
  ].join("\n");
}

export function renderEmail(kind: EmailKind, { to, name, url }: LinkEmailData): EmailMessage {
  const greeting = ptBR.email.greeting.replace("{name}", () => name);
  return {
    to,
    subject: ptBR.email[kind].subject,
    text: renderText(kind, greeting, url),
    html: renderHtml(kind, greeting, url),
  };
}
