import { formatNumber } from "@/lib/format";
import { products, type Product, type ProductKind } from "@/reference-data";
import { common, lookup, references } from "./shared";
import type { ProductTable } from "./types";

const fieldLabels = references.parameters.products.fields;

const productColumnsByKind: Record<ProductKind, string[]> = {
  lime: [fieldLabels.prnt, fieldLabels.cao, fieldLabels.mgo],
  gypsum: [fieldLabels.calcium, fieldLabels.sulfur],
  phosphorus: [fieldLabels.p2o5, fieldLabels.efficiency],
  potassium: [fieldLabels.k2o, fieldLabels.efficiency],
};

function productNumbers(product: Product): number[] {
  switch (product.kind) {
    case "lime":
      return [product.prnt, product.caoPercent, product.mgoPercent];
    case "gypsum":
      return [product.calciumPercent, product.sulfurPercent];
    case "phosphorus":
      return [product.p2o5Percent, product.efficiencyPercent];
    case "potassium":
      return [product.k2oPercent, product.efficiencyPercent];
  }
}

const PRODUCT_KINDS: readonly ProductKind[] = ["lime", "gypsum", "phosphorus", "potassium"];

export function productTables(): ProductTable[] {
  return PRODUCT_KINDS.map((kind) => {
    const list: readonly Product[] = products[kind];
    return {
      kind,
      title: references.parameters.products.kinds[kind],
      columns: productColumnsByKind[kind],
      rows: list.map((product) => ({
        id: product.id,
        label: lookup(common.products, product.id),
        values: productNumbers(product).map((value) => formatNumber(value, "none")),
      })),
    };
  });
}
