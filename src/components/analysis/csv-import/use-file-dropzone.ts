"use client";

import { useState, type ChangeEvent, type DragEvent } from "react";

/** Drag state and handlers of the dropzone; the file itself is handed to `onFile`. */
export function useFileDropzone(onFile: (file: File) => void) {
  const [dragging, setDragging] = useState(false);

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  };
  const handleDrag = (active: boolean) => (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(active);
  };
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) onFile(file);
  };

  return {
    dragging,
    handleChange,
    labelHandlers: { onDragOver: handleDrag(true), onDragLeave: handleDrag(false), onDrop: handleDrop },
  };
}

export type FileDropzoneState = ReturnType<typeof useFileDropzone>;
