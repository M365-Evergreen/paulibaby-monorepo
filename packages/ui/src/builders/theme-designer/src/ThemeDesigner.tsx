import { useCallback, useId, useMemo, useRef, useState } from "react";
import { ExportPanel } from "./components/ExportPanel";
import { PaletteSwatches } from "./components/PaletteSwatches";
import { SeedControls } from "./components/SeedControls";
import { ThemePreview } from "./components/ThemePreview";
import { useThemePalette } from "./hooks/useThemePalette";
import {
  generatePalette,
  normalizeColor,
  presets as defaultPresets,
  seedKeys,
} from "./theme";
import type {
  ExportFormat,
  GeneratedTheme,
  PaletteSlot,
  SeedKey,
  ThemeSeed,
} from "./theme";
import type { ThemeDesignerProps } from "./ThemeDesigner.types";
import { copyText } from "./utils/clipboard";
import styles from "./ThemeDesigner.module.css";

const defaultFormats: readonly ExportFormat[] = [
  "json",
  "css",
  "powershell",
];

/**
 * Fluent v8-compatible theme designer.
 *
 * The component is self-contained, but its styles consume the shared
 * `@paulibaby/ui/styles/tokens.css` custom properties when the host app imports
 * them.
 */
export function ThemeDesigner({
  value,
  defaultValue,
  onChange,
  onExport,
  presets: presetOptions = defaultPresets,
  formats = defaultFormats,
  title = "Fluent Theme Designer",
  description = "Generate the supplied 23-slot Microsoft Fluent palette. Preview changes do not change the app theme.",
  exportFilename = "fluent-theme",
  showPreview = true,
  showSwatches = true,
  showExport = true,
  disabled = false,
  className,
}: ThemeDesignerProps) {
  const [internalSeed, setInternalSeed] = useState<ThemeSeed>(
    () => defaultValue ?? defaultPresets[0],
  );
  const seed = value ?? internalSeed;
  const [format, setFormat] = useState<ExportFormat>("json");
  const [copyStatus, setCopyStatus] = useState("");
  const [copyError, setCopyError] = useState("");
  const copyRequest = useRef(0);
  const titleId = `theme-designer-${useId().replace(/:/g, "")}`;
  const descriptionId = `${titleId}-description`;
  const exportId = `${titleId}-export`;

  const availableFormats = formats.length > 0 ? formats : defaultFormats;
  const activeFormat = availableFormats.includes(format)
    ? format
    : availableFormats[0];

  const fieldErrors = useMemo(() => {
    const errors: Partial<Record<SeedKey, string>> = {};
    for (const key of seedKeys) {
      try {
        normalizeColor(seed[key]);
      } catch (reason) {
        errors[key] =
          reason instanceof Error
            ? reason.message
            : "Enter a 3 or 6 digit hexadecimal color.";
      }
    }
    return errors;
  }, [seed.primary, seed.text, seed.background]);

  const { theme, error } = useThemePalette(seed);

  const updateSeed = useCallback(
    (next: ThemeSeed) => {
      if (value === undefined) setInternalSeed(next);
      copyRequest.current++;
      setCopyStatus("");
      setCopyError("");

      let nextTheme: GeneratedTheme | null = null;
      try {
        nextTheme = generatePalette(next);
      } catch {
        nextTheme = null;
      }
      onChange?.(next, nextTheme);
    },
    [onChange, value],
  );

  const handleSeedChange = useCallback(
    (key: SeedKey, nextValue: string) => {
      updateSeed({ ...seed, [key]: nextValue });
    },
    [seed, updateSeed],
  );

  const handleCopy = useCallback(
    async (slot: PaletteSlot, swatch: string) => {
      const request = ++copyRequest.current;
      try {
        await copyText(swatch);
        if (request === copyRequest.current) {
          setCopyStatus(`Copied ${slot}`);
          setCopyError("");
        }
      } catch {
        if (request === copyRequest.current) {
          setCopyStatus("");
          setCopyError(
            "Could not copy the color. Check clipboard permissions.",
          );
        }
      }
    },
    [],
  );

  const handleFormatChange = useCallback((next: ExportFormat) => {
    copyRequest.current++;
    setFormat(next);
    setCopyStatus("");
    setCopyError("");
  }, []);

  const combinedError = error || copyError;

  return (
    <section
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <header className={styles.header}>
        <h2 id={titleId}>{title}</h2>
        <p id={descriptionId}>{description}</p>
      </header>

      {combinedError && (
        <p className={styles.error} role="alert">
          {combinedError}
        </p>
      )}

      {presetOptions.length > 0 && (
        <div className={styles.presets} role="group" aria-label="Theme presets">
          {presetOptions.map((preset) => (
            <button
              key={preset.name}
              type="button"
              disabled={disabled}
              onClick={() =>
                updateSeed({
                  primary: preset.primary,
                  text: preset.text,
                  background: preset.background,
                })
              }
            >
              {preset.name}
            </button>
          ))}
        </div>
      )}

      <SeedControls
        seed={seed}
        fieldErrors={fieldErrors}
        disabled={disabled}
        onChange={handleSeedChange}
      />

      {showPreview && theme && (
        <ThemePreview
          palette={theme.palette}
          exportId={showExport ? exportId : undefined}
        />
      )}

      {showSwatches && theme && (
        <PaletteSwatches
          palette={theme.palette}
          disabled={disabled}
          onCopy={handleCopy}
        />
      )}

      {copyStatus && (
        <p className={styles.status} role="status">
          {copyStatus}
        </p>
      )}

      {showExport && (
        <ExportPanel
          id={exportId}
          palette={theme?.palette ?? null}
          inverted={theme?.inverted ?? false}
          formats={availableFormats}
          format={activeFormat}
          onFormatChange={handleFormatChange}
          filename={exportFilename}
          disabled={disabled}
          onExport={onExport}
        />
      )}
    </section>
  );
}

export default ThemeDesigner;
