import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AboutView } from '../../src/components/AboutView';
import { content } from '../../src/content';

const render = (hasResume: boolean, site = content.site) =>
  renderToStaticMarkup(createElement(AboutView, { site, eyebrow: 'About', hasResume }));

describe('About', () => {
  it('links to the resume when the file exists', () => {
    const html = render(true);
    expect(html).toContain('href="/resume.pdf"');
    expect(html).toContain(`download="${content.site.ui.resumeFile}"`);
    expect(html).toContain(content.site.ui.resume);
  });

  it('omits the resume button when the file does not exist', () => {
    const html = render(false);
    expect(html).not.toContain('resume.pdf');
    expect(html).not.toContain(content.site.ui.resume);
  });

  it('renders "Outside work" only when the content has it', () => {
    expect(render(false)).not.toContain(content.site.ui.outsideWork);
    const html = render(false, { ...content.site, outsideWork: ['A line from the fixture.'] });
    expect(html).toContain(content.site.ui.outsideWork);
    expect(html).toContain('A line from the fixture.');
  });
});
