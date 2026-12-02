import { getSessionUser } from "@/server/auth";
import { getDb } from "@/server/db/client";
import { createAccountRunner } from "./with-account";

export { AccountError, assertExpectedUser, type AccountContext, type AccountFailure, type AccountResult } from "./with-account";

export const withAccount = createAccountRunner({ getSessionUser, getDb, logger: console });
