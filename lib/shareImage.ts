// Draws a verse as a 1080×1080 image (app colors, logo) and shares it, or downloads it where sharing files is not supported.
// Web only: uses canvas and the Web Share API.
const SIZE = 1080;
const GOLD = '#D9A84E';
const SERIF = 'Georgia, "Times New Roman", serif';

// Logo glyph from assets/images/logo.svg (1024 grid): cross over an open book.
function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 1024, size / 1024);
  ctx.translate(0, 13); // same vertical centering as the app icon
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.roundRect(490, 226, 44, 318, 10);
  ctx.roundRect(420, 300, 184, 44, 10);
  ctx.fill();
  ctx.fill(new Path2D('M500 560 C 430 515 340 505 250 530 L 250 742 C 340 718 430 728 500 772 Z'));
  ctx.fill(new Path2D('M524 560 C 594 515 684 505 774 530 L 774 742 C 684 718 594 728 524 772 Z'));
  ctx.restore();
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

const quote = (text: string, lang: 'de' | 'en') => (lang === 'de' ? `„${text}“` : `“${text}”`);

export function drawVerseImage(text: string, reference: string, lang: 'de' | 'en'): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createRadialGradient(SIZE / 2, SIZE * 0.38, 0, SIZE / 2, SIZE * 0.38, SIZE * 0.75);
  bg.addColorStop(0, '#242B3A');
  bg.addColorStop(1, '#0E1117');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Largest font size at which the verse fits the text box; long verses shrink down to 30px.
  const quoted = quote(text, lang);
  const boxWidth = SIZE - 2 * 110;
  const boxHeight = 600;
  let size = 66;
  let lines: string[];
  for (;;) {
    ctx.font = `${size}px ${SERIF}`;
    lines = wrap(ctx, quoted, boxWidth);
    if (lines.length * size * 1.4 <= boxHeight || size <= 30) break;
    size -= 2;
  }
  // shortcut: verses that still do not fit at 30px are cut with "…"; none of the daily verses come close.
  const maxLines = Math.floor(boxHeight / (size * 1.4));
  if (lines.length > maxLines) lines = [...lines.slice(0, maxLines - 1), `${lines[maxLines - 1]} …`];

  const lineHeight = size * 1.4;
  const top = 150 + (boxHeight - lines.length * lineHeight) / 2;
  ctx.fillStyle = '#F2ECE0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, SIZE / 2, top + i * lineHeight));

  ctx.fillStyle = GOLD;
  ctx.font = `600 38px ${SERIF}`;
  ctx.fillText(reference, SIZE / 2, top + lines.length * lineHeight + 36);

  drawLogo(ctx, SIZE / 2 - 60, SIZE - 190, 120);
  ctx.font = `30px ${SERIF}`;
  ctx.fillStyle = '#A39B8C';
  ctx.fillText('Biblessed', SIZE / 2, SIZE - 66);
  return canvas;
}

export async function shareVerseImage(text: string, reference: string, lang: 'de' | 'en', fileName: string) {
  const canvas = drawVerseImage(text, reference, lang);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'));
  const file = new File([blob], `${fileName}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: `${quote(text, lang)} – ${reference}` });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') throw e; // user closed the share sheet
    }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
