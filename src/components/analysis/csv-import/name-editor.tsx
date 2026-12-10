"use client";

import { Pencil } from "lucide-react";
import { Popover } from "@base-ui/react/popover";
import { Button } from "@/components/ui/button";
import { NameForm } from "./name-form";
import { useNameEditor } from "./use-name-editor";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export type NameEditorProps = {
  id: string;
  name: string;
  maxLength: number;
  /** Visible text of the button that opens the form. */
  action: string;
  fieldLabel: string;
  /** False when the name is refused; the previous one stays. */
  onRename: (name: string) => boolean;
  compact?: boolean;
  onPrimary?: boolean;
  popoverOffset?: number;
  onOpenEditor?: () => void;
};

/** Button that opens an inline rename form below it. */
export function NameEditor(props: NameEditorProps) {
  const { editor, buttonRef } = useNameEditor(props);
  const button = (
    <Button
      ref={buttonRef}
      type="button"
      variant={props.compact ? "ghost" : "outline"}
      aria-label={props.compact ? props.action : undefined}
      title={props.compact ? props.action : undefined}
      aria-expanded={editor.draft !== null}
      onClick={() => {
        props.onOpenEditor?.();
        editor.toggle();
      }}
      className={
        props.compact
          ? props.onPrimary
            ? "size-8 shrink-0 px-0 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground md:size-7"
            : "size-8 shrink-0 px-0 text-foreground hover:bg-muted md:size-7"
          : "h-10 min-w-0 md:h-8"
      }
    >
      <Pencil aria-hidden="true" />
      {!props.compact && props.action}
    </Button>
  );
  return (
    <div className={props.compact ? "inline-flex" : "contents"}>
      {props.compact ? (
        <Tooltip>
          <TooltipTrigger render={button} />
          <TooltipContent>{props.action}</TooltipContent>
        </Tooltip>
      ) : (
        button
      )}
      {!props.compact && <NameForm {...props} editor={editor} />}
      {props.compact && (
        <Popover.Root
          open={editor.draft !== null}
          onOpenChange={(open) => {
            if (!open && editor.draft !== null) editor.close();
          }}
        >
          <Popover.Portal>
            <Popover.Positioner
              anchor={buttonRef}
              side="bottom"
              align="start"
              sideOffset={props.popoverOffset ?? 6}
              className="z-50"
            >
              <Popover.Popup className="outline-none">
                <NameForm {...props} editor={editor} />
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      )}
    </div>
  );
}
