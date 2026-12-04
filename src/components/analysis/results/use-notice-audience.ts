"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { nextAudience, type NoticeAudience } from "../history-notice-model";

/** Who is looking, read in the browser only (CA23). */
export function useNoticeAudience(): NoticeAudience {
  const session = authClient.useSession();
  const [lastAudience, setLastAudience] = useState<NoticeAudience>("pending");
  const audience = nextAudience(lastAudience, session);
  // Adjusting state during render is how React derives it from the previous one.
  if (audience !== lastAudience) setLastAudience(audience);
  return audience;
}
