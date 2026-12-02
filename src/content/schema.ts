import { z } from 'zod';
import { markersAreBalanced } from './markers.ts';

// Objects are strict so that a misspelt field name fails the build instead of being ignored.

const text = z.string().trim().min(1);
const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be a URL-safe id');
const markedText = text.refine(markersAreBalanced, 'has unbalanced [[ ]] markers');

const routeIds = ['home', 'principles', 'journey', 'writing', 'projects', 'about'] as const;

const pageText = z.strictObject({ journey: text, writing: text, projects: text, about: text });

const advice = z.strictObject({ heading: text, sentence: text });
const option = z.strictObject({ label: text, heading: text, sentence: text });

const toolsSchema = z.strictObject({
  tradeoff: z.strictObject({
    sliders: z.strictObject({ value: text, build: text, run: text, wrong: text }),
    verdictLabel: text,
    verdicts: z.strictObject({
      kill: advice,
      scaleBack: advice,
      personInLoop: advice,
      cheaperRoute: advice,
      build: advice,
    }),
  }),
  qualityCost: z.strictObject({
    questionLabel: text,
    options: z.strictObject({ retry: option, fix: option, harm: option }),
    tasksLabel: text,
    tokensLabel: text,
    priceLabel: text,
    resultLabel: text,
    nowLabel: text,
    cutLabel: text,
    savedLabel: text,
  }),
});

export const siteSchema = z
  .strictObject({
    name: text,
    role: text,
    location: text,
    headline: text,
    headlineAccentWord: text,
    pitch: text,
    headlineLines: z.array(text).length(4),
    heroEyebrow: text,
    heroButtons: z
      .array(z.strictObject({ label: text, action: z.enum(['principles', 'tour', 'about']) }))
      .length(3),
    glance: z.array(z.strictObject({ stat: text, caption: text })).length(4),
    path: z.array(text).length(4),
    factsLine: text,
    principlesHeading: text,
    email: z.email(),
    linkedin: z.url({ protocol: /^https$/ }),
    linkedinLabel: text,
    nav: z.array(z.strictObject({ id: z.enum(routeIds), label: text })).min(1),
    pathDetail: z.array(z.strictObject({ label: text, line: text })).length(4),
    pageHeadings: pageText,
    about: z.array(text).min(1),
    credentials: z.array(text).min(1),
    ask: z.strictObject({
      title: text,
      placeholder: text,
      defaultPrompt: text,
      pagePrompts: pageText,
      noAnswer: text,
      submit: text,
      fromLabel: text,
      closestLabel: text,
    }),
    outsideWork: z.array(text).min(1).optional(),
    // Short interface labels: headings, links and tags.
    ui: z.strictObject({
      linkedinName: text,
      credentials: text,
      contact: text,
      email: text,
      resume: text,
      outsideWork: text,
      noPosts: text,
      resumeFile: text,
      projectLink: text,
      projectPost: text,
      allWriting: text,
      notFoundEyebrow: text,
      notFoundHeading: text,
      chooseHint: text,
      dragHint: text,
      stepOf: text,
      scrollCue: text,
      swipeCue: text,
      continueCue: text,
      skipToJourney: text,
      storyLink: text,
      tourStop: text,
      fullJourney: text,
      allProjects: text,
      storyTab: text,
      methodTab: text,
      slideSwipeHint: text,
    }),
    tools: toolsSchema,
    // The closing invitation on Home: an idea taken to a working MVP and a roadmap, with a contact form.
    idea: z.strictObject({
      eyebrow: text,
      heading: text,
      // Words of `heading` shown in the accent colour.
      accentWords: text,
      lede: text,
      steps: z.array(z.strictObject({ label: text, line: text })).length(4),
      note: text,
      form: z.strictObject({
        heading: text,
        name: text,
        organisation: text,
        phone: text,
        email: text,
        linkedin: text,
        linkedinPlaceholder: text,
        optional: text,
        message: text,
        messagePlaceholder: text,
        modeLabel: text,
        modes: z
          .array(z.strictObject({ value: z.enum(['email', 'phone', 'video', 'linkedin']), label: text }))
          .length(4),
        submit: text,
        sending: text,
        privacy: text,
        sentHeading: text,
        sentLine: text,
        back: text,
        failed: text,
        unavailable: text,
        errors: z.strictObject({
          name: text,
          email: text,
          phone: text,
          phoneNeeded: text,
          linkedin: text,
          message: text,
          mode: text,
        }),
      }),
    }),
    // The closing block of the Journey page. `principles` are principle ids, checked against
    // principles.json when the content is validated.
    journeyNow: z.strictObject({
      heading: text,
      // The heading over the chapters, which follow the block.
      pathHeading: text,
      summary: text,
      fromLabel: text,
      whatLabel: text,
      principlesLabel: text,
      rows: z
        .array(z.strictObject({ from: text, text, principles: z.array(slug).min(1) }))
        .min(1),
    }),
  })
  .superRefine((site, ctx) => {
    if (site.headlineLines.join(' ') !== site.headline) {
      ctx.addIssue({
        code: 'custom',
        path: ['headlineLines'],
        message: 'joined with spaces must equal "headline" exactly',
      });
    }
    if (!site.idea.heading.includes(site.idea.accentWords)) {
      ctx.addIssue({
        code: 'custom',
        path: ['idea', 'accentWords'],
        message: 'must be words in "idea.heading"',
      });
    }
    if (!site.headline.includes(site.headlineAccentWord)) {
      ctx.addIssue({
        code: 'custom',
        path: ['headlineAccentWord'],
        message: 'must be a word in "headline"',
      });
    }
  });

const principleSchema = z
  .strictObject({
    id: slug,
    n: text,
    area: text,
    title: text,
    belief: text,
    // The result shown with a principle. Both are null for a principle with no figure to show.
    stat: text.nullable(),
    statCaption: text.nullable(),
    brief: markedText,
    story: markedText,
    outcome: text,
    steps: z.array(text).length(4),
    tool: z.enum(['tradeoff', 'quality-cost']).nullable(),
    toolName: text.nullable(),
    askPrompt: text,
    faqId: slug,
  })
  .superRefine((principle, ctx) => {
    if ((principle.stat === null) !== (principle.statCaption === null)) {
      ctx.addIssue({
        code: 'custom',
        path: ['statCaption'],
        message: 'must be set when "stat" is set, and null when it is null',
      });
    }
    if ((principle.tool === null) !== (principle.toolName === null)) {
      ctx.addIssue({
        code: 'custom',
        path: ['toolName'],
        message: 'must be set when "tool" is set, and null when it is null',
      });
    }
  });

export const principlesSchema = z
  .array(principleSchema)
  .length(6)
  .superRefine((principles, ctx) => {
    principles.forEach((principle, index) => {
      const expected = String(index + 1).padStart(2, '0');
      if (principle.n !== expected) {
        ctx.addIssue({ code: 'custom', path: [index, 'n'], message: `must be "${expected}"` });
      }
    });
  });

export const faqSchema = z
  .array(
    z.strictObject({
      id: slug,
      question: text,
      keywords: z
        .array(text.refine((word) => word === word.toLowerCase(), 'must be lower-case'))
        .min(1),
      answer: text,
      source: text,
    }),
  )
  .min(1);

const labelled = z.strictObject({ label: text, text });

// One chapter of the Journey, in the order lived: what he did and produced (`parts`), the one thing
// he took with him (`took`), and, where the resume says so, `arrival`: why or how he came to this
// seat. The page shows the chapters in reverse.
export const journeySchema = z
  .array(
    z.strictObject({
      years: text,
      role: text,
      context: text,
      parts: z.array(labelled).min(1).max(3),
      took: labelled,
      arrival: labelled.nullable(),
    }),
  )
  .min(2);

export const projectsSchema = z.array(
  z.strictObject({
    slug,
    status: z.enum(['Building', 'Idea', 'Shipped', 'Paused']),
    title: text,
    summary: text,
    // Optional: a link to the project itself, and the slug of a published post that writes it up.
    link: z.url({ protocol: /^https$/ }).optional(),
    post: slug.optional(),
  }),
);

export const contentSchemas = {
  site: siteSchema,
  principles: principlesSchema,
  faq: faqSchema,
  journey: journeySchema,
  projects: projectsSchema,
} as const;

export type Content = {
  [Name in keyof typeof contentSchemas]: z.infer<(typeof contentSchemas)[Name]>;
};

export type ContentName = keyof Content;
