import type { Palette } from "../theme/palette";
import styles from "../ThemeDesigner.module.css";

export interface ThemePreviewProps {
  palette: Palette;
  /** When provided, the "Theme export" link jumps to this element id. */
  exportId?: string;
}

export function ThemePreview({ palette, exportId }: ThemePreviewProps) {
  return (
    <div
      className={styles.preview}
      style={{ background: palette.white, color: palette.neutralPrimary }}
    >
      <h3>Theme live simulation</h3>
      <p>Preview of your generated foreground, background and brand colors.</p>
      <div className={styles.actions}>
        <button
          type="button"
          style={{
            background: palette.themePrimary,
            borderColor: palette.themePrimary,
            color: palette.white,
          }}
        >
          Primary button preview
        </button>
        <button
          type="button"
          style={{
            background: palette.white,
            borderColor: palette.neutralSecondary,
            color: palette.neutralPrimary,
          }}
        >
          Default button preview
        </button>
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            defaultChecked
            style={{ accentColor: palette.themePrimary }}
          />
          Active option
        </label>
      </div>
      {exportId ? (
        <a href={`#${exportId}`} style={{ color: palette.themePrimary }}>
          Theme export
        </a>
      ) : (
        <span style={{ color: palette.themePrimary }}>Theme export</span>
      )}
    </div>
  );
}
