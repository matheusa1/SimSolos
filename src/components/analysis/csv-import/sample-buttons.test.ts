import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SampleOption } from "./model/samples-panel-model";
import { SampleButtons } from "./sample-buttons";
import type { SamplesView } from "./use-samples-view";

const options: SampleOption[] = [
  { value: "one", name: "Amostra um", status: "ok" },
  { value: "two", name: "Amostra dois", status: "incomplete" },
];

function renderMenu(averageActive = false) {
  const addSample = vi.fn();
  const renameSample = vi.fn(() => true);
  const removeSample = vi.fn();
  const samples = {
    samplingKey: 1,
    canRemoveSample: true,
    addBlockedReason: null,
    addSample,
    renameSample,
    removeSample,
  } as unknown as SamplesView;
  const markup = renderToStaticMarkup(
    createElement(SampleButtons, {
      options,
      selectedId: "one",
      averageActive,
      onSelect: vi.fn(),
      samples,
    }),
  );
  return markup;
}

describe("sample menu actions", () => {
  it("keeps add, selected rename and per-sample removal next to the sample list", () => {
    const markup = renderMenu();

    expect(markup).toContain('aria-label="Adicionar amostra"');
    expect(markup).toContain('aria-label="Renomear amostra"');
    expect(markup).toContain('aria-label="Remover amostra: Amostra um"');
    expect(markup).toContain('aria-label="Remover amostra: Amostra dois"');
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain("Amostra dois");
    expect(markup).toContain("Incompleta");
  });

  it("hides sample rename while the average is active and still allows choosing a sample", () => {
    const markup = renderMenu(true);

    expect(markup).not.toContain('aria-label="Renomear amostra"');
    expect(markup).not.toContain('aria-label="Remover amostra: Amostra dois"');
    expect(markup).toContain("Amostra um");
  });
});
