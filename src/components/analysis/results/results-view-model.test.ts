import { describe, expect, it } from "vitest";
import { defaultCorrectionConfig } from "@/server/analysis/defaults";
import { interpretAnalysis } from "@/server/analysis/interpret-analysis";
import { correctionItems } from "./results-view-model";

const input = {
  sandPercent: "28", siltPercent: "30", phosphorus: "6,4", carbon: "21", phCaCl2: "4,8", aluminum: "0,45",
  potentialAcidity: "6,2", calcium: "2,10", magnesium: "1,0", potassium: "0,18", potassiumUnit: "cmolc/dm3",
  targetBaseSaturation: "70",
};

describe("correctionItems", () => {
  it("shows both the potassium saturation goal and its equivalent concentration", () => {
    const response = interpretAnalysis(input, defaultCorrectionConfig());
    if (!response.ok) throw new Error(JSON.stringify(response.fieldErrors));
    const potassium = correctionItems(response.result).find((item) => item.key === "potassium");
    expect(potassium?.details).toContainEqual({ label: "Meta de saturação de K", value: "2,5%" });
    expect(potassium?.details).toContainEqual({ label: "Meta de K equivalente", value: "0,24 cmolc/dm³" });
  });
});
