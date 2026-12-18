import { useEffect, useRef, useState } from 'react';
import { Check, Lock, Maximize2, RotateCcw, Unlock, X } from 'lucide-react';
import type { CanvasLayer } from '../../types/schema';

interface QuickTransformBarProps {
  layer: CanvasLayer;
  onPreviewPatch: (patch: Partial<CanvasLayer>) => void;
  onCommit: () => void;
  onCancel: (original: CanvasLayer) => void;
}

const SCALE_PRESETS = [50, 75, 100, 125, 150, 200];

export function QuickTransformBar({
  layer,
  onPreviewPatch,
  onCommit,
  onCancel,
}: QuickTransformBarProps) {
  const originalRef = useRef<CanvasLayer>(JSON.parse(JSON.stringify(layer)) as CanvasLayer);
  const orig = originalRef.current;

  const [width, setWidth] = useState(orig.width);
  const [height, setHeight] = useState(orig.height);
  const [scale, setScale] = useState(100);
  const [rotation, setRotation] = useState(orig.rotation);
  const [opacity, setOpacity] = useState(Math.round(orig.opacity * 100));
  const [lockRatio, setLockRatio] = useState(
    orig.type === 'circle' || orig.type === 'image' || orig.type === 'video' || orig.type === 'sticker',
  );

  const widthInputRef = useRef<HTMLInputElement>(null);
  const aspectRatio = orig.height > 0 ? orig.width / orig.height : 1;

  useEffect(() => {
    widthInputRef.current?.focus();
    widthInputRef.current?.select();
  }, []);

  // Build proportional patch centered on the original layer center
  const applyDimensions = (nextW: number, nextH: number, nextRot = rotation, nextOp = opacity) => {
    const safeW = Math.max(12, Math.round(nextW));
    const safeH = Math.max(12, Math.round(nextH));
    const centerX = orig.x + orig.width / 2;
    const centerY = orig.y + orig.height / 2;

    const patch: Partial<CanvasLayer> = {
      width: safeW,
      height: safeH,
      x: Math.round(centerX - safeW / 2),
      y: Math.round(centerY - safeH / 2),
      rotation: nextRot,
      opacity: Math.min(1, Math.max(0, nextOp / 100)),
    };

    const ratioW = orig.width > 0 ? safeW / orig.width : 1;
    const ratioH = orig.height > 0 ? safeH / orig.height : 1;
    const avgRatio = (ratioW + ratioH) / 2;

    // Scale typography proportionally for text, button, and sticker layers
    if (orig.type === 'text' || orig.type === 'button' || orig.type === 'sticker') {
      patch.fontSize = Math.max(10, Math.min(240, Math.round(orig.fontSize * avgRatio)));
    }

    // Scale freehand SVG stroke coordinates proportionally
    if (orig.type === 'path' && orig.pathPoints.length > 0) {
      patch.pathPoints = orig.pathPoints.map((pt) => ({
        x: Math.round(pt.x * ratioW * 10) / 10,
        y: Math.round(pt.y * ratioH * 10) / 10,
      }));
      patch.strokeWidth = Math.max(1, Math.min(48, Math.round(orig.strokeWidth * avgRatio)));
    }

    onPreviewPatch(patch);
  };

  const handleWidthChange = (raw: number) => {
    const safeW = Number.isFinite(raw) ? Math.max(12, raw) : 12;
    const nextH = lockRatio ? Math.max(12, Math.round(safeW / aspectRatio)) : height;
    setWidth(safeW);
    setHeight(nextH);
    setScale(Math.round((safeW / Math.max(1, orig.width)) * 100));
    applyDimensions(safeW, nextH);
  };

  const handleHeightChange = (raw: number) => {
    const safeH = Number.isFinite(raw) ? Math.max(12, raw) : 12;
    const nextW = lockRatio ? Math.max(12, Math.round(safeH * aspectRatio)) : width;
    setHeight(safeH);
    setWidth(nextW);
    setScale(Math.round((safeH / Math.max(1, orig.height)) * 100));
    applyDimensions(nextW, safeH);
  };

  const handleScaleChange = (pct: number) => {
    const safePct = Math.max(10, Math.min(400, pct));
    const nextW = Math.max(12, Math.round((orig.width * safePct) / 100));
    const nextH = Math.max(12, Math.round((orig.height * safePct) / 100));
    setScale(safePct);
    setWidth(nextW);
    setHeight(nextH);
    applyDimensions(nextW, nextH);
  };

  const handleReset = () => {
    setWidth(orig.width);
    setHeight(orig.height);
    setScale(100);
    setRotation(orig.rotation);
    setOpacity(Math.round(orig.opacity * 100));
    onPreviewPatch({
      x: orig.x,
      y: orig.y,
      width: orig.width,
      height: orig.height,
      rotation: orig.rotation,
      opacity: orig.opacity,
      fontSize: orig.fontSize,
      strokeWidth: orig.strokeWidth,
      pathPoints: orig.pathPoints,
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCancel(originalRef.current);
      } else if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        onCommit();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onCancel, onCommit]);

  return (
    <div
      className="fixed bottom-12 left-1/2 z-50 w-[min(94vw,680px)] -translate-x-1/2 rounded-2xl border-2 border-indigo-500 bg-[#1e2128]/98 p-4 text-slate-100 shadow-2xl shadow-black/60 backdrop-blur-md"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="mb-3 flex items-center justify-between gap-3 border-b border-slate-700 pb-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Maximize2 className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-white">
              ปรับขนาดด่วน: {orig.name}
            </h3>
            <p className="text-xs text-slate-300">
              กด <kbd className="rounded bg-slate-700 px-1.5 py-0.5 font-mono text-[11px] text-white">Enter</kbd> เพื่อยืนยัน • กด <kbd className="rounded bg-slate-700 px-1.5 py-0.5 font-mono text-[11px] text-white">Esc</kbd> เพื่อยกเลิก
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="flex shrink-0 items-center gap-1 rounded-lg bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-600"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          คืนค่าเดิม
        </button>
      </div>

      {/* Size Controls */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-bold text-slate-200">กว้าง (px)</label>
            <input
              ref={widthInputRef}
              type="number"
              min={12}
              max={2400}
              value={width}
              onChange={(e) => handleWidthChange(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-600 bg-[#15181e] px-3 py-2 font-mono text-sm font-bold text-white outline-none focus:border-indigo-400"
            />
          </div>
          <button
            type="button"
            title={lockRatio ? 'ล็อกสัดส่วนอยู่ (คลิกเพื่อปลดล็อก)' : 'ปลดล็อกสัดส่วนอยู่ (คลิกเพื่อล็อก)'}
            onClick={() => setLockRatio((v) => !v)}
            className={`mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition ${
              lockRatio
                ? 'border-indigo-500 bg-indigo-600/30 text-indigo-200'
                : 'border-slate-600 bg-slate-800 text-slate-400'
            }`}
          >
            {lockRatio ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
          </button>
          <div className="flex-1">
            <label className="mb-1 block text-xs font-bold text-slate-200">สูง (px)</label>
            <input
              type="number"
              min={12}
              max={2400}
              value={height}
              onChange={(e) => handleHeightChange(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-600 bg-[#15181e] px-3 py-2 font-mono text-sm font-bold text-white outline-none focus:border-indigo-400"
            />
          </div>
        </div>

        {/* Scale % Slider */}
        <div>
          <div className="mb-1 flex items-center justify-between text-xs font-bold text-slate-200">
            <span>ย่อ / ขยายสัดส่วน (Scale)</span>
            <span className="rounded bg-indigo-600/40 px-2 py-0.5 font-mono text-indigo-100">
              {scale}%
            </span>
          </div>
          <input
            type="range"
            min={20}
            max={250}
            value={Math.min(250, Math.max(20, scale))}
            onChange={(e) => handleScaleChange(Number(e.target.value))}
            className="mt-1.5 h-2.5 w-full cursor-pointer accent-indigo-400"
          />
          <div className="mt-2 flex flex-wrap gap-1">
            {SCALE_PRESETS.map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => handleScaleChange(pct)}
                className={`rounded-lg px-2 py-1 font-mono text-xs font-bold transition ${
                  scale === pct
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {pct}%
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Rotation & Opacity */}
      <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-700/80 pt-3">
        <div>
          <div className="mb-1 flex justify-between text-xs font-bold text-slate-200">
            <span>หมุน (Rotation)</span>
            <span className="font-mono text-indigo-200">{rotation}°</span>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            value={rotation}
            onChange={(e) => {
              const deg = Number(e.target.value);
              setRotation(deg);
              applyDimensions(width, height, deg, opacity);
            }}
            className="h-2 w-full cursor-pointer accent-indigo-400"
          />
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs font-bold text-slate-200">
            <span>ความทึบ (Opacity)</span>
            <span className="font-mono text-indigo-200">{opacity}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={opacity}
            onChange={(e) => {
              const op = Number(e.target.value);
              setOpacity(op);
              applyDimensions(width, height, rotation, op);
            }}
            className="h-2 w-full cursor-pointer accent-indigo-400"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="mt-3.5 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => onCancel(originalRef.current)}
          className="flex items-center gap-1.5 rounded-xl bg-slate-700 px-4 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-600"
        >
          <X className="h-4 w-4" />
          ยกเลิก (Esc)
        </button>
        <button
          type="button"
          onClick={onCommit}
          className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white shadow hover:bg-indigo-500"
        >
          <Check className="h-4 w-4" />
          ตกลง (Enter)
        </button>
      </div>
    </div>
  );
}
