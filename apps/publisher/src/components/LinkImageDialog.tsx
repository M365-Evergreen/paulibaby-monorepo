import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useTiptap } from '@tiptap/react';
import { X } from 'lucide-react';
import styles from './Dialog.module.css';

export type DialogMode = 'link' | 'image' | null;

export interface LinkImageDialogProps {
  mode: DialogMode;
  onClose: () => void;
}

const ASCII_CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;
const NUMERIC_HTML_ENTITY_RE = /&#(?:\d+|x[0-9a-f]+);?/i;

function decodeBasicHtmlEntities(value: string): string {
  return value
    .replace(/&#(\d+);?/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : '';
    })
    .replace(
      /&(colon|tab|newline|amp|lt|gt|quot|apos);/gi,
      (match, name: string) => {
        switch (name.toLowerCase()) {
          case 'colon':
            return ':';
          case 'tab':
            return '\t';
          case 'newline':
            return '\n';
          case 'amp':
            return '&';
          case 'lt':
            return '<';
          case 'gt':
            return '>';
          case 'quot':
            return '"';
          case 'apos':
            return "'";
          default:
            return match;
        }
      },
    );
}

function hasDisallowedScheme(candidate: string): boolean {
  const colonIndex = candidate.indexOf(':');
  if (colonIndex === -1) {
    return false;
  }

  const firstDelimiter = candidate.search(/[/?#]/);
  if (firstDelimiter !== -1 && colonIndex > firstDelimiter) {
    return false;
  }

  const scheme = candidate.slice(0, colonIndex).replace(/\s+/g, '').toLowerCase();
  if (scheme === 'http' || scheme === 'https' || scheme === 'mailto') {
    return false;
  }

  // Allow scheme-less host:port such as example.org:8080/guide
  const afterColon = candidate.slice(colonIndex + 1);
  if (/^\d+(?:[/?#]|$)/.test(afterColon) && !/\s/.test(candidate.slice(0, colonIndex))) {
    return false;
  }

  return true;
}

export function normalizeLinkUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  if (
    ASCII_CONTROL_CHAR_RE.test(trimmed) ||
    NUMERIC_HTML_ENTITY_RE.test(trimmed)
  ) {
    return null;
  }

  const decoded = decodeBasicHtmlEntities(trimmed);
  if (ASCII_CONTROL_CHAR_RE.test(decoded)) {
    return null;
  }

  if (trimmed.includes('\\') || decoded.includes('\\')) {
    return null;
  }

  if (hasDisallowedScheme(trimmed) || hasDisallowedScheme(decoded)) {
    return null;
  }

  const lower = trimmed.toLowerCase();
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//') || /\s/.test(trimmed)) {
      return null;
    }
    try {
      const parsed = new URL(trimmed, 'https://example.invalid');
      return parsed.origin === 'https://example.invalid' ? trimmed : null;
    } catch {
      return null;
    }
  }

  if (trimmed.startsWith('#')) {
    if (/\s/.test(trimmed)) {
      return null;
    }
    try {
      new URL(trimmed, 'https://example.invalid');
      return trimmed;
    } catch {
      return null;
    }
  }

  if (/\s/.test(trimmed)) {
    return null;
  }

  if (lower.startsWith('mailto:')) {
    try {
      const parsed = new URL(trimmed);
      const address = parsed.pathname.trim();
      return parsed.protocol === 'mailto:' && address.includes('@')
        ? trimmed
        : null;
    } catch {
      return null;
    }
  }

  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      return (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        parsed.hostname.length > 0
        ? trimmed
        : null;
    } catch {
      return null;
    }
  }

  try {
    const candidate = `https://${trimmed}`;
    const parsed = new URL(candidate);
    if (
      parsed.protocol !== 'https:' ||
      !parsed.hostname ||
      (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')
    ) {
      return null;
    }
    return candidate;
  } catch {
    return null;
  }
}

export function isValidImageSource(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || ASCII_CONTROL_CHAR_RE.test(trimmed) || /\s/.test(trimmed)) {
    return false;
  }
  const lower = trimmed.toLowerCase();
  if (lower.startsWith('data:image/')) {
    return true;
  }
  if (trimmed.includes('\\')) {
    return false;
  }
  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) {
      return false;
    }
    try {
      const parsed = new URL(trimmed, 'https://example.invalid');
      return parsed.origin === 'https://example.invalid';
    } catch {
      return false;
    }
  }
  if (lower.startsWith('https://') || lower.startsWith('http://')) {
    try {
      const parsed = new URL(trimmed);
      return Boolean(parsed.hostname);
    } catch {
      return false;
    }
  }
  return false;
}

export function LinkImageDialog({ mode, onClose }: LinkImageDialogProps) {
  const { editor } = useTiptap();
  const [url, setUrl] = useState('');
  const [label, setLabel] = useState('');
  const [altText, setAltText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const isExistingLink = mode === 'link' && editor.isActive('link');
  const needsLinkText =
    mode === 'link' && !isExistingLink && editor.state.selection.empty;

  useEffect(() => {
    if (!mode) {
      return;
    }
    setError(null);
    if (mode === 'link') {
      const attrs = editor.getAttributes('link');
      setUrl(typeof attrs.href === 'string' ? attrs.href : '');
      setLabel('');
    } else {
      setUrl('');
      setAltText('');
    }
  }, [mode, editor]);

  useEffect(() => {
    if (!mode) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, onClose]);

  if (!mode) {
    return null;
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUrl(reader.result);
        if (!altText.trim()) {
          setAltText(file.name.replace(/\.[^.]+$/, ''));
        }
        setError(null);
      }
    };
    reader.onerror = () => {
      setError('Unable to read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();

    if (mode === 'link') {
      const normalized = normalizeLinkUrl(url);
      if (!normalized) {
        setError('Enter a valid http(s), mailto, or relative URL.');
        return;
      }

      if (needsLinkText) {
        const text = label.trim() || normalized;
        editor
          .chain()
          .focus()
          .insertContent({
            type: 'text',
            text,
            marks: [{ type: 'link', attrs: { href: normalized } }],
          })
          .run();
      } else {
        editor
          .chain()
          .focus()
          .extendMarkRange('link')
          .setLink({ href: normalized })
          .run();
      }
      onClose();
      return;
    }

    const trimmedSrc = url.trim();
    if (!isValidImageSource(trimmedSrc)) {
      setError('Enter a valid image URL (https://, http://, /, or data:image/).');
      return;
    }

    editor
      .chain()
      .focus()
      .setImage({
        src: trimmedSrc,
        alt: altText.trim() || undefined,
      })
      .run();
    onClose();
  };

  const handleRemoveLink = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    onClose();
  };

  return (
    <div
      className={styles.backdrop}
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="link-image-dialog-title"
      >
        <div className={styles.header}>
          <h2 id="link-image-dialog-title" className={styles.title}>
            {mode === 'link' ? 'Insert / Edit Link' : 'Insert Image'}
          </h2>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className={styles.body}>
            <div className={styles.field}>
              <label htmlFor="dialog-url-input" className={styles.label}>
                {mode === 'link' ? 'URL' : 'Image URL or Data URL'}
              </label>
              <input
                id="dialog-url-input"
                type="text"
                className={styles.input}
                autoFocus
                placeholder={
                  mode === 'link'
                    ? 'https://example.com'
                    : 'https://example.com/photo.png'
                }
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value);
                  setError(null);
                }}
              />
            </div>

            {needsLinkText && (
              <div className={styles.field}>
                <label htmlFor="dialog-link-text" className={styles.label}>
                  Link Text (optional)
                </label>
                <input
                  id="dialog-link-text"
                  type="text"
                  className={styles.input}
                  placeholder="Visible link label"
                  value={label}
                  onChange={(event) => setLabel(event.target.value)}
                />
              </div>
            )}

            {mode === 'image' && (
              <>
                <div className={styles.field}>
                  <label htmlFor="dialog-image-alt" className={styles.label}>
                    Alt Text
                  </label>
                  <input
                    id="dialog-image-alt"
                    type="text"
                    className={styles.input}
                    placeholder="Describe the image for accessibility"
                    value={altText}
                    onChange={(event) => setAltText(event.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="dialog-image-file" className={styles.label}>
                    Or upload local image
                  </label>
                  <div className={styles.fileRow}>
                    <input
                      id="dialog-image-file"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                    />
                  </div>
                </div>
              </>
            )}

            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
          </div>

          <div className={styles.footer}>
            {isExistingLink && (
              <button
                type="button"
                className={`${styles.button} ${styles.danger} ${styles.spacer}`}
                onClick={handleRemoveLink}
              >
                Remove Link
              </button>
            )}
            <button type="button" className={styles.button} onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className={`${styles.button} ${styles.primary}`}
            >
              {mode === 'link' ? 'Apply Link' : 'Insert Image'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
