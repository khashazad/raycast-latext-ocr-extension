import { describe, expect, it } from "vitest";

import { formatLatexForObsidian } from "./obsidian-latex";

describe("formatLatexForObsidian", () => {
  it("wraps plain latex in a multiline Obsidian math block", () => {
    expect(formatLatexForObsidian("\\frac{a}{b}")).toBe(
      "$$\n\\large{\n\\frac{a}{b}\n}\n$$",
    );
  });

  it("strips fenced code blocks before wrapping", () => {
    expect(formatLatexForObsidian("```latex\n\\int_0^1 x^2 dx\n```")).toBe(
      "$$\n\\large{\n\\int_0^1 x^2 dx\n}\n$$",
    );
  });

  it("unwraps JSON-escaped strings before wrapping", () => {
    expect(formatLatexForObsidian('"\\\\frac{a}{b}"')).toBe(
      "$$\n\\large{\n\\frac{a}{b}\n}\n$$",
    );
  });

  it("strips inline code markers before wrapping", () => {
    expect(formatLatexForObsidian("`\\alpha + \\beta`")).toBe(
      "$$\n\\large{\n\\alpha + \\beta\n}\n$$",
    );
  });
});
