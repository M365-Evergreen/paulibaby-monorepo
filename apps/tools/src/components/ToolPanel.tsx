import React from "react";

export function ToolPanel({title, description, error, busy, stats, children}) {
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

export function OutputActions({text, filename, mime = "text/plain", disabled = false}) {
  const [status, setStatus] = React.useState("");
  const [error, setError] = React.useState("");
  const request = React.useRef(0);
  React.useEffect(() => () => { request.current++; }, [text]);
  return (
    <div>
      <button disabled={disabled} onClick={async () => {
        const current = ++request.current;
        setStatus("");
        setError("");
        try {
          await navigator.clipboard.writeText(text);
          if (current === request.current) setStatus("Copied");
        } catch {
          if (current === request.current) setError("Copy failed");
        }
      }}>Copy</button>
      <button disabled={disabled} onClick={() => {
        const blob = new Blob([text], {type: mime});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = filename; a.click();
        URL.revokeObjectURL(url);
      }}>Download</button>
      {status && <span>{status}</span>}
      {error && <span style={{color: 'red'}}>{error}</span>}
    </div>
  );
}
