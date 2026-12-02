import { PIN_QUERY } from '@/lib/pin';

/**
 * Marks Home's wrapper as pinned before the first paint, so that a desktop visitor never sees the
 * stacked layout jump. If the page's own script then fails to take over, the mark is removed and
 * the stacked layout, which needs no script, comes back.
 */
export const pinScript = `(function(){var el=document.currentScript.parentElement;if(!window.matchMedia(${JSON.stringify(
  PIN_QUERY,
)}).matches)return;el.setAttribute('data-pin','');setTimeout(function(){if(!el.hasAttribute('data-ready'))el.removeAttribute('data-pin')},5000)})()`;
