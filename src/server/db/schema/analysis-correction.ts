import { pgTable, text, uuid } from "drizzle-orm/pg-core";
import { analysis } from "./analysis";
import { decimal } from "./columns";

/**
 * 1:1 with `analysis`: the correction configuration used. Product parameters depend on the
 * analysis, not on `*_product_id`, because the user may edit them.
 */
export const analysisCorrection = pgTable("analysis_correction", {
  analysisId: uuid("analysis_id")
    .primaryKey()
    .references(() => analysis.id, { onDelete: "cascade" }),
  limeProductId: text("lime_product_id").notNull(),
  limePrnt: decimal("lime_prnt").notNull(),
  limeCaoPercent: decimal("lime_cao_percent").notNull(),
  limeMgoPercent: decimal("lime_mgo_percent").notNull(),
  phosphorusProductId: text("phosphorus_product_id").notNull(),
  phosphorusP2o5Percent: decimal("phosphorus_p2o5_percent").notNull(),
  phosphorusEfficiencyPercent: decimal("phosphorus_efficiency_percent").notNull(),
  phosphorusTargetMgDm3: decimal("phosphorus_target_mg_dm3"),
  potassiumProductId: text("potassium_product_id").notNull(),
  potassiumK2oPercent: decimal("potassium_k2o_percent").notNull(),
  potassiumEfficiencyPercent: decimal("potassium_efficiency_percent").notNull(),
  potassiumTargetCmolcDm3: decimal("potassium_target_cmolc_dm3"),
});
