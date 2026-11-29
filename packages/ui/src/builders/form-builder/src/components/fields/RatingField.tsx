/**
 * Rating Field Component
 */

import type { RatingFieldConfig, FieldComponentProps } from '../../types';
import { BaseField } from './BaseField';
import styles from './RatingField.module.css';

import { Icon } from 'lucide-react';

const ICONS = {
  star: { empty: <Icon name="Star" size={16} />, full: <Icon name="Star" size={16} /> },
  heart: { empty: <Icon name="Heart" size={16} />, full: <Icon name="Heart" size={16} /> },
  thumb: { empty: <Icon name="ThumbsUp" size={16} />, full: <Icon name="ThumbsUp" size={16} /> },
};

export function RatingField({
  config,
  value,
  onChange,
  error,
  disabled,
  readOnly,
  id: _id,
}: FieldComponentProps) {
  const ratingConfig = config as RatingFieldConfig;
  const rating = (value as number) || 0;
  const maxRating = ratingConfig.maxRating || 5;
  const iconSet = ICONS[ratingConfig.icon || 'star'];
  const allowHalf = ratingConfig.allowHalf || false;

  const handleClick = (clickedRating: number) => {
    if (disabled || readOnly) return;
    onChange(clickedRating);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled || readOnly) return;

    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        e.preventDefault();
        onChange(Math.min(maxRating, rating + (allowHalf ? 0.5 : 1)));
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        e.preventDefault();
        onChange(Math.max(0, rating - (allowHalf ? 0.5 : 1)));
        break;
      case 'Home':
        e.preventDefault();
        onChange(0);
        break;
      case 'End':
        e.preventDefault();
        onChange(maxRating);
        break;
    }
  };

  const renderStars = () => {
    const stars = [];
    for (let i = 1; i <= maxRating; i++) {
      const isFull = rating >= i;
      const isHalf = allowHalf && rating >= i - 0.5 && rating < i;

      stars.push(
        <button
          key={i}
          type="button"
          className={`${styles.star} ${isFull ? styles.filled : ''} ${isHalf ? styles.half : ''} ${disabled || readOnly ? styles.disabled : ''}`}
          onClick={() => handleClick(i)}
          onKeyDown={handleKeyDown}
          disabled={disabled || readOnly}
          aria-label={`Rate ${i} out of ${maxRating}`}
          aria-pressed={isFull}
          role="radio"
          aria-checked={isFull}
          tabIndex={disabled || readOnly ? -1 : i === Math.ceil(rating) || (rating === 0 && i === 1) ? 0 : -1}
        >
          <span className={styles.starInner} aria-hidden="true">
            {isHalf ? (
              <>
                <span className={styles.halfFull}>{iconSet.full}</span>
                <span className={styles.halfEmpty}>{iconSet.empty}</span>
              </>
            ) : (
              isFull ? iconSet.full : iconSet.empty
            )}
          </span>
        </button>
      );
    }
    return stars;
  };

  const fieldId = _id || config.id;

  return (
    <BaseField
      config={config}
      value={value}
      onChange={onChange}
      error={error}
      disabled={disabled}
      readOnly={readOnly}
      id={fieldId}
      label={config.label}
      helpText={config.helpText}
      required={config.required}
    >
      <div className={styles.ratingContainer} role="radiogroup" aria-label={config.label} aria-invalid={error ? 'true' : 'false'}>
        <div className={styles.stars}>{renderStars()}</div>
        <div className={styles.valueDisplay} aria-live="polite">
          {rating > 0 ? `${rating} / ${maxRating}` : 'Not rated'}
        </div>
      </div>
    </BaseField>
  );
}