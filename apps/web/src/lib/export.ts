import { sortElementsByZIndex, type BaseElement } from '@collab/shared';
import type Konva from 'konva';

function downloadDataUrl(url: string, filename: string): void {
  const link = document.createElement('a');
  link.download = filename;
  link.href = url;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportStageToPNG(stage: Konva.Stage, filename = 'whiteboard.png'): void {
  const dataUrl = stage.toDataURL({ pixelRatio: 2 });
  downloadDataUrl(dataUrl, filename);
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function exportElementsToSVG(
  elements: Record<string, BaseElement>,
  filename = 'whiteboard.svg',
): void {
  const active = sortElementsByZIndex(
    Object.values(elements).filter((el) => !el.isDeleted),
  );

  if (active.length === 0) return;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const el of active) {
    minX = Math.min(minX, el.x);
    minY = Math.min(minY, el.y);
    maxX = Math.max(maxX, el.x + Math.max(el.width, 40));
    maxY = Math.max(maxY, el.y + Math.max(el.height, 40));
  }

  const pad = 24;
  const vbX = minX - pad;
  const vbY = minY - pad;
  const vbW = Math.max(200, maxX - minX + pad * 2);
  const vbH = Math.max(200, maxY - minY + pad * 2);

  const svgNodes = active.map((el) => {
    const fill = el.fillColor === 'transparent' ? 'none' : el.fillColor;
    const transform = el.rotation
      ? ` transform="rotate(${el.rotation} ${el.x} ${el.y})"`
      : '';

    switch (el.type) {
      case 'rect':
        return `<rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="4" stroke="${el.strokeColor}" stroke-width="${el.strokeWidth}" fill="${fill}" opacity="${el.opacity}"${transform} />`;
      case 'ellipse':
        return `<ellipse cx="${el.x + el.width / 2}" cy="${el.y + el.height / 2}" rx="${Math.abs(el.width) / 2}" ry="${Math.abs(el.height) / 2}" stroke="${el.strokeColor}" stroke-width="${el.strokeWidth}" fill="${fill}" opacity="${el.opacity}"${transform} />`;
      case 'sticky':
        return `<g opacity="${el.opacity}"${transform}><rect x="${el.x}" y="${el.y}" width="${el.width}" height="${el.height}" rx="6" stroke="${el.strokeColor}" stroke-width="${el.strokeWidth}" fill="${fill === 'none' ? '#fef08a' : fill}" /><text x="${el.x + 12}" y="${el.y + 28}" font-family="sans-serif" font-size="${el.fontSize ?? 16}" fill="#0f172a">${escapeXml(el.content ?? '')}</text></g>`;
      case 'text':
        return `<text x="${el.x}" y="${el.y + (el.fontSize ?? 20)}" font-family="sans-serif" font-size="${el.fontSize ?? 20}" fill="${el.strokeColor}" opacity="${el.opacity}"${transform}>${escapeXml(el.content ?? '')}</text>`;
      case 'line':
      case 'arrow':
      case 'freehand': {
        const pts = el.points ?? [0, 0, el.width, el.height];
        const pairs: string[] = [];
        for (let i = 0; i < pts.length; i += 2) {
          pairs.push(`${el.x + (pts[i] ?? 0)},${el.y + (pts[i + 1] ?? 0)}`);
        }
        return `<polyline points="${pairs.join(' ')}" fill="none" stroke="${el.strokeColor}" stroke-width="${el.strokeWidth}" stroke-linecap="round" stroke-linejoin="round" opacity="${el.opacity}"${transform} />`;
      }
    }
  });

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" width="${vbW}" height="${vbH}">
  <rect x="${vbX}" y="${vbY}" width="${vbW}" height="${vbH}" fill="#ffffff" />
  ${svgNodes.join('\n  ')}
</svg>`;

  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  downloadDataUrl(url, filename);
  URL.revokeObjectURL(url);
}
