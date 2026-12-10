"use client";

import { FilePlus2 } from "lucide-react";
import { useAccountState } from "@/components/auth/session/use-account-state";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import { fillTemplate } from "@/lib/format";
import { MAX_SAMPLING_NAME } from "@/server/sampling/types";
import { NameEditor } from "./name-editor";
import type { SamplesView } from "./use-samples-view";

const texts = ptBR.csvImport.samples;

function SamplingName({ name }: { name: string | null }) {
  if (name === null) return null;
  return (
    <p className="text-sm font-medium wrap-anywhere">
      {fillTemplate(texts.samplingName, { name })}
    </p>
  );
}

/** Only with an account: a visitor's sampling is not saved, so it has no name to keep nor a list (CA13). */
function AccountActions({ samples }: { samples: SamplesView }) {
  const account = useAccountState();
  if (account.status !== "registered" || samples.samplingName === null)
    return null;
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1">
      <NameEditor
        key={samples.samplingKey}
        id="sampling-name"
        name={samples.samplingName}
        maxLength={MAX_SAMPLING_NAME}
        action={texts.rename.samplingAction}
        fieldLabel={texts.rename.samplingField}
        onRename={samples.renameSampling}
        compact
      />
      <Button
        type="button"
        variant="outline"
        onClick={samples.newSampling}
        className="h-8 min-w-0"
      >
        <FilePlus2 aria-hidden="true" />
        {texts.newSampling}
      </Button>
    </div>
  );
}

/** The sampling's name and, with an account, renaming it and starting another (CA08, CA10). */
export function SamplingIdentity({ samples }: { samples: SamplesView }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <SamplingName name={samples.samplingName} />
      <AccountActions samples={samples} />
    </div>
  );
}
