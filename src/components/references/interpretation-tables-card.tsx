"use client";

import type { Ref } from "react";
import { CircleHelp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ptBR } from "@/i18n/pt-BR";
import { InterpretationRuleBlock } from "./interpretation-rule-block";
import { attributesWithoutRuleLabels } from "./references-view-model";
import { RuleEditorDialog } from "./rule-editor-dialog";
import { TablesAccountActions } from "./tables-account-actions";
import { useInterpretationTables } from "./use-interpretation-tables";

const { interpretation } = ptBR.references;

export function InterpretationTablesCard() {
  const state = useInterpretationTables();
  const { tables, open, editor, isEditingBlocked } = state;

  return (
    <Card>
      <TablesHeader titleRef={state.titleRef} />
      <CardContent className="flex flex-col gap-4">
        <TablesAccountActions state={state} />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {tables.map((table) => (
            <InterpretationRuleBlock key={table.id} table={table} onEdit={open} blocked={isEditingBlocked} />
          ))}
        </div>
        <WithoutRuleNote />
      </CardContent>
      <RuleEditorDialog editor={editor} />
    </Card>
  );
}

function WithoutRuleNote() {
  const withoutRule = attributesWithoutRuleLabels().join(", ");
  return (
    <p className="flex items-start gap-2 text-sm text-muted-foreground">
      <CircleHelp aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>
        <span className="font-medium text-foreground">{withoutRule}</span>
        {": "}
        {interpretation.withoutRule}
      </span>
    </p>
  );
}

/** The title receives focus after "Restaurar todos", whose button then goes away. */
function TablesHeader({ titleRef }: { titleRef: Ref<HTMLHeadingElement> }) {
  return (
    <CardHeader>
      <CardTitle>
        <h2
          id="interpretation-tables-title"
          ref={titleRef}
          tabIndex={-1}
          className="rounded-sm text-lg font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {interpretation.title}
        </h2>
      </CardTitle>
      <CardDescription>{interpretation.description}</CardDescription>
    </CardHeader>
  );
}
