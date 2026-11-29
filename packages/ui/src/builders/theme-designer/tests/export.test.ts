import { describe, expect, it } from "vitest";
import {
  exportPalette,
  generatePalette,
  paletteSlots,
  presets,
  validatePalette,
} from "../src/theme/palette";

const { palette, inverted } = generatePalette(presets[0]);

describe("exportPalette", () => {
  it("exports JSON with every palette slot", () => {
    const json = JSON.parse(
      exportPalette(palette, "json", inverted),
    ) as Record<string, string>;

    expect(Object.keys(json)).toHaveLength(paletteSlots.length);
    expect(json.themePrimary).toBe("#0078d4");
    expect(json.white).toBe("#ffffff");
  });

  it("exports CSS custom properties", () => {
    const css = exportPalette(palette, "css", inverted);

    expect(css.startsWith(":root {")).toBe(true);
    for (const slot of paletteSlots) {
      expect(css).toContain(`--${slot}: ${palette[slot]};`);
    }
  });

  it("exports SharePoint PowerShell with the inversion flag", () => {
    const powershell = exportPalette(palette, "powershell", true);

    expect(powershell).toContain('$palette = @{');
    expect(powershell).toContain('"themePrimary" = "#0078d4"');
    expect(powershell).toContain("-IsInverted $true");
  });
});

describe("validatePalette", () => {
  it("normalizes a complete palette", () => {
    const normalized = validatePalette({
      ...palette,
      themePrimary: "#ABC",
    });

    expect(normalized.themePrimary).toBe("#aabbcc");
    expect(normalized.white).toBe("#ffffff");
  });

  it("rejects a missing slot", () => {
    expect(() => validatePalette({})).toThrow(
      "Fluent did not generate themePrimary.",
    );
  });
});
