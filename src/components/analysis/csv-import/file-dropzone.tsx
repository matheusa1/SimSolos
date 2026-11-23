"use client";

import { DropzoneLabel } from "./dropzone-label";
import { useFileDropzone } from "./use-file-dropzone";

export function FileDropzone({ onFile }: { onFile: (file: File) => void }) {
  const zone = useFileDropzone(onFile);
  return <DropzoneLabel zone={zone} />;
}
