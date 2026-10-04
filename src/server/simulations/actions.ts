"use server";

import { simulateGypsum } from "./gypsum";
import { simulateLiming } from "./liming";
import { simulatePhosphorus } from "./phosphorus";
import { simulatePotassium } from "./potassium";

// Server Functions are reachable by direct POST: the input is untrusted and validated by each simulation.

export async function simulatePhosphorusAction(raw: unknown) {
  return simulatePhosphorus(raw);
}

export async function simulatePotassiumAction(raw: unknown) {
  return simulatePotassium(raw);
}

export async function simulateLimingAction(raw: unknown) {
  return simulateLiming(raw);
}

export async function simulateGypsumAction(raw: unknown) {
  return simulateGypsum(raw);
}
