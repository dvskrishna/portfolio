import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { contentNames, type RawContent } from './validate.ts';

/** Reads every content JSON file from disk. For scripts and tests. */
export function readContent(directory: string): RawContent {
  return Object.fromEntries(
    contentNames.map((name) => {
      const file = join(directory, `${name}.json`);
      try {
        return [name, JSON.parse(readFileSync(file, 'utf8'))];
      } catch (error) {
        throw new Error(`${name}.json: ${(error as Error).message}`);
      }
    }),
  ) as RawContent;
}
