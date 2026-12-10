"use client";

import { useRef, useState, type FormEvent } from "react";

type Options = { name: string; onRename: (name: string) => boolean };

/** Glue of an inline rename: a refused name stays on the form with its error; closing returns focus to the button. */
export function useNameEditor({ name, onRename }: Options) {
  const [draft, setDraft] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const close = () => {
    setDraft(null);
    setRefused(false);
    buttonRef.current?.focus();
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (draft === null) return;
    if (onRename(draft)) close();
    else setRefused(true);
  };
  const toggle = () => (draft === null ? setDraft(name) : close());
  return { editor: { draft, refused, setDraft, submit, toggle, close }, buttonRef };
}

export type NameEditorState = ReturnType<typeof useNameEditor>["editor"];
