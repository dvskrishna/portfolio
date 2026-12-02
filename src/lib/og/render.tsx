import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { content } from '@/content';

export const OG_SIZE = { width: 1200, height: 630 } as const;

// A static instance of Archivo at the headline's weight and width (900, 112%), made from the open
// font with fontTools; the image renderer cannot use a variable font's width axis.
const font = () => readFile(join(process.cwd(), 'assets', 'fonts', 'archivo-900-112.ttf'));

const ACCENT = '#3d5cff';
const GLOW = '#8fa2ff';

/** 1200x630: the dark stage, the headline with its accent word, the portrait with its block. */
export async function renderShareImage() {
  const { site } = content;
  const portrait = `data:image/jpeg;base64,${(await readFile(join(process.cwd(), 'assets', 'avatar-og.jpg'))).toString('base64')}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          background: 'radial-gradient(60% 70% at 40% 45%, #16215a 0%, rgba(13,20,48,0.6) 45%, #070b18 78%)',
          backgroundColor: '#070b18',
          fontFamily: 'Archivo',
          color: '#f4f6fc',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 0 0 72px', width: 760 }}>
          <div style={{ fontSize: 22, letterSpacing: 4, textTransform: 'uppercase', color: '#a9b3cf', marginBottom: 28 }}>
            {site.heroEyebrow}
          </div>
          {site.headlineLines.map((line) => (
            <div key={line} style={{ display: 'flex', fontSize: 84, lineHeight: 0.98, letterSpacing: -2 }}>
              {line.split(' ').map((word, index) => (
                <span
                  key={index}
                  style={{ color: word.replace(/[^\p{L}]/gu, '') === site.headlineAccentWord ? GLOW : undefined, marginRight: 20 }}
                >
                  {word}
                </span>
              ))}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', position: 'absolute', right: 104, top: 70, width: 340, height: 490 }}>
          <div style={{ position: 'absolute', left: 22, top: 22, width: 340, height: 490, background: ACCENT, display: 'flex' }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={portrait}
            alt=""
            width={340}
            height={490}
            style={{ position: 'absolute', left: 0, top: 0, objectFit: 'cover', border: `2px solid ${ACCENT}` }}
          />
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: [{ name: 'Archivo', data: await font(), weight: 900, style: 'normal' }] },
  );
}
