import { content } from '@/content';
import { OG_SIZE, renderShareImage } from '@/lib/og/render';

export const alt = `${content.site.name} · ${content.site.role}`;
export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';

export default renderShareImage;
