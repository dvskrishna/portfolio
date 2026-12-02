const LOCAL = 'http://localhost:3000';

/**
 * The public address, from the environment. A production build on Vercel without it fails
 * instead of putting a local address into every canonical link.
 */
export function resolveSiteUrl(env: Record<string, string | undefined>): string {
  const given = env.SITE_URL?.trim();
  if (!given) {
    if (env.VERCEL_ENV === 'production') {
      throw new Error('SITE_URL is not set. Set it to the public address in the Vercel project settings.');
    }
    return LOCAL;
  }
  let url: URL;
  try {
    url = new URL(given);
  } catch {
    throw new Error(`SITE_URL is not a valid address: "${given}"`);
  }
  if (url.protocol !== 'https:' && url.hostname !== 'localhost') {
    throw new Error(`SITE_URL must start with https:// (got "${given}")`);
  }
  return url.origin;
}

export const siteUrl = () => resolveSiteUrl(process.env);
