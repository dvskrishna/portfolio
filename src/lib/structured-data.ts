import type { Content } from '@/content/schema';

/** schema.org Person: name, job title, location and LinkedIn. Nothing about an employer. */
export function personJsonLd(site: Pick<Content['site'], 'name' | 'role' | 'location' | 'linkedin'>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: site.name,
    jobTitle: site.role,
    homeLocation: { '@type': 'Place', name: site.location },
    sameAs: [site.linkedin],
  };
}

/** JSON for inside a script element: a "<" in a value must not be able to close it. */
export function jsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
