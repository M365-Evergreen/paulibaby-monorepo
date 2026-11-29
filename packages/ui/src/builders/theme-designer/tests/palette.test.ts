import { describe, expect, it } from "vitest";
import {
  generatePalette,
  normalizeColor,
  presets,
} from "../src/theme/palette";

const expectedLight = {
  themePrimary: "#0078d4",
  themeLighterAlt: "#f3f9fd",
  themeLighter: "#d0e7f8",
  themeLight: "#a9d3f2",
  themeTertiary: "#5ca9e5",
  themeSecondary: "#1a86d9",
  themeDarkAlt: "#006cbe",
  themeDark: "#005ba1",
  themeDarker: "#004377",
  neutralLighterAlt: "#f8f8f8",
  neutralLighter: "#f4f4f4",
  neutralLight: "#eaeaea",
  neutralQuaternaryAlt: "#dadada",
  neutralQuaternary: "#d0d0d0",
  neutralTertiaryAlt: "#c8c8c8",
  neutralTertiary: "#bab8b7",
  neutralSecondary: "#a3a2a0",
  neutralSecondaryAlt: "#a3a2a0",
  neutralPrimaryAlt: "#8d8b8a",
  neutralPrimary: "#323130",
  neutralDark: "#605e5d",
  black: "#494847",
  white: "#ffffff",
} as const;

const expectedDark = {
  themePrimary: "#2899f5",
  themeLighterAlt: "#02060a",
  themeLighter: "#061827",
  themeLight: "#0c2e49",
  themeTertiary: "#185b93",
  themeSecondary: "#2286d7",
  themeDarkAlt: "#3ca2f6",
  themeDark: "#59b0f7",
  themeDarker: "#84c5f9",
  neutralLighterAlt: "#262523",
  neutralLighter: "#2f2d2c",
  neutralLight: "#3d3b39",
  neutralQuaternaryAlt: "#464442",
  neutralQuaternary: "#4d4b49",
  neutralTertiaryAlt: "#6b6966",
  neutralTertiary: "#c8c8c8",
  neutralSecondary: "#d0d0d0",
  neutralSecondaryAlt: "#d0d0d0",
  neutralPrimaryAlt: "#dadada",
  neutralPrimary: "#ffffff",
  neutralDark: "#f4f4f4",
  black: "#f8f8f8",
  white: "#1b1a19",
} as const;

describe("normalizeColor", () => {
  it("expands three-digit hex and lowercases six-digit hex", () => {
    expect(normalizeColor("#FFF")).toBe("#ffffff");
    expect(normalizeColor("#0078D4")).toBe("#0078d4");
  });

  it("rejects values without a leading hash or with the wrong length", () => {
    expect(() => normalizeColor("0078d4")).toThrow(
      /3 or 6 digit hexadecimal/,
    );
    expect(() => normalizeColor("#12345")).toThrow(
      /3 or 6 digit hexadecimal/,
    );
  });
});

describe("generatePalette", () => {
  it("matches Fluent v8 for the default light preset", () => {
    const result = generatePalette(presets[0]);

    expect(result.inverted).toBe(false);
    expect(result.palette).toEqual(expectedLight);
  });

  it("matches Fluent v8 for the dark preset", () => {
    const result = generatePalette(presets[3]);

    expect(result.inverted).toBe(true);
    expect(result.palette).toEqual(expectedDark);
  });

  it("reports which seed color is invalid", () => {
    expect(() =>
      generatePalette({
        primary: "not-a-color",
        text: "#000000",
        background: "#ffffff",
      }),
    ).toThrow(/Primary color must be/);
  });
});
