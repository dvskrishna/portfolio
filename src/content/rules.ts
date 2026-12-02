// The non-negotiable copy rules from CLAUDE.md, applied to every string in content/.

type Rule = { name: string; pattern: RegExp };

const rules: Rule[] = [
  // U+2014 only. En dashes (year ranges) and the minus sign in "−90%" are allowed.
  { name: 'em dash', pattern: /—/ },
  { name: 'exclamation mark', pattern: /!/ },
  { name: 'emoji', pattern: /\p{Emoji_Presentation}|️/u },
  // North American numbers, with or without a country code or separators.
  {
    name: 'phone number',
    pattern: /(?<![\w.])(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}(?!\w)/,
  },
  // Any other number written with a leading "+" and a country code.
  { name: 'phone number', pattern: /\+\d(?:[\s().-]?\d){7,}/ },
  // Local seven-digit form.
  { name: 'phone number', pattern: /(?<![\w-])\d{3}-\d{4}(?![\w-])/ },
  { name: 'self-description', pattern: /\bthis (?:site|website|portfolio)\b/i },
  { name: 'self-description', pattern: /\bwelcome to my website\b|\btry this tool\b/i },
  { name: 'hiring language', pattern: /\bhiring\b|\bhire me\b|\bopen to work\b/i },
];

// The one allowed mention: the title of a project.
const allowedPhrases = ['Portfolio as a product'];

export function brokenRules(value: string): string[] {
  const checked = allowedPhrases.reduce((rest, phrase) => rest.replaceAll(phrase, ''), value);
  return [...new Set(rules.filter((r) => r.pattern.test(checked)).map((r) => r.name))];
}

/** Applies the rules to a post. Exclamation marks are allowed inside code, such as `!=`. */
export function scanPost(post: { slug: string; title: string; summary: string; body: string }): string[] {
  const prose = post.body.replace(/^(```|~~~)[\s\S]*?^\1/gm, '').replace(/`[^`\n]*`/g, '');
  const code = (rule: string) => rule !== 'exclamation mark';
  const found: Array<[string, string[]]> = [
    ['title', brokenRules(post.title)],
    ['summary', brokenRules(post.summary)],
    ['body', [...new Set([...brokenRules(prose), ...brokenRules(post.body).filter(code)])]],
  ];
  return found.flatMap(([field, names]) =>
    names.map((name) => `posts/${post.slug}.md: ${field}: ${name}`),
  );
}

/** Walks any JSON value and reports each string that breaks a rule, naming file and field. */
export function scanContent(files: Record<string, unknown>): string[] {
  const violations: string[] = [];
  const walk = (value: unknown, file: string, field: string) => {
    if (typeof value === 'string') {
      for (const rule of brokenRules(value)) {
        violations.push(`${file}.json: ${field}: ${rule} in "${value}"`);
      }
    } else if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, file, `${field}[${index}]`));
    } else if (value !== null && typeof value === 'object') {
      for (const [key, item] of Object.entries(value)) {
        walk(item, file, field ? `${field}.${key}` : key);
      }
    }
  };
  for (const [file, value] of Object.entries(files)) walk(value, file, '');
  return violations;
}
