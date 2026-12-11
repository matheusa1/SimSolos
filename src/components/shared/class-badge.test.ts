import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ClassBadge } from "./class-badge";

describe("ClassBadge", () => {
  it("renders the unchanged class label as bold text without badge styling", () => {
    const markup = renderToStaticMarkup(createElement(ClassBadge, { classKey: "low", status: "adequate" }));

    expect(markup).toContain("class=\"font-semibold\"");
    expect(markup).toContain("Baixo");
    expect(markup).toContain("(Adequado)");
    expect(markup).not.toContain("badge");
    expect(markup).not.toContain("bg-success");
    expect(markup).not.toContain("bg-warning");
    expect(markup).not.toContain("border");
    expect(markup).not.toContain("text-success");
    expect(markup).not.toContain("text-warning");
  });

  it("keeps the existing label when a class cannot be classified", () => {
    const markup = renderToStaticMarkup(createElement(ClassBadge, { classKey: null, status: null }));

    expect(markup).toContain("Não classificável");
    expect(markup).toContain("class=\"font-semibold\"");
    expect(markup).not.toContain("badge");
  });

  it("renders attention classes without warning colors while retaining status text", () => {
    const markup = renderToStaticMarkup(createElement(ClassBadge, { classKey: "veryLow", status: "attention" }));

    expect(markup).toContain("Muito baixo");
    expect(markup).toContain("Atenção");
    expect(markup).toContain("font-semibold");
    expect(markup).not.toContain("bg-warning");
    expect(markup).not.toContain("text-warning");
    expect(markup).not.toContain("border");
  });
});
