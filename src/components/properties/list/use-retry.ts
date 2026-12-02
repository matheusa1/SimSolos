"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Loads the page data again, keeping what is on screen meanwhile (CA17). */
export function useRetry() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const retry = () => !isPending && startTransition(() => router.refresh());
  return { isPending, retry };
}
