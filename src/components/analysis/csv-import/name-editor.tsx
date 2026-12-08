"use client";

import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NameForm } from "./name-form";
import { useNameEditor } from "./use-name-editor";

export type NameEditorProps = {
  id: string;
  name: string;
  maxLength: number;
  /** Visible text of the button that opens the form. */
  action: string;
  fieldLabel: string;
  /** False when the name is refused; the previous one stays. */
  onRename: (name: string) => boolean;
};

/** Button that opens an inline rename form below it. */
export function NameEditor(props: NameEditorProps) {
  const { editor, buttonRef } = useNameEditor(props);
  return (
    <>
      <Button ref={buttonRef} type="button" variant="outline" aria-expanded={editor.draft !== null} onClick={editor.toggle} className="h-10 min-w-0 md:h-8">
        <Pencil aria-hidden="true" />
        {props.action}
      </Button>
      <NameForm {...props} editor={editor} />
    </>
  );
}
