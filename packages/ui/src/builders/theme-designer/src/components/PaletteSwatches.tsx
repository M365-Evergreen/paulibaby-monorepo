import { paletteSlots } from "../theme/palette";
import type { Palette, PaletteSlot } from "../theme/palette";
import styles from "../ThemeDesigner.module.css";

export interface PaletteSwatchesProps {
  palette: Palette;
  disabled?: boolean;
  onCopy: (slot: PaletteSlot, value: string) => void;
}

export function PaletteSwatches({
  palette,
  disabled = false,
  onCopy,
}: PaletteSwatchesProps) {
  return (
    <div className={styles.swatches}>
      {paletteSlots.map((slot) => (
        <button
          key={slot}
          type="button"
          className={styles.swatch}
          disabled={disabled}
          aria-label={`Copy ${slot} ${palette[slot]}`}
          onClick={() => onCopy(slot, palette[slot])}
        >
          <span
            className={styles.swatchColor}
            style={{ background: palette[slot] }}
          />
          <span className={styles.swatchName}>{slot}</span>
          <span className={styles.swatchValue}>{palette[slot]}</span>
        </button>
      ))}
    </div>
  );
}
