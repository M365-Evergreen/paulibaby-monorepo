import { useMemo } from "react";
import { generatePalette } from "../theme/palette";
import type { GeneratedTheme, ThemeSeed } from "../theme/palette";

export interface ThemePaletteResult {
  theme: GeneratedTheme | null;
  error: string;
}

/** Generates a palette for the given seed, returning a user-facing error. */
export function useThemePalette(seed: ThemeSeed): ThemePaletteResult {
  return useMemo(() => {
    try {
      return { theme: generatePalette(seed), error: "" };
    } catch (reason) {
      return {
        theme: null,
        error:
          reason instanceof Error
            ? reason.message
            : "Could not generate the palette.",
      };
    }
  }, [seed.primary, seed.text, seed.background]);
}
