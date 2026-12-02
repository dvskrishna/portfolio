import { contentSchemas, type Content, type ContentName } from './schema.ts';

export const contentNames = Object.keys(contentSchemas) as ContentName[];

export type RawContent = Record<ContentName, unknown>;

export type ValidationResult =
  | { ok: true; content: Content }
  | { ok: false; errors: string[] };

function fieldName(path: PropertyKey[]): string {
  return path.reduce<string>((name, part) => {
    if (typeof part === 'number') return `${name}[${part}]`;
    return name ? `${name}.${String(part)}` : String(part);
  }, '');
}

function message(file: ContentName, path: PropertyKey[], detail: string): string {
  return `${file}.json: ${fieldName(path) || '(top level)'}: ${detail}`;
}

function duplicates(
  file: ContentName,
  field: string,
  items: ReadonlyArray<Record<string, unknown>>,
): string[] {
  const seen = new Set<unknown>();
  return items.flatMap((item, index) => {
    if (!seen.has(item[field])) {
      seen.add(item[field]);
      return [];
    }
    return [message(file, [index, field], `duplicate value "${String(item[field])}"`)];
  });
}

/** Rules that span items or files. They run once every file matches its own schema. */
function crossChecks(content: Content): string[] {
  const faqIds = new Set(content.faq.map((entry) => entry.id));
  const principleIds = new Set(content.principles.map((principle) => principle.id));
  return [
    ...duplicates('principles', 'id', content.principles),
    ...duplicates('faq', 'id', content.faq),
    ...duplicates('projects', 'slug', content.projects),
    ...content.site.journeyNow.rows.flatMap((row, index) =>
      row.principles
        .filter((id) => !principleIds.has(id))
        .map((id) =>
          message('site', ['journeyNow', 'rows', index, 'principles'], `no principle "${id}" in principles.json`),
        ),
    ),
    ...content.principles.flatMap((principle, index) =>
      faqIds.has(principle.faqId)
        ? []
        : [
            message(
              'principles',
              [index, 'faqId'],
              `no entry "${principle.faqId}" in faq.json`,
            ),
          ],
    ),
  ];
}

export function validateContent(raw: RawContent): ValidationResult {
  const errors: string[] = [];
  const parsed: Record<string, unknown> = {};

  for (const name of contentNames) {
    const result = contentSchemas[name].safeParse(raw[name]);
    if (result.success) {
      parsed[name] = result.data;
    } else {
      errors.push(...result.error.issues.map((i) => message(name, i.path, i.message)));
    }
  }
  if (errors.length > 0) return { ok: false, errors };

  const content = parsed as Content;
  const crossErrors = crossChecks(content);
  return crossErrors.length > 0 ? { ok: false, errors: crossErrors } : { ok: true, content };
}
