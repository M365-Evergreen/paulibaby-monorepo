/**
 * Signature Field Component
 */

import React, { useRef, useEffect, useState } from 'react';
import type { SignatureFieldConfig, FieldComponentProps } from '../../types';
import { BaseField } from './BaseField';
import styles from './SignatureField.module.css';

export function SignatureField({
  config,
  value,
  onChange,
  error,
  disabled,
  readOnly,
  id,
}: FieldComponentProps) {
  const signatureConfig = config as SignatureFieldConfig;
  const fieldId = id || config.id;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    // Set background
    ctx.fillStyle = signatureConfig.backgroundColor || '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);

    // Load existing signature
    if (value && typeof value === 'string' && value.startsWith('data:')) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, rect.width, rect.height);
      };
      img.src = value;
    }
  }, [value, signatureConfig.backgroundColor]);

  const getCanvasPoint = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    let clientX: number, clientY: number;

    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (disabled || readOnly) return;
    e.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const point = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.strokeStyle = signatureConfig.penColor || '#000000';
    ctx.lineWidth = signatureConfig.penWidth || 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || disabled || readOnly) return;
    e.preventDefault();

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const point = getCanvasPoint(e);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL('image/png');
    setSignatureDataUrl(dataUrl);
    onChange(dataUrl);
    setIsDrawing(false);
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    ctx.fillStyle = signatureConfig.backgroundColor || '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);

    setSignatureDataUrl(null);
    onChange(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!isDrawing) {
        startDrawing(e as any);
      } else {
        stopDrawing();
      }
    } else if (e.key === 'Escape') {
      stopDrawing();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      clearSignature();
    }
  };

  return (
    <BaseField
      config={config}
      value={value}
      onChange={onChange}
      error={error}
      disabled={disabled}
      readOnly={readOnly}
      id={id}
      label={config.label}
      helpText={config.helpText}
      required={config.required}
    >
      <div className={styles.signatureWrapper}>
        <canvas
          ref={canvasRef}
          className={`${styles.canvas} ${disabled || readOnly ? styles.disabled : ''} ${isDrawing ? styles.drawing : ''}`}
          width={400}
          height={200}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          onKeyDown={handleKeyDown}
          tabIndex={disabled || readOnly ? -1 : 0}
          role="img"
          aria-label="Signature pad"
          aria-describedby={config.helpText ? `${fieldId}-help` : undefined}
        />
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.clearButton}
            onClick={clearSignature}
            disabled={disabled || readOnly || !signatureDataUrl && !value}
            aria-label="Clear signature"
          >
            Clear
          </button>
          {signatureDataUrl || value ? (
            <span className={styles.status}>
              <Icon name="Check" size={16} /> Signature captured
            </span>
          ) : (
            <span className={styles.hint}>Draw your signature above</span>
          )}
        </div>
      </div>
    </BaseField>
  );
}