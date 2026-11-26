import React from "react";

export function ToolPanel({title, description, error, busy, stats, children}) {
  return (
    <section>
      <h2>{title}</h2>
      <p>{description}</p>
      {error && <pre style={{color: 'red'}}>{error}</pre>}
      {busy && <span>Loading...</span>}
      {children}
    </section>
  );
}
