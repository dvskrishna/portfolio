/** True when a global shortcut must leave the key alone. */
export function shortcutBlocked(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return true;
  const target = event.target as HTMLElement | null;
  return !!target?.closest('input, select, textarea, [contenteditable="true"], [role="dialog"]');
}
