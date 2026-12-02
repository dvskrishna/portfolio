/**
 * A script that runs while the HTML is parsed, before the first paint. On client navigations it
 * is inert, so whatever it does must also be done in an effect.
 * Pattern from the Next.js guide "preventing flash before hydration".
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
