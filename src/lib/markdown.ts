import type { Element, Root } from 'hast';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';

/** A wide code block scrolls sideways, so the keyboard must be able to reach it. */
function focusableCodeBlocks() {
  const visit = (node: Root | Element): void => {
    if (node.type === 'element' && node.tagName === 'pre') node.properties.tabIndex = 0;
    for (const child of node.children) if (child.type === 'element') visit(child);
  };
  return (tree: Root): void => visit(tree);
}

const processor = unified()
  .use(remarkParse)
  .use(remarkRehype) // raw HTML in the source is dropped here
  .use(rehypeSanitize) // and unsafe attributes and link protocols here
  .use(focusableCodeBlocks)
  .use(rehypeStringify)
  .freeze();

export async function renderMarkdown(markdown: string): Promise<string> {
  return String(await processor.process(markdown));
}
