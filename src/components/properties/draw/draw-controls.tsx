"use client";

import { Check, Eraser, MapPinPlus, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ptBR } from "@/i18n/pt-BR";
import type { DrawControlsState } from "../model/draw-controls-state";
import type { DrawControl } from "../model/draw-focus";
import type { DrawActions } from "./use-draw-actions";
import { useControlFocus } from "./use-control-focus";

const texts = ptBR.properties.map.controls;

const CONTROLS: { control: DrawControl; flag: keyof DrawControlsState; icon: ReactNode }[] = [
  { control: "addVertex", flag: "canAddVertex", icon: <MapPinPlus aria-hidden="true" /> },
  { control: "undo", flag: "canUndo", icon: <Undo2 aria-hidden="true" /> },
  { control: "clear", flag: "canClear", icon: <Eraser aria-hidden="true" /> },
  { control: "close", flag: "canClose", icon: <Check aria-hidden="true" /> },
];

const ACTION_OF: Record<DrawControl, Exclude<keyof DrawActions, "addVertex">> = {
  addVertex: "addCenterVertex",
  undo: "undo",
  clear: "clear",
  close: "close",
};

interface DrawControlsProps {
  controls: DrawControlsState;
  actions: DrawActions;
}

/** Keyboard and touch alternative to drawing on the map (CA18). */
export function DrawControls({ controls, actions }: DrawControlsProps) {
  const focus = useControlFocus(controls);
  const run = (control: DrawControl) => {
    focus.markUsed(control);
    actions[ACTION_OF[control]]();
  };
  return (
    <div role="group" aria-label={ptBR.properties.map.controlsLabel} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap">
      {CONTROLS.map(({ control, flag, icon }) => (
        <ControlButton key={control} buttonRef={focus.register(control)} icon={icon} enabled={controls[flag]} onClick={() => run(control)}>
          {texts[control]}
        </ControlButton>
      ))}
    </div>
  );
}

interface ControlButtonProps {
  buttonRef: (element: HTMLButtonElement | null) => void;
  icon: ReactNode;
  enabled: boolean;
  onClick: () => void;
  children: ReactNode;
}

function ControlButton({ buttonRef, icon, enabled, onClick, children }: ControlButtonProps) {
  return (
    <Button
      ref={buttonRef}
      type="button"
      variant="outline"
      className="h-10 w-full justify-start whitespace-normal text-left lg:w-auto"
      disabled={!enabled}
      onClick={onClick}
    >
      {icon}
      {children}
    </Button>
  );
}
