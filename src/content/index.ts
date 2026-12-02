import faq from '../../content/faq.json';
import journey from '../../content/journey.json';
import principles from '../../content/principles.json';
import projects from '../../content/projects.json';
import site from '../../content/site.json';
import { validateContent } from './validate';

const result = validateContent({ faq, journey, principles, projects, site });
if (!result.ok) throw new Error(`Invalid content:\n${result.errors.join('\n')}`);

/** The only way components read site copy. */
export const content = result.content;
