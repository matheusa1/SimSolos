"use server";

import { assertExpectedUser, withAccount } from "@/server/account";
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

/** Copies the browser templates the account lacks, only into the account the user was asked about (CA21). */
export async function importCsvTemplatesAction(raw: unknown, expectedUserId: unknown) {
  return withAccount(async ({ db, userId }) => {
    assertExpectedUser(expectedUserId, userId);
    return importMissingTemplates(db, userId, raw);
  });
}
