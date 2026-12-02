import { notFound } from 'next/navigation';
import { PostView } from '@/components/PostView';
import { content } from '@/content';
import { loadPosts, publishedPosts } from '@/content/posts';
import { renderMarkdown } from '@/lib/markdown';
import { navLabel, pageMetadata } from '@/lib/page-meta';

type Props = { params: Promise<{ slug: string }> };

// Only published posts exist. Every other address under /writing/ is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return publishedPosts(loadPosts()).map((post) => ({ slug: post.slug }));
}

async function findPost(params: Props['params']) {
  const { slug } = await params;
  return publishedPosts(loadPosts()).find((post) => post.slug === slug) ?? notFound();
}

export async function generateMetadata({ params }: Props) {
  const post = await findPost(params);
  return pageMetadata(post.title, post.summary, `/writing/${post.slug}`, {
    article: { publishedTime: post.date },
  });
}

export default async function PostPage({ params }: Props) {
  const post = await findPost(params);

  return (
    <PostView
      post={post}
      html={await renderMarkdown(post.body)}
      eyebrow={navLabel('writing')}
      backLabel={content.site.ui.allWriting}
    />
  );
}
