/** True when following a link from `pathname` would drop work the page only holds in memory. */
export function opensInNewTab(pathname: string, preserved: readonly string[] | undefined): boolean {
  return preserved?.includes(pathname) ?? false;
}
