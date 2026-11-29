import { useId } from "react";
import { normalizeColor, seedKeys } from "../theme/palette";
import type { SeedKey, ThemeSeed } from "../theme/palette";
import styles from "../ThemeDesigner.module.css";

const labels: Record<SeedKey, string> = {
  primary: "Primary",
  text: "Text",
  background: "Background",
};

export interface SeedControlsProps {
  seed: ThemeSeed;
  fieldErrors: Partial<Record<SeedKey, string>>;
  disabled?: boolean;
  onChange: (key: SeedKey, value: string) => void;
}

export function SeedControls({
  seed,
  fieldErrors,
  disabled = false,
  onChange,
}: SeedControlsProps) {
  const id = useId();

  return (
    <div className={styles.toolbar}>
      {seedKeys.map((key) => {
        let picker = "#000000";
        try {
          picker = normalizeColor(seed[key]);
        } catch {
          /* The adjacent hex field displays the validation error. */
        }

        const error = fieldErrors[key];
        const errorId = `${id}-${key}-error`;

        return (
          <fieldset key={key} className={styles.field}>
            <legend>{labels[key]} color</legend>
            <label>
              Color picker
              <input
                type="color"
                value={picker}
                disabled={disabled}
                aria-label={`${labels[key]} color picker`}
                onChange={(event) => onChange(key, event.target.value)}
              />
            </label>
            <label>
              Hex value
              <input
                type="text"
                value={seed[key]}
                disabled={disabled}
                spellCheck={false}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) => onChange(key, event.target.value)}
              />
            </label>
            {error && (
              <span id={errorId} className={styles.fieldError}>
                {error}
              </span>
            )}
          </fieldset>
        );
      })}
    </div>
  );
}
