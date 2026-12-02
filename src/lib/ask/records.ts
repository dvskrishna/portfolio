import { stripMarkers } from '@/content/markers';
import type { Content } from '@/content/schema';

/** One thing a visitor can be sent to, as sentences, so that a snippet never cuts one in half. */
export type AskRecord = {
  id: string;
  title: string;
  url: string;
  sentences: string[];
};

export type PostSource = { slug: string; title: string; summary: string; body: string };

/** Whole sentences. A full stop inside a number such as "2.5" does not end one. */
export function splitSentences(text: string): string[] {
  return text
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z0-9"(])/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** A post's Markdown as plain sentences: no code, no markup, links as their text. */
export function plainSentences(markdown: string): string[] {
  const prose = markdown
    .replace(/^(```|~~~)[\s\S]*?^\1/gm, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/[`*_]/g, '');
  return splitSentences(prose);
}

type Source = {
  site: Content['site'];
  principles: Content['principles'];
  journey: Content['journey'];
  projects: Content['projects'];
  /** Published posts only. */
  posts: ReadonlyArray<PostSource>;
};

/**
 * One record per principle, journey chapter, project and published post, one for the Journey's
 * closing block, and two for About. The
 * wording is all from `content/`.
 */
export function buildRecords({ site, principles, journey, projects, posts }: Source): AskRecord[] {
  const label = (id: string) => site.nav.find((item) => item.id === id)?.label ?? id;
  return [
    ...principles.map((principle) => ({
      id: `principle-${principle.id}`,
      title: `${principle.n} · ${principle.title}`,
      url: `/principles#${principle.id}`,
      sentences: [
        ...splitSentences(principle.belief),
        ...splitSentences(stripMarkers(principle.story)),
        ...splitSentences(principle.outcome),
        ...principle.steps,
      ],
    })),
    ...journey.map((chapter, index) => ({
      id: `journey-${index}`,
      title: chapter.role,
      url: '/journey',
      sentences: [
        chapter.context,
        ...chapter.parts.flatMap((part) => splitSentences(part.text)),
        ...splitSentences(chapter.took.text),
        ...(chapter.arrival ? splitSentences(chapter.arrival.text) : []),
      ],
    })),
    {
      id: 'journey-now',
      title: site.journeyNow.heading,
      url: '/journey',
      sentences: [
        ...splitSentences(site.journeyNow.summary),
        ...site.journeyNow.rows.flatMap((row) => splitSentences(row.text)),
      ],
    },
    ...projects.map((project) => ({
      id: `project-${project.slug}`,
      title: project.title,
      url: '/projects',
      sentences: [project.summary],
    })),
    {
      id: 'about',
      title: label('about'),
      url: '/about',
      sentences: site.about.flatMap(splitSentences),
    },
    {
      id: 'credentials',
      title: site.ui.credentials,
      url: '/about',
      sentences: [...site.credentials],
    },
    ...posts.map((post) => ({
      id: `post-${post.slug}`,
      title: post.title,
      url: `/writing/${post.slug}`,
      sentences: [post.summary, ...plainSentences(post.body)],
    })),
  ];
}
