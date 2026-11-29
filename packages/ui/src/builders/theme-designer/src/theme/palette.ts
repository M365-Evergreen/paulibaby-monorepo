/**
 * Fluent UI v8-compatible 23-slot palette generation.
 *
 * The shade algorithm is derived from Microsoft Fluent UI v8
 * (`@fluentui/react`), Copyright (c) Microsoft Corporation, licensed under
 * the MIT License. See NOTICE.md for details.
 *
 * This module is intentionally self-contained: it has no imports so it can be
 * consumed by React apps and exercised directly with `node --test`.
 */

const MAX_COLOR_RGB = 255;
const MAX_COLOR_SATURATION = 100;
const MAX_COLOR_VALUE = 100;

export interface Color {
  r: number;
  g: number;
  b: number;
  h: number;
  s: number;
  v: number;
  /** Six hexadecimal digits without the leading `#`. */
  hex: string;
  /** Six hexadecimal digits with the leading `#`. */
  str: string;
}

function clamp(value: number, max: number, min = 0): number {
  return value < min ? min : value > max ? max : value;
}

/**
 * Normalizes a 3- or 6-digit hexadecimal color to lowercase `#rrggbb`.
 * Throws a user-facing error for any other input.
 */
export function normalizeColor(value: string): string {
  const text = value.trim();
  if (/^#[\da-f]{3}$/i.test(text)) {
    return `#${[...text.slice(1)]
      .map((character) => character + character)
      .join("")}`.toLowerCase();
  }
  if (/^#[\da-f]{6}$/i.test(text)) return text.toLowerCase();
  throw new Error(
    "Enter a 3 or 6 digit hexadecimal color, for example #0078d4.",
  );
}

function rgb2hsv(
  r: number,
  g: number,
  b: number,
): { h: number; s: number; v: number } {
  let h = 0;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  if (delta === 0) {
    h = 0;
  } else if (r === max) {
    h = ((g - b) / delta) % 6;
  } else if (g === max) {
    h = (b - r) / delta + 2;
  } else {
    h = (r - g) / delta + 4;
  }

  h = Math.round(h * 60);
  if (h < 0) h += 360;

  const s = Math.round((max === 0 ? 0 : delta / max) * 100);
  const v = Math.round((max / MAX_COLOR_RGB) * 100);
  return { h, s, v };
}

function hsv2rgb(
  h: number,
  s: number,
  v: number,
): { r: number; g: number; b: number } {
  const saturation = s / 100;
  const value = v / 100;
  const c = value * saturation;
  const normalizedHue = ((h % 360) + 360) % 360;
  const hh = normalizedHue / 60;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const m = value - c;

  let rgb: [number, number, number] = [0, 0, 0];
  switch (Math.floor(hh)) {
    case 0:
      rgb = [c, x, 0];
      break;
    case 1:
      rgb = [x, c, 0];
      break;
    case 2:
      rgb = [0, c, x];
      break;
    case 3:
      rgb = [0, x, c];
      break;
    case 4:
      rgb = [x, 0, c];
      break;
    case 5:
      rgb = [c, 0, x];
      break;
  }

  return {
    r: Math.round(MAX_COLOR_RGB * (rgb[0] + m)),
    g: Math.round(MAX_COLOR_RGB * (rgb[1] + m)),
    b: Math.round(MAX_COLOR_RGB * (rgb[2] + m)),
  };
}

function hsv2hsl(
  h: number,
  s: number,
  v: number,
): { h: number; s: number; l: number } {
  const saturation = s / MAX_COLOR_SATURATION;
  const value = v / MAX_COLOR_VALUE;
  let l = (2 - saturation) * value;
  let sl = saturation * value;
  sl /= l <= 1 ? l : 2 - l;
  sl = sl || 0;
  l /= 2;
  return { h, s: sl * 100, l: l * 100 };
}

function rgb2hex(r: number, g: number, b: number): string {
  const toHex = (value: number): string => {
    const clamped = clamp(value, MAX_COLOR_RGB);
    const hex = clamped.toString(16);
    return hex.length === 1 ? `0${hex}` : hex;
  };
  return [toHex(r), toHex(g), toHex(b)].join("");
}

function getColorFromRGBA(r: number, g: number, b: number): Color {
  const { h, s, v } = rgb2hsv(r, g, b);
  const hex = rgb2hex(r, g, b);
  return { r, g, b, h, s, v, hex, str: `#${hex}` };
}

/** Parses a 3- or 6-digit hex color, returning `null` when invalid. */
export function getColorFromString(value: string): Color | null {
  let hex: string;
  try {
    hex = normalizeColor(value);
  } catch {
    return null;
  }
  return getColorFromRGBA(
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  );
}

/* -------------------------------------------------------------------------- */
/* Fluent shade tables                                                        */
/* -------------------------------------------------------------------------- */

const WhiteShadeTableBG = [0.027, 0.043, 0.082, 0.145, 0.184, 0.216, 0.349, 0.537];
const BlackTintTableBG = [0.537, 0.45, 0.349, 0.216, 0.184, 0.145, 0.082, 0.043];
const WhiteShadeTable = [0.537, 0.349, 0.216, 0.184, 0.145, 0.082, 0.043, 0.027];
const BlackTintTable = [0.537, 0.45, 0.349, 0.216, 0.184, 0.145, 0.082, 0.043];
const LumTintTable = [0.88, 0.77, 0.66, 0.55, 0.44, 0.33, 0.22, 0.11];
const LumShadeTable = [0.11, 0.22, 0.33, 0.44, 0.55, 0.66, 0.77, 0.88];
const ColorTintTable = [0.96, 0.84, 0.7, 0.4, 0.12];
const ColorShadeTable = [0.1, 0.24, 0.44];

const LowLuminanceThreshold = 0.2;
const HighLuminanceThreshold = 0.8;

export const Shade = {
  Unshaded: 0,
  Shade1: 1,
  Shade2: 2,
  Shade3: 3,
  Shade4: 4,
  Shade5: 5,
  Shade6: 6,
  Shade7: 7,
  Shade8: 8,
} as const;

export type Shade = (typeof Shade)[keyof typeof Shade];

export function isValidShade(shade: number): shade is Shade {
  return (
    typeof shade === "number" && shade >= Shade.Unshaded && shade <= Shade.Shade8
  );
}

function isBlack(color: Color): boolean {
  return color.r === 0 && color.g === 0 && color.b === 0;
}

function isWhite(color: Color): boolean {
  return (
    color.r === MAX_COLOR_RGB &&
    color.g === MAX_COLOR_RGB &&
    color.b === MAX_COLOR_RGB
  );
}

function darken(
  hsv: { h: number; s: number; v: number },
  factor: number,
): { h: number; s: number; v: number } {
  return {
    h: hsv.h,
    s: hsv.s,
    v: clamp(hsv.v - hsv.v * factor, 100, 0),
  };
}

function lighten(
  hsv: { h: number; s: number; v: number },
  factor: number,
): { h: number; s: number; v: number } {
  return {
    h: hsv.h,
    s: clamp(hsv.s - hsv.s * factor, 100, 0),
    v: clamp(hsv.v + (100 - hsv.v) * factor, 100, 0),
  };
}

/** Returns true when the color is dark according to HSL luminance. */
export function isDark(color: Color): boolean {
  return hsv2hsl(color.h, color.s, color.v).l < 50;
}

/** Generates the requested shade of a color. */
export function getShade(
  color: Color,
  shade: number,
  isInverted = false,
): Color {
  if (shade === Shade.Unshaded || !isValidShade(shade)) return color;

  const hsl = hsv2hsl(color.h, color.s, color.v);
  let hsv = { h: color.h, s: color.s, v: color.v };
  const tableIndex = shade - 1;

  let soften = lighten;
  let strongen = darken;
  if (isInverted) {
    soften = darken;
    strongen = lighten;
  }

  if (isWhite(color)) {
    hsv = darken(hsv, WhiteShadeTable[tableIndex]);
  } else if (isBlack(color)) {
    hsv = lighten(hsv, BlackTintTable[tableIndex]);
  } else if (hsl.l / 100 > HighLuminanceThreshold) {
    hsv = strongen(hsv, LumShadeTable[tableIndex]);
  } else if (hsl.l / 100 < LowLuminanceThreshold) {
    hsv = soften(hsv, LumTintTable[tableIndex]);
  } else if (tableIndex < ColorTintTable.length) {
    hsv = soften(hsv, ColorTintTable[tableIndex]);
  } else {
    hsv = strongen(hsv, ColorShadeTable[tableIndex - ColorTintTable.length]);
  }

  const rgb = hsv2rgb(hsv.h, hsv.s, hsv.v);
  return getColorFromRGBA(rgb.r, rgb.g, rgb.b);
}

/**
 * Generates a background shade. The provided color is guaranteed to be the
 * darkest or lightest one, depending on the inversion flag.
 */
export function getBackgroundShade(
  color: Color,
  shade: number,
  isInverted = false,
): Color {
  if (shade === Shade.Unshaded || !isValidShade(shade)) return color;

  let hsv = { h: color.h, s: color.s, v: color.v };
  const tableIndex = shade - 1;

  if (!isInverted) {
    hsv = darken(hsv, WhiteShadeTableBG[tableIndex]);
  } else {
    hsv = lighten(
      hsv,
      BlackTintTableBG[BlackTintTableBG.length - 1 - tableIndex],
    );
  }

  const rgb = hsv2rgb(hsv.h, hsv.s, hsv.v);
  return getColorFromRGBA(rgb.r, rgb.g, rgb.b);
}

/* -------------------------------------------------------------------------- */
/* Palette definition                                                         */
/* -------------------------------------------------------------------------- */

export const paletteSlots = [
  "themePrimary",
  "themeLighterAlt",
  "themeLighter",
  "themeLight",
  "themeTertiary",
  "themeSecondary",
  "themeDarkAlt",
  "themeDark",
  "themeDarker",
  "neutralLighterAlt",
  "neutralLighter",
  "neutralLight",
  "neutralQuaternaryAlt",
  "neutralQuaternary",
  "neutralTertiaryAlt",
  "neutralTertiary",
  "neutralSecondary",
  "neutralSecondaryAlt",
  "neutralPrimaryAlt",
  "neutralPrimary",
  "neutralDark",
  "black",
  "white",
] as const;

export type PaletteSlot = (typeof paletteSlots)[number];
export type Palette = Record<PaletteSlot, string>;

export const seedKeys = ["primary", "text", "background"] as const;
export type SeedKey = (typeof seedKeys)[number];
export type ThemeSeed = Record<SeedKey, string>;

export interface ThemePreset extends ThemeSeed {
  name: string;
}

export interface GeneratedTheme {
  palette: Palette;
  inverted: boolean;
}

export const presets: readonly ThemePreset[] = [
  {
    name: "Fluent Light",
    primary: "#0078d4",
    text: "#323130",
    background: "#ffffff",
  },
  {
    name: "Teams Purple",
    primary: "#6264a7",
    text: "#242424",
    background: "#f5f5f5",
  },
  {
    name: "SharePoint Teal",
    primary: "#008272",
    text: "#333333",
    background: "#ffffff",
  },
  {
    name: "Fluent Dark",
    primary: "#2899f5",
    text: "#ffffff",
    background: "#1b1a19",
  },
  {
    name: "PowerApps Crimson",
    primary: "#b4009e",
    text: "#252423",
    background: "#faf9f8",
  },
  {
    name: "Emerald Green",
    primary: "#107c41",
    text: "#323130",
    background: "#ffffff",
  },
];

function parseSeedColor(value: string, label: string): Color {
  const color = getColorFromString(value);
  if (!color) {
    throw new Error(
      `${label} must be a 3 or 6 digit hexadecimal color, for example #0078d4.`,
    );
  }
  return color;
}

/** Generates the 23-slot Fluent palette for the three seed colors. */
export function generatePalette(seed: ThemeSeed): GeneratedTheme {
  const primary = parseSeedColor(seed.primary, "Primary color");
  const text = parseSeedColor(seed.text, "Text color");
  const background = parseSeedColor(seed.background, "Background color");
  const inverted = isDark(background);

  const shade = (color: Color, value: number): string =>
    getShade(color, value, inverted).str;
  const backgroundShade = (color: Color, value: number): string =>
    getBackgroundShade(color, value, inverted).str;

  const palette: Palette = {
    themePrimary: shade(primary, Shade.Unshaded),
    themeLighterAlt: shade(primary, Shade.Shade1),
    themeLighter: shade(primary, Shade.Shade2),
    themeLight: shade(primary, Shade.Shade3),
    themeTertiary: shade(primary, Shade.Shade4),
    themeSecondary: shade(primary, Shade.Shade5),
    themeDarkAlt: shade(primary, Shade.Shade6),
    themeDark: shade(primary, Shade.Shade7),
    themeDarker: shade(primary, Shade.Shade8),
    neutralLighterAlt: backgroundShade(background, Shade.Shade1),
    neutralLighter: backgroundShade(background, Shade.Shade2),
    neutralLight: backgroundShade(background, Shade.Shade3),
    neutralQuaternaryAlt: backgroundShade(background, Shade.Shade4),
    neutralQuaternary: backgroundShade(background, Shade.Shade5),
    neutralTertiaryAlt: backgroundShade(background, Shade.Shade6),
    neutralTertiary: shade(text, Shade.Shade3),
    neutralSecondary: shade(text, Shade.Shade4),
    neutralSecondaryAlt: shade(text, Shade.Shade4),
    neutralPrimaryAlt: shade(text, Shade.Shade5),
    neutralPrimary: shade(text, Shade.Unshaded),
    neutralDark: shade(text, Shade.Shade7),
    black: shade(text, Shade.Shade8),
    white: backgroundShade(background, Shade.Unshaded),
  };

  return { palette, inverted };
}

/* -------------------------------------------------------------------------- */
/* Export                                                                     */
/* -------------------------------------------------------------------------- */

export type ExportFormat = "json" | "css" | "powershell";

/** Validates and normalizes every slot in a generated palette. */
export function validatePalette(value: Record<string, unknown>): Palette {
  const output = {} as Palette;
  for (const slot of paletteSlots) {
    const slotValue = value[slot];
    if (typeof slotValue !== "string") {
      throw new Error(`Fluent did not generate ${slot}.`);
    }
    output[slot] = normalizeColor(slotValue);
  }
  return output;
}

/** Serializes a palette as JSON, CSS custom properties, or SharePoint PowerShell. */
export function exportPalette(
  palette: Palette,
  format: ExportFormat,
  inverted: boolean,
): string {
  const entries = paletteSlots.map(
    (slot) => [slot, normalizeColor(palette[slot])] as const,
  );

  if (format === "json") {
    return JSON.stringify(Object.fromEntries(entries), null, 2);
  }
  if (format === "css") {
    return `:root {\n${entries
      .map(([key, value]) => `  --${key}: ${value};`)
      .join("\n")}\n}`;
  }
  return `$palette = @{\n${entries
    .map(([key, value]) => `  "${key}" = "${value}"`)
    .join(";\n")}\n\n# Review before running in SharePoint Online PowerShell:\n# Add-SPOTheme -Name "Custom Brand Theme" -Palette $palette -IsInverted $${inverted ? "true" : "false"}`;
}
