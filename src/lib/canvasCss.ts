import type {
  CanvasArtboard,
  CanvasLayer,
  LayerAnimation,
  LayerEntrance,
  LayerFilters,
  LayerHoverEffect,
  LayerMask,
  LayerShadow,
  TextShadowPreset,
} from '../types/schema';
import { sanitizeCssColor } from './slug';

export function buildClipPathCss(mask?: LayerMask): string {
  switch (mask) {
    case 'circle':
      return 'circle(50% at 50% 50%)';
    case 'rounded':
      return 'inset(0 round 24px)';
    case 'triangle':
      return 'polygon(50% 0%, 0% 100%, 100% 100%)';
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

export function getEntranceClass(entrance?: LayerEntrance): string {
  if (!entrance || entrance === 'none') return '';
  return `fw-enter-${entrance}`;
}

export function getHoverClass(hover?: LayerHoverEffect): string {
  if (!hover || hover === 'none') return '';
  return `fw-hover-${hover}`;
}

export function buildTextShadowCss(preset?: TextShadowPreset, accent = '#4f46e5'): string {
  const safeAccent = sanitizeCssColor(accent, '#4f46e5');
  switch (preset) {
    case 'soft':
      return '0 4px 16px rgba(15, 23, 42, 0.28)';
    case 'pop3d':
      return '1px 1px 0 rgba(15,23,42,0.18), 2px 2px 0 rgba(15,23,42,0.16), 3px 3px 0 rgba(15,23,42,0.14), 4px 4px 0 rgba(15,23,42,0.12), 5px 7px 14px rgba(15,23,42,0.22)';
    case 'neon':
      return `0 0 8px ${safeAccent}, 0 0 18px ${safeAccent}, 0 0 36px ${safeAccent}`;
    default:
      return 'none';
  }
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

export function buildTransformCss(
  layer: Pick<
    CanvasLayer,
    'rotation' | 'rotateX' | 'rotateY' | 'perspective' | 'translateZ' | 'skewX' | 'skewY' | 'flipX' | 'flipY'
  >,
): string {
  const parts: string[] = [];
  if (layer.perspective && layer.perspective > 0) parts.push(`perspective(${layer.perspective}px)`);
  if (layer.translateZ) parts.push(`translateZ(${layer.translateZ}px)`);
  if (layer.rotateX) parts.push(`rotateX(${layer.rotateX}deg)`);
  if (layer.rotateY) parts.push(`rotateY(${layer.rotateY}deg)`);
  if (layer.rotation) parts.push(`rotate(${layer.rotation}deg)`);
  if (layer.skewX) parts.push(`skewX(${layer.skewX}deg)`);
  if (layer.skewY) parts.push(`skewY(${layer.skewY}deg)`);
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

/** Axis-aligned bounding box of a layer after accounting for its rotation angle around its center. */
export function computeLayerRotatedBounds(
  layer: Pick<CanvasLayer, 'x' | 'y' | 'width' | 'height' | 'rotation'>,
): { minX: number; minY: number; maxX: number; maxY: number } {
  const angle = ((layer.rotation || 0) * Math.PI) / 180;
  if (Math.abs(angle) < 1e-4) {
    return {
      minX: layer.x,
      minY: layer.y,
      maxX: layer.x + layer.width,
      maxY: layer.y + layer.height,
    };
  }
  const cx = layer.x + layer.width / 2;
  const cy = layer.y + layer.height / 2;
  const hw = layer.width / 2;
  const hh = layer.height / 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const ex = Math.abs(hw * cos) + Math.abs(hh * sin);
  const ey = Math.abs(hw * sin) + Math.abs(hh * cos);
  return {
    minX: cx - ex,
    minY: cy - ey,
    maxX: cx + ex,
    maxY: cy + ey,
  };
}
