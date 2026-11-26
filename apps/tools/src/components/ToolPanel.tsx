import React, { type ReactNode } from "react";
import styles from "../index.module.css";
import { copyText, downloadBlob, textBlob } from "./browserIO";
import type { ExecutionStats } from "./types";

export interface ToolPanelProps {
  title: string;
  description: string;
  error?: string | null;
  busy?: boolean;
  stats?: ExecutionStats | null;
  children?: ReactNode;
}

export function ToolPanel({
  title,
  description,
  error,
  busy,
  stats,
  children,
}: ToolPanelProps) {
  return (
    <section>
      <h2>{title}</h2>
      <p>{description}</p>
      {error && <pre style={{color: 'red'}}>{error}</pre>}
      {busy && <span>Loading...</span>}
      {stats && <pre>{JSON.stringify(stats)}</pre>}
      {children}
    </section>
  );
}

export interface OutputActionsProps {
  text: string;
  filename: string;
  mime?: string;
  disabled?: boolean;
}

export function OutputActions({
  text,
  filename,
  mime = "text/plain",
  disabled = false,
}: OutputActionsProps) {
  const [status, setStatus] = React.useState("");
  const [error, setError] = React.useState("");
  const request = React.useRef(0);
  React.useEffect(() => () => { request.current++; }, [text]);
  return (
    <div className={styles['output-actions']}>
      <button
        type="button"
        disabled={disabled}
        onClick={async () => {
          const current = ++request.current;
          setStatus("");
          setError("");
          try {
            await copyText(text);
            if (current === request.current) setStatus("Copied");
          } catch (err: unknown) {
            if (current === request.current) {
              setError(err instanceof Error ? err.message : "Copy failed");
            }
          }
        }}
      >
        Copy
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          downloadBlob(textBlob(text, mime), filename);
        }}
      >
        Download
      </button>
      {status && <span>{status}</span>}
      {error && <span style={{color: 'red'}}>{error}</span>}
    </div>
  );
}
