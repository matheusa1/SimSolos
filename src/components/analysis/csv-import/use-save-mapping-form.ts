"use client";

import { useRef, useState, type FormEvent } from "react";
import { isTemplateSaveBlocked, saveFormUpdate, type SaveFormUpdate, type SaveStatus } from "./model/save-form-update";
import { mappingToSave, validateMappingName } from "./model/wizard-state-save";
import type { CsvImportWizard } from "./use-csv-import-wizard";

export type { SaveStatus } from "./model/save-form-update";

function useFormStatus() {
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [failure, setFailure] = useState<string | null>(null);
  const follow = (update: SaveFormUpdate | null) => {
    if (update === null) return;
    if (update.status !== null) setStatus(update.status);
    setFailure(update.failure);
  };
  return { status, failure, follow, show: (next: SaveStatus) => follow({ status: next, failure: null }) };
}

async function saveMapping(wizard: CsvImportWizard, name: string, replace: boolean, follow: (update: SaveFormUpdate | null) => void) {
  const mapping = mappingToSave(wizard.state);
  if (!mapping) return;
  follow({ status: null, failure: null });
  follow(saveFormUpdate(await wizard.saved.save(name, mapping, { replace })));
}

/** After "Substituir" or "Manter" the question goes away: focus returns to the name field. */
function useReplaceQuestion(persist: (replace: boolean) => Promise<void>, show: (status: SaveStatus) => void) {
  const nameRef = useRef<HTMLInputElement>(null);
  const focusName = () => nameRef.current?.focus();
  return {
    nameRef,
    replace: () => void persist(true).then(focusName),
    keep: () => {
      show("idle");
      focusName();
    },
  };
}

/**
 * Glue for the "Salvar mapeamento" form: validation and persistence come from the model and the
 * active source (this browser or the account). `isSaveBlocked` refuses a save while the templates
 * are loading or unavailable and a repeated submit; `failure` is why a save did not reach the account (CA23).
 */
export function useSaveMappingForm(wizard: CsvImportWizard) {
  const [name, setName] = useState("");
  const form = useFormStatus();
  const { savedMappings, saving, availability } = wizard.saved;
  const isSaveBlocked = isTemplateSaveBlocked(availability, saving);
  const persist = (replace: boolean) => saveMapping(wizard, name, replace, form.follow);
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const check = validateMappingName(name, savedMappings);
    if (isSaveBlocked) return;
    if (check === "ok") void persist(false);
    else form.show(check);
  };
  const changeName = (next: string) => {
    setName(next);
    form.show("idle");
  };
  const { status, failure } = form;
  return { name, status, failure, isSaving: saving, isSaveBlocked, changeName, handleSubmit, ...useReplaceQuestion(persist, form.show) };
}

/** Form state without the name field ref, which is passed on its own (refs are not render data). */
export type SaveMappingForm = Omit<ReturnType<typeof useSaveMappingForm>, "nameRef">;
