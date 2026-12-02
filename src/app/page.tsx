import { BelowStage } from '@/components/home/BelowStage';
import { HomeStage } from '@/components/home/HomeStage';
import { content } from '@/content';
import { pageMetadata } from '@/lib/page-meta';
import { jsonForScript, personJsonLd } from '@/lib/structured-data';

// Title and description are the layout's: the name and role, and the pitch.
const fullTitle = `${content.site.name} · ${content.site.role}`;
export const metadata = {
  ...pageMetadata(content.site.name, content.site.pitch, '/', { fullTitle }),
  title: { absolute: fullTitle },
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonForScript(personJsonLd(content.site)) }}
      />
      <HomeStage site={content.site} principles={content.principles} />
      <BelowStage />
    </>
  );
}
