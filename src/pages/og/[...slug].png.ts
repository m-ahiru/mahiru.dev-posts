// Vorschaubild (og:image) für jeden Post, automatisch beim Build erzeugt:
// Cover als Polaroid, daneben Titel, Werk und Autor – im Stil der übrigen Embeds.
// Erreichbar unter /og/<slug>.png
import type { APIRoute, GetStaticPaths } from 'astro';
import fs from 'node:fs/promises';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import { getPosts, type Post } from '../../lib/posts';

export const getStaticPaths: GetStaticPaths = async () =>
  (await getPosts()).map((entry) => ({ params: { slug: entry.id }, props: { entry } }));

const W = 1200, H = 630;
const ACCENT = '#b490fc';
const fontDir = (pkg: string) => path.join(process.cwd(), 'node_modules', '@fontsource', pkg, 'files');

let fontsCache: any[] | null = null;
async function fonts() {
  if (fontsCache) return fontsCache;
  const f = async (pkg: string, file: string) => fs.readFile(path.join(fontDir(pkg), file));
  fontsCache = [];
  for (const sub of ['latin', 'latin-ext']) {
    fontsCache.push(
      { name: 'Fraunces', data: await f('fraunces', `fraunces-${sub}-600-italic.woff`), weight: 600, style: 'italic' },
      { name: 'Fraunces', data: await f('fraunces', `fraunces-${sub}-700-normal.woff`), weight: 700, style: 'normal' },
      { name: 'Literata', data: await f('literata', `literata-${sub}-400-normal.woff`), weight: 400, style: 'normal' },
    );
  }
  return fontsCache;
}

/** Cover laden, auf 720px verkleinern (sharp, falls vorhanden) und als data-URL zurückgeben. */
async function coverData(cover?: string): Promise<string | null> {
  if (!cover) return null;
  try {
    const file = path.join(process.cwd(), 'public', cover.replace(/^\//, ''));
    const buf = await fs.readFile(file);
    try {
      const sharp = (await import('sharp')).default;
      const out = await sharp(buf).resize(720, 720, { fit: 'cover' }).jpeg({ quality: 82 }).toBuffer();
      return `data:image/jpeg;base64,${out.toString('base64')}`;
    } catch {
      const ext = path.extname(file).slice(1).toLowerCase().replace('jpg', 'jpeg');
      return `data:image/${ext};base64,${buf.toString('base64')}`;
    }
  } catch {
    return null;
  }
}

// kleine Helfer, damit das Layout unten lesbar bleibt
const box = (style: Record<string, any>, children?: any) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });
const text = (style: Record<string, any>, children: string) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });

function petal(x: number, y: number, s: number, r: number, o = 0.85) {
  return box({
    position: 'absolute', left: x, top: y, width: s, height: s * 0.72, opacity: o,
    borderRadius: `${s}px 0 ${s}px 0`, transform: `rotate(${r}deg)`,
    backgroundImage: `linear-gradient(135deg, #e6d8ff, #c7aefc 45%, ${ACCENT})`,
  });
}

function layout(entry: Post, img: string | null) {
  const { title, work, author, unfinished, locked } = entry.data;
  const size = title.length > 52 ? 54 : title.length > 36 ? 64 : title.length > 22 ? 76 : 92;
  const meta = [work, author].filter(Boolean).join('  ·  ');
  const tags = [unfinished && 'unfinished', locked && 'locked'].filter(Boolean) as string[];

  return box(
    {
      width: W, height: H, position: 'relative', overflow: 'hidden', backgroundColor: '#07060b',
      backgroundImage: 'radial-gradient(rgba(255,255,255,0.07) 1.2px, transparent 1.2px)', backgroundSize: '36px 36px',
      fontFamily: 'Literata', color: '#e8e6e1',
    },
    [
      // Lichter & Ringe
      box({ position: 'absolute', left: 620, top: -300, width: 900, height: 900, borderRadius: 450, backgroundImage: 'radial-gradient(circle, rgba(180,144,252,0.24), rgba(180,144,252,0) 65%)' }),
      box({ position: 'absolute', left: -300, top: 260, width: 900, height: 900, borderRadius: 450, backgroundImage: 'radial-gradient(circle, rgba(88,64,190,0.22), rgba(88,64,190,0) 65%)' }),
      box({ position: 'absolute', left: 610, top: 0, width: 640, height: 640, borderRadius: 320, border: '1px solid rgba(180,144,252,0.10)' }),
      box({ position: 'absolute', left: 520, top: -90, width: 820, height: 820, borderRadius: 410, border: '1px solid rgba(180,144,252,0.07)' }),

      // Text links
      box({ position: 'absolute', left: 72, top: 64, bottom: 64, width: img ? 600 : 1056, flexDirection: 'column', justifyContent: 'space-between' }, [
        box({ alignItems: 'baseline', gap: 10, fontSize: 26 }, [
          text({ color: ACCENT, fontSize: 20 }, '~/'),
          text({ fontFamily: 'Fraunces', fontWeight: 700 }, 'mahiru'),
          text({ color: '#5b5b62', fontSize: 18, marginLeft: 14, letterSpacing: 3 }, 'POSTS'),
        ]),
        box({ flexDirection: 'column', gap: 22 }, [
          text({
            fontFamily: 'Fraunces', fontStyle: 'italic', fontWeight: 600, fontSize: size, lineHeight: 1.02, letterSpacing: -1.5,
            backgroundImage: `linear-gradient(100deg, #f6f2ff 0%, #e8e6e1 40%, #d9c8ff 70%, ${ACCENT} 100%)`,
            backgroundClip: 'text', color: 'transparent', paddingBottom: 6,
          }, title),
          box({ width: 72, height: 3, backgroundColor: ACCENT }),
          ...(meta ? [text({ fontSize: 22, color: '#9a99a0', letterSpacing: 1 }, meta)] : []),
        ]),
        box({ gap: 10 }, tags.map((t) => text({
          fontSize: 16, letterSpacing: 2, color: ACCENT, padding: '6px 16px', borderRadius: 999,
          border: `1px solid rgba(180,144,252,0.55)`, textTransform: 'uppercase',
        }, t))),
      ]),

      // Polaroid rechts
      // (Schatten als eigener Verlauf: boxShadow + rotate bringt resvg zum Absturz)
      ...(img ? [
        box({ position: 'absolute', left: 690, top: 120, width: 500, height: 520, backgroundImage: 'radial-gradient(ellipse at center, rgba(0,0,0,0.75), rgba(0,0,0,0) 68%)' }),
        box({
          position: 'absolute', left: 742, top: 92, padding: 14, paddingBottom: 54, backgroundColor: '#f4f2ec',
          transform: 'rotate(-3deg)',
        }, [{ type: 'img', props: { src: img, width: 360, height: 360, style: { objectFit: 'cover' } } }]),
      ] : []),

      // Sakura
      petal(1120, 54, 18, 20), petal(706, 560, 15, -30), petal(520, 40, 11, 60, 0.6), petal(1150, 520, 13, 40, 0.7), petal(60, 590, 12, -10, 0.6),
    ],
  );
}

export const GET: APIRoute = async ({ props }) => {
  const entry = props.entry as Post;
  const svg = await satori(layout(entry, await coverData(entry.data.cover)) as any, { width: W, height: H, fonts: (await fonts()) as any });
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng();
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
};
