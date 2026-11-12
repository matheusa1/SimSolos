"use client";

import { CircleHelp, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import { InterpretationRuleBlock } from "./interpretation-rule-block";
import { attributesWithoutRuleLabels } from "./references-view-model";
import { RuleEditorDialog } from "./rule-editor-dialog";
import { useInterpretationTables } from "./use-interpretation-tables";

const { interpretation, editor: editorTexts } = ptBR.references;

export function InterpretationTablesCard() {
  const { tables, hasCustomized, restoreAll, open, editor } = useInterpretationTables();
  const withoutRule = attributesWithoutRuleLabels().join(", ");

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="interpretation-tables-title" className="text-lg font-semibold">
            {interpretation.title}
          </h2>
        </CardTitle>
        <CardDescription>{interpretation.description}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <RestoreAllAction visible={hasCustomized} onRestore={restoreAll} />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {tables.map((table) => (
            <InterpretationRuleBlock key={table.id} table={table} onEdit={open} />
          ))}
        </div>
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <CircleHelp aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>
            <span className="font-medium text-foreground">{withoutRule}</span>
            {": "}
            {interpretation.withoutRule}
          </span>
        </p>
      </CardContent>
      <RuleEditorDialog editor={editor} />
    </Card>
  );
}

function RestoreAllAction({ visible, onRestore }: { visible: boolean; onRestore: () => void }) {
  if (!visible) return null;
  return (
    <div className="flex sm:justify-end">
      <Button type="button" variant="outline" onClick={onRestore} className="h-10 w-full sm:w-auto md:h-8">
        <RotateCcw aria-hidden="true" />
        {editorTexts.restoreAll}
      </Button>
    </div>
  );
}
