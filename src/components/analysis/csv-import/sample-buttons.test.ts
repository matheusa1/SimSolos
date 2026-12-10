import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { SampleOption } from "./model/samples-panel-model";
import {
  isTextTruncated,
  SampleButton,
  sampleButtonAccessibleName,
} from "./sample-button";
import { SampleButtons } from "./sample-buttons";
import type { SamplesView } from "./use-samples-view";

const options: SampleOption[] = [
  { value: "one", name: "Amostra um", status: "ok" },
  { value: "two", name: "Amostra dois", status: "incomplete" },
  { value: "three", name: "Amostra três", status: "error" },
];

function renderMenu(averageActive = false, selectedId = "one") {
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
      selectedId,
      averageActive,
      onSelect: vi.fn(),
      samples,
    }),
  );
  return markup;
}

describe("sample menu actions", () => {
  it("shows a sample name tooltip only when the label overflows its available width", () => {
    expect(isTextTruncated(120, 120)).toBe(false);
    expect(isTextTruncated(121, 120)).toBe(true);
  });

  it("includes every sample status in the native button accessible name", () => {
    expect(sampleButtonAccessibleName("Amostra 1", "ok")).toBe("Amostra 1");
    expect(sampleButtonAccessibleName("Amostra 2", "incomplete")).toBe(
      "Amostra 2, Incompleta",
    );
    expect(sampleButtonAccessibleName("Amostra 3", "error")).toBe(
      "Amostra 3, Com erro",
    );
  });

  it("keeps each sample to one native keyboard stop", () => {
    const markup = renderMenu();
    const sampleButtons =
      markup.match(
        /<button\b[^>]*aria-pressed="[^"]*"[^>]*>[\s\S]*?<\/button>/g,
      ) ?? [];

    expect(sampleButtons).toHaveLength(options.length);
    for (const button of sampleButtons) {
      expect(button).toContain('type="button"');
      expect(button.match(/tabindex="0"/g)).toHaveLength(1);
      const descendants = button.slice(button.indexOf(">") + 1);
      expect(descendants).not.toContain('tabindex="0"');
    }
  });

  it("routes native Enter/Space button activation to sample selection", () => {
    const onSelect = vi.fn();
    const element = SampleButton({
      option: { value: "one", name: "Amostra um", status: "ok" },
      selected: false,
      onSelect,
    });

    expect(element.props.type).toBe("button");
    element.props.onClick();
    expect(onSelect).toHaveBeenCalledWith("one");
  });

  it("keeps add beside the list and shows rename and removal only for the selected sample", () => {
    const markup = renderMenu();

    expect(markup).toContain('aria-label="Adicionar amostra"');
    expect(markup).toContain('aria-label="Renomear amostra"');
    expect(markup.match(/aria-label="Renomear amostra"/g)).toHaveLength(1);
    expect(markup).toContain('aria-label="Remover amostra: Amostra um"');
    expect(markup).not.toContain('aria-label="Remover amostra: Amostra dois"');
    expect(markup).toContain('title="Renomear amostra"');
    expect(markup.match(/aria-label="Remover amostra:/g)).toHaveLength(1);
    expect(markup).toContain('aria-pressed="true"');
    expect(markup).toContain("Amostra dois");
    expect(markup).not.toContain('title="Amostra dois"');
    expect(markup).not.toMatch(/>Incompleta</);
    expect(markup).toContain('aria-label="Amostra dois, Incompleta"');
    expect(markup).not.toContain('title="Incompleta"');
    expect(
      markup.match(
        /<span[^>]*aria-hidden="true"[^>]*data-base-ui-tooltip-trigger=""/g,
      ),
    ).toHaveLength(1);
    expect(markup).toContain("Com erro");
    expect(markup).not.toContain('title="Com erro"');
  });

  it("keeps the incomplete status accessible and tooltip-enabled when its sample is selected", () => {
    const markup = renderMenu(false, "two");

    expect(markup).not.toMatch(/>Incompleta</);
    expect(markup).toContain('aria-label="Amostra dois, Incompleta"');
    expect(markup).not.toContain('title="Incompleta"');
    expect(markup).toContain('aria-pressed="true"');
    expect(
      markup.match(
        /<span[^>]*aria-hidden="true"[^>]*data-base-ui-tooltip-trigger=""/g,
      ),
    ).toHaveLength(1);
  });

  it("hides sample rename while the average is active and still allows choosing a sample", () => {
    const markup = renderMenu(true);

    expect(markup).not.toContain('aria-label="Renomear amostra"');
    expect(markup).not.toContain('aria-label="Remover amostra: Amostra um"');
    expect(markup).toContain("Amostra um");
  });
});
