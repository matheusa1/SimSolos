"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { LIST_HEADING_ID } from "@/components/properties/list/focus-ids";

/** The trigger may be gone after a save (empty state), so focus then goes to the list heading. */
const focusAfterClose = (created: boolean) => (created ? (document.getElementById(LIST_HEADING_ID) ?? true) : true);

function useDialogState() {
  const [isOpen, setOpen] = useState(false);
  const [isPending, setPending] = useState(false);
  const createdRef = useRef(false);
  const open = () => {
    createdRef.current = false;
    setPending(false);
    setOpen(true);
  };
  const changeOpen = (next: boolean) => {
    if (!isPending) setOpen(next);
  };
  return { isOpen, setOpen, isPending, setPending, createdRef, open, changeOpen };
}

/** The creation modal: it stays open while saving; after a save it reloads the list and selects it (CA09). */
export function useCreateDialog(onSelect: (id: string) => void) {
  const router = useRouter();
  const { isOpen, setOpen, isPending, setPending, createdRef, open, changeOpen } = useDialogState();
  const complete = (id: string) => {
    createdRef.current = true;
    setOpen(false);
    onSelect(id);
    router.refresh();
  };
  return { isOpen, isPending, setPending, open, changeOpen, close: () => setOpen(false), complete, finalFocus: () => focusAfterClose(createdRef.current) };
}

export type CreateDialog = ReturnType<typeof useCreateDialog>;
