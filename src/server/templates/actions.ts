"use server";

import { withAccount } from "@/server/account";
import { parseSaveInput, parseTemplateName } from "./template-input";
import { importMissingTemplates, listTemplates, removeTemplate, saveTemplate } from "./templates-repository";

// Server Functions are reachable by direct POST: payloads are untrusted and the owner comes only from the session.

export async function listCsvTemplatesAction() {
  return withAccount(({ db, userId }) => listTemplates(db, userId));
}

export async function saveCsvTemplateAction(raw: unknown) {
  return withAccount(({ db, userId }) => saveTemplate(db, userId, parseSaveInput(raw)));
}

export async function removeCsvTemplateAction(name: unknown) {
  return withAccount(({ db, userId }) => removeTemplate(db, userId, parseTemplateName(name)));
}

export async function importCsvTemplatesAction(raw: unknown) {
  return withAccount(({ db, userId }) => importMissingTemplates(db, userId, raw));
}
