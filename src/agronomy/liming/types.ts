export type LimeParameters = { prnt: number; caoPercent: number; mgoPercent: number };

export type LimingInput = {
  baseSaturation: number;
  targetBaseSaturation: number;
  potentialCec: number;
  depthCm: number;
  product: LimeParameters;
};

/** Supplies in cmolc/dm³. */
export type LimingResult = {
  needed: boolean;
  doseTHa: number;
  calciumSupply: number;
  magnesiumSupply: number;
};

export type LimingSupply = { calciumSupply: number; magnesiumSupply: number };
