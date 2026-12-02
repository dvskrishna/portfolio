// Usage: npm run new:post -- "The post title"
// Creates content/posts/<slug>.md from scripts/post-template.md, unpublished.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/%/g, ' percent')
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function postSource(template: string, title: string, date: string): string {
  const body = template
    .replace(/^---[\s\S]*?\n---\n/, '')
    .replace(/<!--[\s\S]*?-->\n*/, '');
  const quoted = JSON.stringify(title);
  return `---\ntitle: ${quoted}\ndate: ${date}\nsummary: "One or two sentences saying what the reader will learn, in your own voice."\npublished: false\n---\n${body}`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const title = process.argv.slice(2).join(' ').trim();
  if (!title) {
    console.error('Give the title: npm run new:post -- "The post title"');
    process.exit(1);
  }
  const slug = slugify(title);
  if (!slug) {
    console.error('That title has no letters or digits to make a file name from.');
    process.exit(1);
  }
  const file = `content/posts/${slug}.md`;
  if (existsSync(file)) {
    console.error(`${file} already exists.`);
    process.exit(1);
  }
  const date = new Date().toISOString().slice(0, 10);
  writeFileSync(file, postSource(readFileSync('scripts/post-template.md', 'utf8'), title, date));
  console.log(`Created ${file}.\nWrite the post and the summary, then set "published: true" in the front matter.`);
}
