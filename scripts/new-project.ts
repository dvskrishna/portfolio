// Usage: npm run new:project -- "Title" Idea "One or two sentences about it" [https://link] [post-slug]
// Adds a project at the top of content/projects.json. The status is Idea, Building, Shipped or Paused.
import { readFileSync, writeFileSync } from 'node:fs';
import { slugify } from './new-post.ts';

const STATUSES = ['Idea', 'Building', 'Shipped', 'Paused'];

export type ProjectEntry = {
  slug: string;
  status: string;
  title: string;
  summary: string;
  link?: string;
  post?: string;
};

export function addProject(
  projects: ProjectEntry[],
  [title, status, summary, link, post]: Array<string | undefined>,
): ProjectEntry[] {
  if (!title || !status || !summary) throw new Error('Give a title, a status and a summary.');
  if (!STATUSES.includes(status)) throw new Error(`Status must be one of: ${STATUSES.join(', ')}.`);
  const slug = slugify(title);
  if (projects.some((p) => p.slug === slug)) throw new Error(`A project "${slug}" already exists.`);
  const entry: ProjectEntry = { slug, status, title, summary };
  if (link) entry.link = link;
  if (post) entry.post = post;
  return [entry, ...projects];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const file = 'content/projects.json';
    const next = addProject(JSON.parse(readFileSync(file, 'utf8')), process.argv.slice(2));
    writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
    console.log(`Added "${next[0].title}" at the top of ${file}. Run npm run build to check it.`);
  } catch (error) {
    console.error((error as Error).message);
    process.exit(1);
  }
}
