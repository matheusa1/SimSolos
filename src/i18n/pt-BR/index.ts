import { common } from "./common";
import { home } from "./home";
import { references } from "./references";
import { analysis } from "./analysis";
import { simulations } from "./simulations";
import { validation } from "./validation";
import { trace } from "./trace";
import { csvImport } from "./csv-import";
import { email } from "./email";
import { auth } from "./auth";

export const ptBR = {
  common,
  home,
  references,
  analysis,
  simulations,
  validation,
  trace,
  csvImport,
  email,
  auth,
} as const;
