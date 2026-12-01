import Link from "next/link";
import { PencilLine } from "lucide-react";
import type { AttributeKey } from "@/reference-data";
import { customizedRulesNotice, type ResultOrigin } from "./results-view-model";

type CustomizedRulesNoticeProps = { attributes: readonly AttributeKey[]; origin: ResultOrigin };

/** Shown only when the classification used customized bounds: the current ones or those saved with the analysis. */
export function CustomizedRulesNotice({ attributes, origin }: CustomizedRulesNoticeProps) {
  const notice = customizedRulesNotice(attributes, origin);
  if (notice === null) return null;

  return (
    <p className="flex items-start gap-2 text-sm">
      <PencilLine aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
      <span>
        {notice.text}{" "}
        <Link href="/references" className="font-medium text-primary underline underline-offset-4">
          {notice.linkText}
        </Link>
      </span>
    </p>
  );
}
