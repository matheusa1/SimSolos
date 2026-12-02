"use client";

import { useState } from "react";
import { deletePropertyAction } from "@/server/properties/actions";
import { runDeletion, type DeletionFailure } from "./model/delete-outcome";

/** The request of one deletion; `run` tells whether the property is gone, else `failure` says why. */
export function useDeletionRequest(id: string) {
  const [isPending, setPending] = useState(false);
  const [failure, setFailure] = useState<DeletionFailure>();
  const run = async (): Promise<boolean> => {
    setPending(true);
    setFailure(undefined);
    const outcome = await runDeletion(() => deletePropertyAction(id));
    setPending(false);
    if (outcome.status === "failed") setFailure(outcome);
    return outcome.status !== "failed";
  };
  return { isPending, failure, run, clearFailure: () => setFailure(undefined) };
}
