"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { focusHeadingWhenGone } from "./focus-ids";
import { useDeletionRequest } from "./use-deletion-request";

/** Confirmation dialog of one deletion; cancelling changes nothing (CA10). */
export function useDeleteProperty(id: string) {
  const router = useRouter();
  const [isOpen, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const deleted = useRef(false);
  const { isPending, failure, run, clearFailure } = useDeletionRequest(id);
  // The dialog cannot be dismissed while the request runs.
  const changeOpen = (open: boolean) => {
    if (isPending) return;
    clearFailure();
    setOpen(open);
  };
  const confirm = async () => {
    if (isPending || !(await run())) return;
    deleted.current = true;
    setOpen(false);
    router.refresh();
    focusHeadingWhenGone(triggerRef.current);
  };
  return { isOpen, isPending, failure, triggerRef, changeOpen, confirm, finalFocus: () => !deleted.current };
}
