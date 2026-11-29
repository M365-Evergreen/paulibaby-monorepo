import { useEffect, useRef, useState } from "react";
import { exportPalette } from "../theme/palette";
import type { ExportFormat, Palette } from "../theme/palette";
import { copyText, downloadText } from "../utils/clipboard";
import styles from "../ThemeDesigner.module.css";

const mimeTypes: Record<ExportFormat, string> = {
  json: "application/json",
  css: "text/css",
  powershell: "text/plain",
};

const formatLabels: Record<ExportFormat, string> = {
  json: "JSON",
  css: "CSS variables",
  powershell: "SharePoint PowerShell (download only)",
};

export interface ExportPanelProps {
  id?: string;
  palette: Palette | null;
  inverted: boolean;
  formats: readonly ExportFormat[];
  format: ExportFormat;
  onFormatChange: (format: ExportFormat) => void;
  filename: string;
  disabled?: boolean;
  onExport?: (output: string, format: ExportFormat) => void;
}

export function ExportPanel({
  id,
  palette,
  inverted,
  formats,
  format,
  onFormatChange,
  filename,
  disabled = false,
  onExport,
}: ExportPanelProps) {
  const output = palette ? exportPalette(palette, format, inverted) : "";
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const request = useRef(0);

  useEffect(() => {
    request.current++;
    setStatus("");
    setError("");
    return () => {
      request.current++;
    };
  }, [output]);

  const file = `${filename}.${format === "powershell" ? "ps1" : format}`;

  return (
    <section id={id} className={styles.export} aria-label="Theme export">
      <label>
        Export format
        <select
          value={format}
          disabled={disabled}
          onChange={(event) => {
            const value = event.target.value as ExportFormat;
            if (formats.includes(value)) onFormatChange(value);
          }}
        >
          {formats.map((option) => (
            <option key={option} value={option}>
              {formatLabels[option]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Exported theme
        <textarea
          spellCheck={false}
          readOnly
          value={output}
          aria-label="Exported theme"
        />
      </label>
      <div className={styles.actions}>
        <button
          type="button"
          disabled={disabled || !palette}
          onClick={async () => {
            const current = ++request.current;
            setStatus("");
            setError("");
            try {
              await copyText(output);
              if (current === request.current) {
                setStatus("Copied");
                onExport?.(output, format);
              }
            } catch {
              if (current === request.current) {
                setError(
                  "Could not copy. Check clipboard permissions or select and copy the output manually.",
                );
              }
            }
          }}
        >
          Copy
        </button>
        <button
          type="button"
          disabled={disabled || !palette}
          onClick={() => {
            setStatus("");
            setError("");
            try {
              downloadText(output, file, mimeTypes[format]);
              setStatus(`Downloaded ${file}`);
              onExport?.(output, format);
            } catch {
              setError(
                "Could not download. Check browser download permissions.",
              );
            }
          }}
        >
          Download
        </button>
        {status && (
          <span className={styles.status} role="status">
            {status}
          </span>
        )}
        {error && (
          <span className={styles.error} role="alert">
            {error}
          </span>
        )}
      </div>
    </section>
  );
}
