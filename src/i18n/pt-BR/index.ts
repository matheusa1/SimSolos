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
import { history } from "./history";
import { reopen } from "./reopen";
import { accountData } from "./account-data";
import { accountImport } from "./account-import";
import { properties } from "./properties";
import { propertiesMap } from "./properties-map";
import { interpolation } from "./interpolation";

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
  history,
  reopen,
  accountData,
  accountImport,
  properties,
  propertiesMap,
  interpolation,
} as const;
