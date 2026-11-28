/**
 * Rating Config Panel
 */

import type { FieldConfigPanelProps } from '../../../types';
import styles from './ConfigPanels.module.css';

export function RatingConfigPanel({ config, onChange }: FieldConfigPanelProps) {
  const ratingConfig = config as any;

  return (
    <div className={styles.panel}>
      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>Rating Settings</h4>
        <div className={styles.field}>
          <label htmlFor="rating-maxRating" className={styles.label}>Max Rating</label>
          <input
            id="rating-maxRating"
            type="number"
            className={styles.input}
            value={ratingConfig.maxRating || 5}
            onChange={(e) => onChange({ maxRating: Number(e.target.value) || 5 })}
            min={1}
            max={10}
          />
        </div>
        <div className={styles.field}>
          <label htmlFor="rating-icon" className={styles.label}>Icon</label>
          <select
            id="rating-icon"
            className={styles.select}
            value={ratingConfig.icon || 'star'}
            onChange={(e) => onChange({ icon: e.target.value as 'star' | 'heart' | 'thumb' })}
          >
            <option value="star">⭐ Star</option>
            <option value="heart">♥️ Heart</option>
            <option value="thumb">👍 Thumb</option>
          </select>
        </div>
        <div className={styles.field}>
          <label className={styles.checkboxLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={ratingConfig.allowHalf}
              onChange={(e) => onChange({ allowHalf: e.target.checked })}
            />
            <span className={styles.checkboxText}>Allow half ratings</span>
          </label>
        </div>
      </div>
    </div>
  );
}