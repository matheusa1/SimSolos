import { common } from "./common";
import { home } from "./home";
import { references } from "./references";
import { analysis } from "./analysis";
import { simulations } from "./simulations";
import { validation } from "./validation";
import { trace } from "./trace";

export const ptBR = {
  common,
  home,
  references,
  analysis,
  simulations,
  validation,
  trace,
} as const;
