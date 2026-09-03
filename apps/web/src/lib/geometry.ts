import type { BaseElement, Point } from '@collab/shared';

export function screenToWorld(screen: Point, pan: Point, zoom: number): Point {
  return {
    x: (screen.x - pan.x) / zoom,
    y: (screen.y - pan.y) / zoom,
  };
}

export function worldToScreen(world: Point, pan: Point, zoom: number): Point {
  return {
    x: world.x * zoom + pan.x,
    y: world.y * zoom + pan.y,
  };
}

export interface RectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function getElementBounds(el: BaseElement): RectBox {
  if ((el.type === 'freehand' || el.type === 'line' || el.type === 'arrow') && el.points && el.points.length >= 2) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < el.points.length; i += 2) {
      const px = el.x + (el.points[i] ?? 0);
      const py = el.y + (el.points[i + 1] ?? 0);
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    }
    return {
      x: minX - 10,
      y: minY - 10,
      width: Math.max(20, maxX - minX + 20),
      height: Math.max(20, maxY - minY + 20),
    };
  }

  return {
    x: el.x,
    y: el.y,
    width: Math.abs(el.width),
    height: Math.abs(el.height),
  };
}

export function rectsIntersect(a: RectBox, b: RectBox): boolean {
  return (
    a.x <= b.x + b.width &&
    a.x + a.width >= b.x &&
    a.y <= b.y + b.height &&
    a.y + a.height >= b.y
  );
}

export function isElementInViewport(
  el: BaseElement,
  pan: Point,
  zoom: number,
  stageSize: { width: number; height: number },
  padding = 120,
): boolean {
  const topLeft = screenToWorld({ x: -padding, y: -padding }, pan, zoom);
  const bottomRight = screenToWorld(
    { x: stageSize.width + padding, y: stageSize.height + padding },
    pan,
    zoom,
  );
  const viewportBox: RectBox = {
    x: topLeft.x,
    y: topLeft.y,
    width: bottomRight.x - topLeft.x,
    height: bottomRight.y - topLeft.y,
  };
  return rectsIntersect(getElementBounds(el), viewportBox);
}

function perpendicularDistance(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.hypot(p.x - projX, p.y - projY);
}

/**
 * Ramer-Douglas-Peucker simplification for flat [x0, y0, x1, y1, ...] points.
 */
export function simplifyPoints(flatPoints: number[], epsilon = 1.5): number[] {
  if (flatPoints.length <= 4) return flatPoints;

  const pts: Point[] = [];
  for (let i = 0; i < flatPoints.length; i += 2) {
    pts.push({ x: flatPoints[i] ?? 0, y: flatPoints[i + 1] ?? 0 });
  }

  const rdp = (list: Point[]): Point[] => {
    if (list.length <= 2) return list;
    const first = list[0]!;
    const last = list[list.length - 1]!;
    let maxDist = 0;
    let index = 0;

    for (let i = 1; i < list.length - 1; i++) {
      const dist = perpendicularDistance(list[i]!, first, last);
      if (dist > maxDist) {
        maxDist = dist;
        index = i;
      }
    }

    if (maxDist > epsilon) {
      const left = rdp(list.slice(0, index + 1));
      const right = rdp(list.slice(index));
      return [...left.slice(0, -1), ...right];
    }

    return [first, last];
  };

  const simplified = rdp(pts);
  const out: number[] = [];
  for (const p of simplified) {
    out.push(Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10);
  }
  return out;
}
