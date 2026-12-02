import type { Content } from '@/content/schema';
import { fitFontSize, wrapLines } from '@/lib/prism-math';

/**
 * One canvas holds all six faces side by side. Sizes and colours are the reference draft's, except
 * that the two smallest texts are larger (decision A17).
 */
export const FACE_WIDTH = 512;
export const FACE_HEIGHT = 768;

export type FaceFonts = { display: string; body: string };
export type Face = Pick<
  Content['principles'][number],
  'n' | 'area' | 'title' | 'stat' | 'statCaption'
>;

const spacedCapitals = (text: string) => text.toUpperCase().split('').join(' ');

const styles = (fonts: FaceFonts) => ({
  number: `900 190px ${fonts.display}`,
  area: `700 30px ${fonts.display}`,
  title: `800 50px ${fonts.display}`,
  stat: (size: number) => `900 ${size}px ${fonts.display}`,
  caption: `500 30px ${fonts.body}`,
});

/**
 * Loads every face of every font the canvas will use, for the exact text. Waiting for the page's
 * fonts alone can miss characters that only the canvas needs, such as the arrow in a result.
 */
export async function loadFaceFonts(faces: ReadonlyArray<Face>, fonts: FaceFonts): Promise<void> {
  const style = styles(fonts);
  const wanted = faces.flatMap((face) => [
    [style.number, face.n],
    [style.area, spacedCapitals(face.area)],
    [style.title, face.title],
    ...(face.stat === null ? [] : [[style.stat(104), face.stat]]),
    ...(face.statCaption === null ? [] : [[style.caption, face.statCaption]]),
  ]);
  // A font that cannot load leaves the fallback face, which is still readable.
  await Promise.allSettled(wanted.map(([font, text]) => document.fonts.load(font!, text)));
}

export function drawFaces(
  canvas: HTMLCanvasElement,
  faces: ReadonlyArray<Face>,
  fonts: FaceFonts,
): void {
  const W = FACE_WIDTH;
  const H = FACE_HEIGHT;
  const context = canvas.getContext('2d')!;
  const style = styles(fonts);

  faces.forEach((face, index) => {
    const x = index * W;
    const paragraph = (text: string, y: number, lineHeight: number) => {
      wrapLines(text, (line) => context.measureText(line).width, W - 80).forEach((line, row) =>
        context.fillText(line, x + 40, y + row * lineHeight),
      );
    };

    const background = context.createLinearGradient(0, 0, 0, H);
    background.addColorStop(0, index % 2 ? '#121c48' : '#0f173c');
    background.addColorStop(1, '#080d22');
    context.fillStyle = background;
    context.fillRect(x, 0, W, H);
    context.fillStyle = '#3d5cff';
    context.fillRect(x, 0, W, 12);
    context.strokeStyle = '#2a3672';
    context.lineWidth = 4;
    context.strokeRect(x + 2, 2, W - 4, H - 4);
    context.textBaseline = 'alphabetic';
    context.textAlign = 'left';

    context.fillStyle = '#3d5cff';
    context.font = style.number;
    context.fillText(face.n, x + 40, 210);

    context.fillStyle = '#a9b3cf';
    context.font = style.area;
    context.fillText(spacedCapitals(face.area), x + 42, 268);

    context.fillStyle = '#ffffff';
    context.font = style.title;
    paragraph(face.title, 345, 56);

    // A principle with no result has no stat block, and the face is left clear below its title.
    if (face.stat === null || face.statCaption === null) return;
    const result = face.stat;
    const size = fitFontSize(
      (candidate) => {
        context.font = style.stat(candidate);
        return context.measureText(result).width;
      },
      W - 80,
      104,
      40,
    );
    context.font = style.stat(size);
    context.fillStyle = '#8fa2ff';
    context.fillText(result, x + 40, H - 172);

    context.fillStyle = '#a9b3cf';
    context.font = style.caption;
    paragraph(face.statCaption, H - 122, 37);
  });
}
