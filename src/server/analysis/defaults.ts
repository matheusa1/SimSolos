import { parameters, products, type ClayBandKey, type NutrientTarget, type ProductKind } from "@/reference-data";

export type DefaultCorrectionConfig = {
  lime: { productId: string; prnt: number; caoPercent: number; mgoPercent: number };
  phosphorus: { productId: string; p2o5Percent: number; efficiencyPercent: number; targetMgDm3?: number };
  potassium: { productId: string; k2oPercent: number; efficiencyPercent: number; targetSaturationPercent: number };
};

function firstProduct<K extends ProductKind>(kind: K) {
  const [product] = products[kind];
  if (!product) throw new Error(`Reference catalog has no "${kind}" product`);
  return product;
}

/** Initial correction settings: first catalog product of each kind, no P/K targets (clay band default applies). */
export function defaultCorrectionConfig(): DefaultCorrectionConfig {
  const lime = firstProduct("lime");
  const phosphorus = firstProduct("phosphorus");
  const potassium = firstProduct("potassium");
  return {
    lime: { productId: lime.id, prnt: lime.prnt, caoPercent: lime.caoPercent, mgoPercent: lime.mgoPercent },
    phosphorus: {
      productId: phosphorus.id,
      p2o5Percent: phosphorus.p2o5Percent,
      efficiencyPercent: phosphorus.efficiencyPercent,
      targetMgDm3: undefined,
    },
    potassium: {
      productId: potassium.id,
      k2oPercent: potassium.k2oPercent,
      efficiencyPercent: potassium.efficiencyPercent,
      targetSaturationPercent: 2.5,
    },
  };
}

/** Reference P (mg/dm³) and K (cmolc/dm³) targets for the clay band. */
export function defaultTargets(clayBand: ClayBandKey): NutrientTarget {
  const { phosphorusMgDm3, potassiumCmolcDm3 } = parameters.nutrientTargets.byClayBand[clayBand];
  return { phosphorusMgDm3, potassiumCmolcDm3 };
}
