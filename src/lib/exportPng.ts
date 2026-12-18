import type { CanvasArtboard, CanvasLayer } from '../types/schema';
import { buildFilterCss, buildSvgPathD } from './canvasCss';
import { toSlug } from './slug';

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function traceMaskPath(ctx: CanvasRenderingContext2D, layer: CanvasLayer) {
  const w = layer.width;
  const h = layer.height;
  if (layer.type === 'circle' || layer.mask === 'circle') {
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  if (layer.mask === 'triangle') {
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(0, h);
    ctx.lineTo(w, h);
    ctx.closePath();
    return;
  }
  if (layer.mask === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w, h / 2);
    ctx.lineTo(w / 2, h);
    ctx.lineTo(0, h / 2);
    ctx.closePath();
    return;
  }
  if (layer.mask === 'hexagon') {
    ctx.beginPath();
    ctx.moveTo(w * 0.25, h * 0.04);
    ctx.lineTo(w * 0.75, h * 0.04);
    ctx.lineTo(w * 0.98, h * 0.5);
    ctx.lineTo(w * 0.75, h * 0.96);
    ctx.lineTo(w * 0.25, h * 0.96);
    ctx.lineTo(w * 0.02, h * 0.5);
    ctx.closePath();
    return;
  }
  if (layer.mask === 'star') {
    const pts = [
      [0.5, 0], [0.61, 0.35], [0.98, 0.35], [0.68, 0.57], [0.79, 0.91],
      [0.5, 0.7], [0.21, 0.91], [0.32, 0.57], [0.02, 0.35], [0.39, 0.35],
    ];
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(w * px, h * py);
      else ctx.lineTo(w * px, h * py);
    });
    ctx.closePath();
    return;
  }
  if (layer.mask === 'heart') {
    const pts = [
      [0.5, 0.9], [0.12, 0.56], [0.02, 0.38], [0.06, 0.2],
      [0.22, 0.08], [0.39, 0.12], [0.5, 0.26], [0.61, 0.12],
      [0.78, 0.08], [0.94, 0.2], [0.98, 0.38], [0.88, 0.56],
    ];
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(w * px, h * py);
      else ctx.lineTo(w * px, h * py);
    });
    ctx.closePath();
    return;
  }
  const r = layer.mask === 'rounded' ? 24 : layer.borderRadius;
  traceRoundedRect(ctx, 0, 0, w, h, Math.max(0, r));
}

function makeFillStyle(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  start: string,
  useGradient: boolean,
  end: string,
  angleDeg: number,
): string | CanvasGradient {
  if (!useGradient) return start;
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const cx = w / 2;
  const cy = h / 2;
  const len = Math.max(w, h) / 2;
  const grad = ctx.createLinearGradient(
    cx - Math.cos(rad) * len,
    cy - Math.sin(rad) * len,
    cx + Math.cos(rad) * len,
    cy + Math.sin(rad) * len,
  );
  grad.addColorStop(0, start);
  grad.addColorStop(1, end);
  return grad;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function exportArtboardAsPng(
  artboard: CanvasArtboard,
  filenameBase = 'flowweb-design',
): Promise<void> {
  const scale = 2; // Crisp 2x Retina export!
  const canvas = document.createElement('canvas');
  canvas.width = artboard.width * scale;
  canvas.height = artboard.height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('เบราว์เซอร์ไม่รองรับ HTML5 Canvas export');

  ctx.scale(scale, scale);

  // Background
  ctx.fillStyle = makeFillStyle(
    ctx,
    artboard.width,
    artboard.height,
    artboard.background,
    artboard.useGradient,
    artboard.gradientEnd,
    artboard.gradientAngle,
  );
  ctx.fillRect(0, 0, artboard.width, artboard.height);

  for (const layer of artboard.layers) {
    if (!layer.visible) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, Math.max(0, layer.opacity));
    if (layer.blendMode && layer.blendMode !== 'normal') {
      ctx.globalCompositeOperation = layer.blendMode as GlobalCompositeOperation;
    }
    const filterCss = buildFilterCss(layer.filters);
    if (filterCss !== 'none' && 'filter' in ctx) {
      ctx.filter = filterCss;
    }

    const cx = layer.x + layer.width / 2;
    const cy = layer.y + layer.height / 2;
    ctx.translate(cx, cy);
    if (layer.rotation) ctx.rotate((layer.rotation * Math.PI) / 180);
    if (layer.flipX || layer.flipY) ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
    ctx.translate(-layer.width / 2, -layer.height / 2);

    if (layer.type === 'path') {
      const d = buildSvgPathD(layer.pathPoints);
      if (d) {
        const path = new Path2D(d);
        ctx.strokeStyle = layer.strokeColor;
        ctx.lineWidth = Math.max(1, layer.strokeWidth || 4);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke(path);
      }
      ctx.restore();
      continue;
    }

    if (layer.shadow.enabled) {
      ctx.shadowOffsetX = layer.shadow.x;
      ctx.shadowOffsetY = layer.shadow.y;
      ctx.shadowBlur = layer.shadow.blur;
      ctx.shadowColor = layer.shadow.color;
    }

    if (layer.type === 'rect' || layer.type === 'circle' || layer.type === 'line' || layer.type === 'button') {
      traceMaskPath(ctx, layer);
      if (layer.fill !== 'transparent') {
        ctx.fillStyle = makeFillStyle(
          ctx,
          layer.width,
          layer.height,
          layer.fill,
          layer.useGradient,
          layer.gradientEnd,
          layer.gradientAngle,
        );
        ctx.fill();
      }
      ctx.shadowColor = 'transparent';
      if (layer.strokeWidth > 0) {
        ctx.strokeStyle = layer.strokeColor;
        ctx.lineWidth = layer.strokeWidth;
        ctx.stroke();
      }
    }

    if (layer.type === 'image' && layer.imageSrc) {
      const img = await loadImage(layer.imageSrc);
      if (img) {
        ctx.save();
        traceMaskPath(ctx, layer);
        ctx.clip();
        ctx.drawImage(img, 0, 0, layer.width, layer.height);
        ctx.restore();
      }
    }

    if (layer.type === 'text' || layer.type === 'button' || layer.type === 'sticker') {
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = layer.color || '#0f172a';
      ctx.font = `${layer.fontWeight || 700} ${layer.fontSize || 28}px ${layer.fontFamily || 'sans-serif'}`;
      ctx.textBaseline = layer.type === 'button' || layer.type === 'sticker' ? 'middle' : 'top';
      ctx.textAlign = layer.type === 'button' || layer.type === 'sticker' ? 'center' : layer.textAlign;

      const lines = (layer.text || '').split('\n');
      const lineH = (layer.fontSize || 28) * (layer.lineHeight || 1.25);
      const tx =
        layer.type === 'button' || layer.type === 'sticker' || layer.textAlign === 'center'
          ? layer.width / 2
          : layer.textAlign === 'right'
            ? layer.width
            : 0;
      const startY =
        layer.type === 'button' || layer.type === 'sticker' ? layer.height / 2 : 0;
      lines.forEach((line, idx) => {
        ctx.fillText(line, tx, startY + idx * lineH, layer.width);
      });
    }

    ctx.restore();
  }

  let dataUrl: string;
  try {
    dataUrl = canvas.toDataURL('image/png');
  } catch {
    throw new Error(
      'ไม่สามารถส่งออก PNG ได้ เพราะมีรูปภาพจาก URL ภายนอกที่ไม่อนุญาต CORS กรุณาอัปโหลดรูปจากเครื่องแทน',
    );
  }
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${toSlug(filenameBase, 'flowweb-design')}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
