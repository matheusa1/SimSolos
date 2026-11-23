import { describe, expect, it } from "vitest";
import { changeDelimiter } from "./wizard-state";
import { mappingToSave, validateMappingName } from "./wizard-state-save";
import { initialWizardState } from "./wizard-state-types";
import { FILE_A, stateWith } from "./wizard-test-helpers";

const saved = [{ name: "Laboratório X", mapping: { delimiter: ";" as const, columns: {} } }];

describe("wizard save", () => {
  it("CA12: empty name is rejected", () => {
    expect(validateMappingName("   ", saved)).toBe("empty");
  });

  it("CA12: existing name (case-insensitive) asks for replacement", () => {
    expect(validateMappingName(" laboratório x ", saved)).toBe("exists");
  });

  it("CA12: a new name is ok", () => {
    expect(validateMappingName("Outro", saved)).toBe("ok");
  });

  it("mappingToSave returns the current mapping with the current delimiter, or null", () => {
    expect(mappingToSave(initialWizardState())).toBeNull();
    expect(mappingToSave(stateWith(FILE_A))?.delimiter).toBe(";");
    expect(mappingToSave(changeDelimiter(stateWith(FILE_A), ","))?.delimiter).toBe(",");
  });
});
