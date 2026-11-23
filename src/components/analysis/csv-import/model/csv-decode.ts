const BOM = "﻿";

function decodeStrictUtf8(bytes: Uint8Array): string | null {
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** Decodes as strict UTF-8, falling back to ISO-8859-1 (windows-1252); drops a leading BOM. */
export function decodeCsvBytes(bytes: Uint8Array): string {
  const text = decodeStrictUtf8(bytes) ?? new TextDecoder("windows-1252").decode(bytes);
  return text.startsWith(BOM) ? text.slice(1) : text;
}
