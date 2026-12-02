import { fileURLToPath } from 'node:url';
import { readContent } from '../../src/content/read';

export const contentDirectory = fileURLToPath(new URL('../../content', import.meta.url));

/** A fresh copy of the real content, as loose objects that a test can break. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const realContent = () => readContent(contentDirectory) as Record<string, any>;
