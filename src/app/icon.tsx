import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const size = { width: 32, height: 32 };
export const contentType = 'image/png';
export const dynamic = 'force-static';

// The initials "KD" in white on the accent colour, in the headline's face.
export default async function Icon() {
  const font = await readFile(join(process.cwd(), 'assets', 'fonts', 'archivo-900-112.ttf'));
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#2146f5',
          color: '#ffffff',
          fontFamily: 'Archivo',
          fontSize: 17,
          letterSpacing: -1,
        }}
      >
        KD
      </div>
    ),
    { ...size, fonts: [{ name: 'Archivo', data: font, weight: 900, style: 'normal' }] },
  );
}
