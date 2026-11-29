/**
 * File Upload Field Component
 */

import React, { useCallback, useRef, useState } from 'react';
import type { FileUploadFieldConfig, FieldComponentProps } from '../../types';
import { BaseField } from './BaseField';
import styles from './FileUploadField.module.css';
import { Icon } from 'lucide-react';

export function FileUploadField({
  config,
  value,
  onChange,
  error,
  disabled,
  readOnly,
  id,
}: FieldComponentProps) {
  const fileConfig = config as FileUploadFieldConfig;
  const fieldId = id || config.id;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<File[]>([]);

  // Sync files with value prop
  React.useEffect(() => {
    if (value instanceof FileList) {
      setFiles(Array.from(value));
    } else if (Array.isArray(value)) {
      setFiles(value);
    } else if (value) {
      setFiles([value as File]);
    }
  }, [value]);

  const validateFiles = useCallback(
    (newFiles: File[]): File[] => {
      const validFiles: File[] = [];
      const errors: string[] = [];

      for (const file of newFiles) {
        // Check file type
        if (fileConfig.accept && fileConfig.accept.length > 0) {
          const isValidType = fileConfig.accept.some((type) => {
            if (type.endsWith('/*')) {
              return file.type.startsWith(type.slice(0, -1));
            }
            return file.type === type || file.name.endsWith(type);
          });
          if (!isValidType) {
            errors.push(`${file.name}: Invalid file type`);
            continue;
          }
        }

        // Check file size
        if (fileConfig.maxSize) {
          const maxBytes = fileConfig.maxSize * 1024 * 1024;
          if (file.size > maxBytes) {
            errors.push(`${file.name}: File too large (max ${fileConfig.maxSize}MB)`);
            continue;
          }
        }

        validFiles.push(file);
      }

      if (errors.length > 0) {
        onChange(validFiles.length > 0 ? (fileConfig.multiple ? validFiles : validFiles[0]) : null);
        // Error will be handled by parent validation
      }

      return validFiles;
    },
    [fileConfig, onChange]
  );

  const handleFileSelect = useCallback(
    (newFiles: FileList | File[]) => {
      const fileArray = newFiles instanceof FileList ? Array.from(newFiles) : newFiles;
      const validated = validateFiles(fileArray);

      if (fileConfig.multiple) {
        const combined = [...files, ...validated].slice(0, fileConfig.maxFiles);
        setFiles(combined);
        onChange(combined);
      } else {
        setFiles(validated.slice(0, 1));
        onChange(validated[0] || null);
      }
    },
    [files, fileConfig, onChange, validateFiles]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && !readOnly) {
      setDragging(true);
    }
  }, [disabled, readOnly]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragging(false);

      if (!disabled && !readOnly && e.dataTransfer.files.length > 0) {
        handleFileSelect(e.dataTransfer.files);
      }
    },
    [disabled, readOnly, handleFileSelect]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        handleFileSelect(e.target.files);
      }
      // Reset input to allow selecting same file again
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    },
    [handleFileSelect]
  );

  const removeFile = useCallback(
    (index: number) => {
      const newFiles = files.filter((_, i) => i !== index);
      setFiles(newFiles);
      onChange(fileConfig.multiple ? newFiles : newFiles[0] || null);
    },
    [files, fileConfig, onChange]
  );

  const clearFiles = useCallback(() => {
    setFiles([]);
    onChange(fileConfig.multiple ? [] : null);
  }, [fileConfig, onChange]);

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (file: File): React.ReactNode => {
    if (file.type.startsWith('image/')) return <Icon name="Image" size={16} />;
    if (file.type.startsWith('video/')) return <Icon name="Film" size={16} />;
    if (file.type.startsWith('audio/')) return <Icon name="Music" size={16} />;
    if (file.type === 'application/pdf') return <Icon name="File" size={16} />;
    if (file.type.includes('word') || file.name.endsWith('.doc') || file.name.endsWith('.docx'))
      return <Icon name="File" size={16} />;
    if (file.type.includes('excel') || file.name.endsWith('.xls') || file.name.endsWith('.xlsx'))
      return <Icon name="BarChart" size={16} />;
    if (file.type.includes('zip') || file.name.endsWith('.zip') || file.name.endsWith('.rar'))
      return <Icon name="Box" size={16} />;
    return <Icon name="Paperclip" size={16} />;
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
      <div
        className={`${styles.dropZone} ${dragging ? styles.dragging : ''} ${disabled || readOnly ? styles.disabled : ''} ${
          files.length > 0 ? styles.hasFiles : ''
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !disabled && !readOnly && fileInputRef.current?.click()}
        role="button"
        tabIndex={disabled || readOnly ? -1 : 0}
        aria-label="File upload drop zone"
        aria-describedby={config.helpText ? `${fieldId}-help` : undefined}
      >
        <input
          ref={fileInputRef}
          type="file"
          className={styles.fileInput}
          id={fieldId}
          multiple={fileConfig.multiple}
          accept={fileConfig.accept?.join(',')}
          onChange={handleInputChange}
          disabled={disabled || readOnly}
          aria-hidden="true"
        />

        {files.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.icon}>📁</div>
            <p className={styles.text}>
              {fileConfig.multiple ? 'Drag & drop files here, or click to browse' : 'Drag & drop a file here, or click to browse'}
            </p>
            {fileConfig.accept && fileConfig.accept.length > 0 && (
              <p className={styles.acceptedTypes}>
                Accepted: {fileConfig.accept.join(', ')}
              </p>
            )}
            {fileConfig.maxSize && (
              <p className={styles.maxSize}>Max size: {fileConfig.maxSize} MB</p>
            )}
          </div>
        ) : (
          <div className={styles.fileList}>
            {files.map((file, index) => (
              <div key={`${file.name}-${index}`} className={styles.fileItem}>
                <span className={styles.fileIcon}>{getFileIcon(file)}</span>
                <div className={styles.fileInfo}>
                  <span className={styles.fileName} title={file.name}>
                    {file.name}
                  </span>
                  <span className={styles.fileSize}>{formatFileSize(file.size)}</span>
                </div>
                <button
                  type="button"
                  className={styles.removeButton}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    removeFile(index);
                  }}
                  disabled={disabled || readOnly}
                  aria-label={`Remove ${file.name}`}
                >
                  <Icon name="X" size={16} />
                </button>
              </div>
            ))}
            {!fileConfig.multiple || (fileConfig.maxFiles && files.length >= fileConfig.maxFiles) ? null : (
              <button
                type="button"
                className={styles.addMoreButton}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                disabled={disabled || readOnly}
              >
                + Add more
              </button>
            )}
            {fileConfig.multiple && files.length > 1 && (
              <button
                type="button"
                className={styles.clearButton}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  clearFiles();
                }}
                disabled={disabled || readOnly}
              >
                Clear all
              </button>
            )}
          </div>
        )}
      </div>
    </BaseField>
  );
}