/** Formats a numeric limit the pt-BR way (decimal comma, no thousand separator). */
export function formatLimit(value: number): string {
  return String(value).replace(".", ",");
}

/** Fills `{name}` placeholders; numbers are formatted with {@link formatLimit}. */
export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    const value = values[name];
    if (value === undefined) return placeholder;
    return typeof value === "number" ? formatLimit(value) : value;
  });
}
