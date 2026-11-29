/** Copies text to the clipboard, with a clear error when it is unavailable. */
export async function copyText(text: string): Promise<void> {
  if (!navigator.clipboard?.writeText) {
    throw new Error(
      "Clipboard is unavailable. Use HTTPS or localhost, or select and copy the output manually.",
    );
  }
  await navigator.clipboard.writeText(text);
}

/** Downloads text as a file without leaving a temporary anchor behind. */
export function downloadText(
  text: string,
  filename: string,
  mime = "text/plain",
): void {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Let the browser consume the download before releasing its source.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
