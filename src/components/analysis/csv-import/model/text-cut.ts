/** Ends every cut text: what is left of an invalid value must never read as a number. */
const CUT_MARK = "…";

/** Cuts a text to what the server accepts, never leaving half of a surrogate pair behind. */
export function cutText(text: string, max: number): string {
  if (text.length <= max) return text;
  const kept = text.slice(0, max - CUT_MARK.length).replace(/[\uD800-\uDBFF]$/, "");
  return `${kept}${CUT_MARK}`;
}
