// Blog posts: Markdown files in content/posts/, the only source. A post is on the site only when
// its front matter says `published: true`.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { VFile } from 'vfile';
import { matter } from 'vfile-matter';
import { z } from 'zod';

const text = z.string().trim().min(1);

const frontMatterSchema = z.strictObject({
  title: text,
  date: z.iso.date(),
  summary: text,
  published: z.boolean(),
});

export type Post = z.infer<typeof frontMatterSchema> & { slug: string; body: string };

export type PostRow = {
  slug: string;
  title: string;
  summary: string;
  date: string;
};

export function parsePost(slug: string, source: string): Post {
  const file = new VFile(source);
  matter(file, { strip: true });
  const result = frontMatterSchema.safeParse(file.data.matter);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `posts/${slug}.md: ${issue.path.join('.') || 'front matter'}: ${issue.message}`,
    );
    throw new Error(problems.join('\n'));
  }
  return { slug, ...result.data, body: String(file) };
}

export function loadPosts(directory = join(process.cwd(), 'content', 'posts')): Post[] {
  // Posts are only read while pages are prerendered, so the bundler need not trace these paths.
  if (!existsSync(/*turbopackIgnore: true*/ directory)) return [];
  return readdirSync(/*turbopackIgnore: true*/ directory)
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => {
      const slug = name.slice(0, -'.md'.length);
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
        throw new Error(`posts/${name}: the file name must be a URL-safe slug`);
      }
      const file = join(/*turbopackIgnore: true*/ directory, name);
      return parsePost(slug, readFileSync(/*turbopackIgnore: true*/ file, 'utf8'));
    });
}

/** Only these are routable. */
export function publishedPosts(posts: ReadonlyArray<Post>): Post[] {
  return posts.filter((post) => post.published);
}

/** Published posts as listing rows, newest first. Posts still being written do not appear. */
export function listPosts(posts: ReadonlyArray<Post>): PostRow[] {
  return publishedPosts(posts)
    .map((post) => ({ slug: post.slug, title: post.title, summary: post.summary, date: post.date }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}
