import { content } from '@/content';
import { loadPosts, publishedPosts } from '@/content/posts';
import { buildRecords, type AskRecord } from './records';

/** The records for the search index. Posts that are not published are never in it. */
export function askRecords(): AskRecord[] {
  return buildRecords({
    site: content.site,
    principles: content.principles,
    journey: content.journey,
    projects: content.projects,
    posts: publishedPosts(loadPosts()),
  });
}
