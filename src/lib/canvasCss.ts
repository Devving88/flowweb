import type {
  CanvasArtboard,
  CanvasLayer,
  LayerAnimation,
  LayerFilters,
  LayerMask,
  LayerShadow,
} from '../types/schema';
import { sanitizeCssColor } from './slug';

export function buildClipPathCss(mask?: LayerMask): string {
  switch (mask) {
    case 'circle':
      return 'circle(50% at 50% 50%)';
    case 'rounded':
      return 'inset(0 round 24px)';
    case 'diamond':
      return 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)';
    case 'hexagon':
      return 'polygon(25% 4%, 75% 4%, 98% 50%, 75% 96%, 25% 96%, 2% 50%)';
    case 'star':
      return 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)';
    case 'heart':
      return 'polygon(50% 90%, 12% 56%, 2% 38%, 6% 20%, 22% 8%, 39% 12%, 50% 26%, 61% 12%, 78% 8%, 94% 20%, 98% 38%, 88% 56%)';
    default:
      return 'none';
  }
}

export function getAnimationClass(animation?: LayerAnimation): string {
  if (!animation || animation === 'none') return '';
  return `fw-anim-${animation}`;
}

export function buildFilterCss(filters?: Partial<LayerFilters>): string {
  if (!filters) return 'none';
  const blur = filters.blur ?? 0;
  const brightness = filters.brightness ?? 100;
  const contrast = filters.contrast ?? 100;
  const saturate = filters.saturate ?? 100;
  const hueRotate = filters.hueRotate ?? 0;
  const grayscale = filters.grayscale ?? 0;
  const sepia = filters.sepia ?? 0;
  const parts: string[] = [];
  if (blur > 0) parts.push(`blur(${blur}px)`);
  if (brightness !== 100) parts.push(`brightness(${brightness}%)`);
  if (contrast !== 100) parts.push(`contrast(${contrast}%)`);
  if (saturate !== 100) parts.push(`saturate(${saturate}%)`);
  if (hueRotate !== 0) parts.push(`hue-rotate(${hueRotate}deg)`);
  if (grayscale > 0) parts.push(`grayscale(${grayscale}%)`);
  if (sepia > 0) parts.push(`sepia(${sepia}%)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function buildShadowCss(shadow?: Partial<LayerShadow>): string {
  if (!shadow || !shadow.enabled) return 'none';
  const safeColor = sanitizeCssColor(shadow.color ?? 'rgba(15, 23, 42, 0.25)', 'rgba(15, 23, 42, 0.25)');
  return `${shadow.x ?? 0}px ${shadow.y ?? 12}px ${shadow.blur ?? 28}px ${shadow.spread ?? -6}px ${safeColor}`;
}

export function buildBackgroundCss(
  fill: string,
  useGradient: boolean,
  gradientEnd: string,
  gradientAngle: number,
): string {
  const safeStart = sanitizeCssColor(fill, 'transparent');
  if (useGradient) {
    const safeEnd = sanitizeCssColor(gradientEnd, safeStart);
    const angle = Number.isFinite(gradientAngle) ? Math.round(gradientAngle) : 135;
    return `linear-gradient(${angle}deg, ${safeStart}, ${safeEnd})`;
  }
  return safeStart;
}

export function buildArtboardBgCss(artboard: CanvasArtboard): string {
  return buildBackgroundCss(
    artboard.background,
    artboard.useGradient,
    artboard.gradientEnd,
    artboard.gradientAngle,
  );
}

export function buildSvgPathD(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const p = points[0];
    return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + 0.5).toFixed(1)} ${(p.y + 0.5).toFixed(1)}`;
  }
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const curr = points[i];
    const next = points[i + 1];
    const midX = (curr.x + next.x) / 2;
    const midY = (curr.y + next.y) / 2;
    d += ` Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

export function buildTransformCss(layer: Pick<CanvasLayer, 'rotation' | 'flipX' | 'flipY'>): string {
  const parts: string[] = [];
  if (layer.rotation) parts.push(`rotate(${layer.rotation}deg)`);
  if (layer.flipX) parts.push('scaleX(-1)');
  if (layer.flipY) parts.push('scaleY(-1)');
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function buildLayerPercentBox(layer: CanvasLayer, artboard: CanvasArtboard) {
  return {
    left: `${((layer.x / artboard.width) * 100).toFixed(3)}%`,
    top: `${((layer.y / artboard.height) * 100).toFixed(3)}%`,
    width: `${((layer.width / artboard.width) * 100).toFixed(3)}%`,
    height: `${((layer.height / artboard.height) * 100).toFixed(3)}%`,
  };
}
