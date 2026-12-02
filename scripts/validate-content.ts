// Runs before `next build`. Usage: node scripts/validate-content.ts [content directory]
import { join } from 'node:path';
import { loadPosts, publishedPosts } from '../src/content/posts.ts';
import { readContent } from '../src/content/read.ts';
import { scanContent, scanPost } from '../src/content/rules.ts';
import { validateContent } from '../src/content/validate.ts';

const directory = process.argv[2] ?? 'content';
const raw = readContent(directory);
const result = validateContent(raw);
const errors = [...(result.ok ? [] : result.errors), ...scanContent(raw)];

try {
  const posts = loadPosts(join(directory, 'posts'));
  errors.push(...posts.flatMap(scanPost));
  if (result.ok) {
    const live = new Set(publishedPosts(posts).map((post) => post.slug));
    for (const project of result.content.projects) {
      if (project.post && !live.has(project.post)) {
        errors.push(`projects.json: ${project.slug}: post "${project.post}" is not a published post`);
      }
    }
  }
} catch (error) {
  errors.push((error as Error).message);
}

if (errors.length > 0) {
  console.error(`Content check failed:\n${errors.map((e) => `  ${e}`).join('\n')}`);
  process.exit(1);
}
console.log('Content check passed.');
