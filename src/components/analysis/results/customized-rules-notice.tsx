import Link from "next/link";
import { PencilLine } from "lucide-react";
import type { AttributeKey } from "@/reference-data";
import { ptBR } from "@/i18n/pt-BR";
import { customizedRulesText } from "./results-view-model";

const texts = ptBR.analysis.results.classification;

/** Shown only when the classification used bounds customized in this browser. */
export function CustomizedRulesNotice({ attributes }: { attributes: readonly AttributeKey[] }) {
  const text = customizedRulesText(attributes);
  if (text === null) return null;

  return (
    <p className="flex items-start gap-2 text-sm">
      <PencilLine aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
      <span>
        {text}{" "}
        <Link href="/references" className="font-medium text-primary underline underline-offset-4">
          {texts.customizedLink}
        </Link>
      </span>
    </p>
  );
}
