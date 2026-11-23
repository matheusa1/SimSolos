"use client";

import { useState, type FormEvent } from "react";
import { mappingToSave, validateMappingName } from "./model/wizard-state-save";
import type { CsvImportWizard } from "./use-csv-import-wizard";

export type SaveStatus = "idle" | "empty" | "exists" | "saved";

/** Glue for the "Salvar mapeamento" form: validation and persistence come from the model/store. */
export function useSaveMappingForm(wizard: CsvImportWizard) {
  const [name, setName] = useState("");
  const [status, setStatus] = useState<SaveStatus>("idle");
  const { savedMappings, save } = wizard.saved;

  const persist = (replace: boolean) => {
    const mapping = mappingToSave(wizard.state);
    if (mapping && save(name, mapping, { replace }) === "saved") setStatus("saved");
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const check = validateMappingName(name, savedMappings);
    if (check === "ok") persist(false);
    else setStatus(check);
  };

  const changeName = (next: string) => {
    setName(next);
    setStatus("idle");
  };

  return { name, status, changeName, handleSubmit, replace: () => persist(true), keep: () => setStatus("idle") };
}

export type SaveMappingForm = ReturnType<typeof useSaveMappingForm>;
