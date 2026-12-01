export type ClickInfo = {
  button: number;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
};

/** Only a plain primary click navigates in place; modified or middle clicks leave the drawer open. */
export function shouldCloseOnClick(click: ClickInfo): boolean {
  if (click.defaultPrevented || click.button !== 0) return false;
  return !(click.ctrlKey || click.metaKey || click.shiftKey || click.altKey);
}
