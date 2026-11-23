"use client";

import { useState } from "react";
import type { AnalysisFormValues } from "./analysis-form-model";
import {
  createDraft,
  selectConfigProduct,
  updateConfigField,
  type ConfigDraft,
  type ConfigSection,
  type CorrectionConfigValues,
} from "./correction-config-model";

/** Configuration modal: edits live in a draft committed only on "Aplicar". */
export function useConfigDraft(values: AnalysisFormValues, config: CorrectionConfigValues) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<ConfigDraft>(() => createDraft(values, config));

  const open = () => {
    setDraft(createDraft(values, config));
    setIsOpen(true);
  };
  const close = () => setIsOpen(false);
  const setOpen = (next: boolean) => (next ? open() : close());
  const setTarget = (value: string) => setDraft((current) => ({ ...current, targetBaseSaturation: value }));
  const setParam = (section: ConfigSection, name: string, value: string) =>
    setDraft((current) => ({ ...current, config: updateConfigField(current.config, section, name, value) }));
  const setProduct = (section: ConfigSection, productId: string) =>
    setDraft((current) => ({ ...current, config: selectConfigProduct(current.config, section, productId) }));

  return { isOpen, draft, open, close, setOpen, setTarget, setParam, setProduct };
}
