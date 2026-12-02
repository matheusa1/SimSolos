import { ptBR } from "@/i18n/pt-BR";

const instructions = ptBR.properties.map.instructions;

interface DrawInstructionsProps {
  id: string;
}

/** Usage hints, also referenced by the map region through aria-describedby. */
export function DrawInstructions({ id }: DrawInstructionsProps) {
  return (
    <ul id={id} className="grid list-disc gap-1 pl-5 text-sm text-muted-foreground">
      <li>{instructions.mouse}</li>
      <li>{instructions.touch}</li>
      <li>{instructions.keyboard}</li>
      <li>{instructions.keyboardMap}</li>
    </ul>
  );
}
