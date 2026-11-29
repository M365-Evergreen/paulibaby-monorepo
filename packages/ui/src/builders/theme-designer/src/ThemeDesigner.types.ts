import type {
  ExportFormat,
  GeneratedTheme,
  ThemePreset,
  ThemeSeed,
} from "./theme";

export type {
  ExportFormat,
  GeneratedTheme,
  ThemePreset,
  ThemeSeed,
} from "./theme";

export interface ThemeDesignerProps {
  /** Controlled seed colors. When provided, pair with `onChange`. */
  value?: ThemeSeed;
  /** Initial seed colors for uncontrolled use. Defaults to the first preset. */
  defaultValue?: ThemeSeed;
  /** Called after a user changes a seed or selects a preset. */
  onChange?: (seed: ThemeSeed, theme: GeneratedTheme | null) => void;
  /** Called after a successful export copy or download. */
  onExport?: (output: string, format: ExportFormat) => void;
  /** Preset buttons to show. Pass an empty array to hide them. */
  presets?: readonly ThemePreset[];
  /** Export formats to offer. Defaults to JSON, CSS, and PowerShell. */
  formats?: readonly ExportFormat[];
  title?: string;
  description?: string;
  /** Base filename for downloads. Defaults to `fluent-theme`. */
  exportFilename?: string;
  showPreview?: boolean;
  showSwatches?: boolean;
  showExport?: boolean;
  disabled?: boolean;
  className?: string;
}
