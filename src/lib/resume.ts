import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** Checked when the static page is built. Every resume link stays hidden until the file exists. */
export function resumeExists(): boolean {
  return existsSync(join(process.cwd(), 'public', 'resume.pdf'));
}
