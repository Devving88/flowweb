import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Circle,
  Copy,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Layers,
  Lock,
  Minus,
  Paintbrush,
  RectangleHorizontal,
  RotateCcw,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import {
  ANIMATION_OPTIONS,
  BLEND_MODES,
  DEFAULT_FILTERS,
  FILTER_PRESETS,
  MASK_OPTIONS,
} from '../../data/canvasCatalog';
import { FONT_OPTIONS } from '../../data/themePresets';
import { useProjectStore } from '../../store/useProjectStore';
import type {
  BlendMode,
  CanvasLayer,
  CanvasLayerType,
  LayerAnimation,
  LayerMask,
} from '../../types/schema';
import { readMediaFileToLayer } from './MediaLibraryModal';

type RightTab = 'props' | 'layers';

const LAYER_ICONS: Record<CanvasLayerType, typeof Square> = {
  text: Type,
  rect: Square,
  circle: Circle,
  line: Minus,
  button: RectangleHorizontal,
  image: ImageIcon,
  video: Film,
  sticker: Sparkles,
  path: Paintbrush,
};

const darkInput =
  'w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-xs text-slate-100 outline-none focus:border-indigo-500';

function Label({ children }: { children: string }) {
  return <label className="mb-1 block text-[10px] font-semibold text-slate-400">{children}</label>;
}

function RangeRow({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div className="mb-0.5 flex justify-between text-[10px] text-slate-400">
        <span>{label}</span>
        <span className="font-mono text-slate-200">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-indigo-500"
      />
    </div>
  );
}

export function StudioRightPanel() {
  const { project, selectedPage, selectedLayer, dispatch } = useProjectStore();
  const [tab, setTab] = useState<RightTab>('props');
  const [dragLayerIndex, setDragLayerIndex] = useState<number | null>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);

  if (!selectedPage || !selectedPage.canvas) return null;
  const artboard = selectedPage.canvas;

  const updateLayer = (patch: Partial<CanvasLayer>) => {
    if (!selectedLayer) return;
    dispatch({
      type: 'UPDATE_LAYER',
      pageId: selectedPage.id,
      layerId: selectedLayer.id,
      patch,
    });
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedLayer) return;
    try {
      const result = await readMediaFileToLayer(file);
      updateLayer({ type: result.layerType, imageSrc: result.src, name: result.name });
      if (result.warning) window.alert(result.warning);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์ได้');
    } finally {
      e.target.value = '';
    }
  };

  // Display top-most layer first (Photoshop convention!)
  const layersTopFirst = [...artboard.layers]
    .map((layer, realIndex) => ({ layer, realIndex }))
    .reverse();

  return (
    <aside className="flex h-full w-80 shrink-0 flex-col border-l border-slate-800 bg-slate-900 text-slate-200">
      {/* Tabs */}
      <div className="grid shrink-0 grid-cols-2 border-b border-slate-800 p-1.5">
        <button
          type="button"
          onClick={() => setTab('props')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
            tab === 'props' ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          คุณสมบัติ / ฟิลเตอร์
        </button>
        <button
          type="button"
          onClick={() => setTab('layers')}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
            tab === 'layers' ? 'bg-slate-800 text-white shadow-xs' : 'text-slate-400 hover:text-white'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Layers ({artboard.layers.length})
        </button>
      </div>

      {/* Tab Body */}
      <div className="studio-scroll flex-1 overflow-y-auto p-3.5">
        {tab === 'layers' && (
          <div className="space-y-1.5">
            {layersTopFirst.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 px-3 py-8 text-center text-xs text-slate-500">
                ยังไม่มี Layer เลือกเครื่องมือด้านซ้ายเพื่อเพิ่มได้เลย
              </div>
            ) : (
              layersTopFirst.map(({ layer, realIndex }) => {
                const Icon = LAYER_ICONS[layer.type];
                const active = selectedLayer?.id === layer.id;
                return (
                  <div
                    key={layer.id}
                    draggable
                    onDragStart={() => setDragLayerIndex(realIndex)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragLayerIndex !== null && dragLayerIndex !== realIndex) {
                        dispatch({
                          type: 'REORDER_LAYERS',
                          pageId: selectedPage.id,
                          fromIndex: dragLayerIndex,
                          toIndex: realIndex,
                        });
                      }
                      setDragLayerIndex(null);
                    }}
                    onClick={() => dispatch({ type: 'SELECT_LAYER', layerId: layer.id })}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-xs transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-600/20 text-white'
                        : 'border-slate-800 bg-slate-800/50 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{layer.name}</div>
                      <div className="text-[9px] text-slate-500 uppercase">
                        {layer.type} • {layer.blendMode}
                      </div>
                    </div>

                    <button
                      type="button"
                      title={layer.visible ? 'ซ่อน' : 'แสดง'}
                      onClick={(e) => {
                        e.stopPropagation();
                        dispatch({
                          type: 'UPDATE_LAYER',
                          pageId: selectedPage.id,
                          layerId: layer.id,
                          patch: { visible: !layer.visible },
                        });
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-slate-700 hover:text-white"
                    >
                      {layer.visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3 text-slate-600" />}
                    </button>
                    <button
                      type="button"
                      title={layer.locked ? 'ปลดล็อก' : 'ล็อก Layer'}
                      onClick={(e) => {
                        e.stopPropagation();
                        dispatch({
                          type: 'UPDATE_LAYER',
                          pageId: selectedPage.id,
                          layerId: layer.id,
                          patch: { locked: !layer.locked },
                        });
                      }}
                      className="rounded p-1 text-slate-400 hover:bg-slate-700 hover:text-white"
                    >
                      {layer.locked ? <Lock className="h-3 w-3 text-amber-400" /> : <Unlock className="h-3 w-3" />}
                    </button>
                  </div>
                );
              })
            )}

            {selectedLayer && (
              <div className="mt-3 flex items-center justify-between gap-1 border-t border-slate-800 pt-3">
                <button
                  type="button"
                  title="ย้ายขึ้นด้านหน้า"
                  onClick={() => {
                    const idx = artboard.layers.findIndex((l) => l.id === selectedLayer.id);
                    if (idx < artboard.layers.length - 1) {
                      dispatch({
                        type: 'REORDER_LAYERS',
                        pageId: selectedPage.id,
                        fromIndex: idx,
                        toIndex: idx + 1,
                      });
                    }
                  }}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-800 py-1.5 text-[10px] font-semibold hover:bg-slate-700"
                >
                  <ArrowUp className="h-3 w-3" /> ขึ้นหน้า
                </button>
                <button
                  type="button"
                  title="ย้ายลงด้านหลัง"
                  onClick={() => {
                    const idx = artboard.layers.findIndex((l) => l.id === selectedLayer.id);
                    if (idx > 0) {
                      dispatch({
                        type: 'REORDER_LAYERS',
                        pageId: selectedPage.id,
                        fromIndex: idx,
                        toIndex: idx - 1,
                      });
                    }
                  }}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-800 py-1.5 text-[10px] font-semibold hover:bg-slate-700"
                >
                  <ArrowDown className="h-3 w-3" /> ลงหลัง
                </button>
                <button
                  type="button"
                  title="ทำสำเนา"
                  onClick={() =>
                    dispatch({
                      type: 'DUPLICATE_LAYER',
                      pageId: selectedPage.id,
                      layerId: selectedLayer.id,
                    })
                  }
                  className="rounded-lg bg-slate-800 p-1.5 hover:bg-slate-700"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="ลบ Layer"
                  onClick={() =>
                    dispatch({
                      type: 'DELETE_LAYER',
                      pageId: selectedPage.id,
                      layerId: selectedLayer.id,
                    })
                  }
                  className="rounded-lg bg-slate-800 p-1.5 text-rose-400 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'props' && !selectedLayer && (
          <div className="space-y-4">
            <h3 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              ตั้งค่ากระดาน Artboard
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>ความกว้าง (px)</Label>
                <input
                  type="number"
                  min={320}
                  max={1920}
                  value={artboard.width}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_CANVAS',
                      pageId: selectedPage.id,
                      patch: { width: Math.max(320, Number(e.target.value) || 1080) },
                    })
                  }
                  className={darkInput}
                />
              </div>
              <div>
                <Label>ความสูง (px)</Label>
                <input
                  type="number"
                  min={200}
                  max={2400}
                  value={artboard.height}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_CANVAS',
                      pageId: selectedPage.id,
                      patch: { height: Math.max(200, Number(e.target.value) || 600) },
                    })
                  }
                  className={darkInput}
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-800 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-300">สีพื้นหลัง</span>
                <label className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  <input
                    type="checkbox"
                    checked={artboard.useGradient}
                    onChange={(e) =>
                      dispatch({
                        type: 'UPDATE_CANVAS',
                        pageId: selectedPage.id,
                        patch: { useGradient: e.target.checked },
                      })
                    }
                    className="accent-indigo-500"
                  />
                  Gradient
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={artboard.background.startsWith('#') ? artboard.background : '#ffffff'}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_CANVAS',
                      pageId: selectedPage.id,
                      patch: { background: e.target.value },
                    })
                  }
                  className="h-8 w-8 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
                />
                <input
                  value={artboard.background}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_CANVAS',
                      pageId: selectedPage.id,
                      patch: { background: e.target.value },
                    })
                  }
                  className={`${darkInput} font-mono`}
                />
              </div>
              {artboard.useGradient && (
                <>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={artboard.gradientEnd.startsWith('#') ? artboard.gradientEnd : '#eef2ff'}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_CANVAS',
                          pageId: selectedPage.id,
                          patch: { gradientEnd: e.target.value },
                        })
                      }
                      className="h-8 w-8 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
                    />
                    <input
                      value={artboard.gradientEnd}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_CANVAS',
                          pageId: selectedPage.id,
                          patch: { gradientEnd: e.target.value },
                        })
                      }
                      className={`${darkInput} font-mono`}
                    />
                  </div>
                  <RangeRow
                    label="องศา Gradient"
                    value={artboard.gradientAngle}
                    min={0}
                    max={360}
                    unit="°"
                    onChange={(v) =>
                      dispatch({
                        type: 'UPDATE_CANVAS',
                        pageId: selectedPage.id,
                        patch: { gradientAngle: v },
                      })
                    }
                  />
                </>
              )}
            </div>

            <div className="border-t border-slate-800 pt-3">
              <RangeRow
                label="ขนาดตาราง Grid"
                value={artboard.gridSize}
                min={8}
                max={64}
                step={4}
                unit="px"
                onChange={(v) =>
                  dispatch({
                    type: 'UPDATE_CANVAS',
                    pageId: selectedPage.id,
                    patch: { gridSize: v },
                  })
                }
              />
            </div>

            <p className="rounded-xl bg-slate-800/60 p-3 text-[11px] leading-relaxed text-slate-400">
              คลิกเลือก Layer บนกระดาน เพื่อปรับตำแหน่ง หมุน Blend Mode เงา และฟิลเตอร์แบบ Photoshop
            </p>
          </div>
        )}

        {tab === 'props' && selectedLayer && (
          <div className="space-y-4">
            {/* Layer Name + Quick actions */}
            <div className="flex items-center gap-1.5">
              <input
                value={selectedLayer.name}
                onChange={(e) => updateLayer({ name: e.target.value })}
                className={`${darkInput} font-semibold`}
              />
              <button
                type="button"
                title="ทำสำเนา"
                onClick={() =>
                  dispatch({
                    type: 'DUPLICATE_LAYER',
                    pageId: selectedPage.id,
                    layerId: selectedLayer.id,
                  })
                }
                className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="ลบ"
                onClick={() =>
                  dispatch({
                    type: 'DELETE_LAYER',
                    pageId: selectedPage.id,
                    layerId: selectedLayer.id,
                  })
                }
                className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-rose-400 hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Transform */}
            <section className="space-y-2 border-t border-slate-800 pt-3">
              <h3 className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Transform & Blend
              </h3>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    ['x', 'X'],
                    ['y', 'Y'],
                    ['width', 'W'],
                    ['height', 'H'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <Label>{label}</Label>
                    <input
                      type="number"
                      value={selectedLayer[key]}
                      onChange={(e) => updateLayer({ [key]: Number(e.target.value) || 0 })}
                      className={`${darkInput} font-mono text-[11px]`}
                    />
                  </div>
                ))}
              </div>
              <RangeRow
                label="หมุน (Rotation)"
                value={selectedLayer.rotation}
                min={-180}
                max={180}
                unit="°"
                onChange={(v) => updateLayer({ rotation: v })}
              />
              <RangeRow
                label="ความทึบแสง (Opacity)"
                value={Math.round(selectedLayer.opacity * 100)}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => updateLayer({ opacity: v / 100 })}
              />
              <div>
                <Label>Blend Mode (โหมดผสมสี)</Label>
                <select
                  value={selectedLayer.blendMode}
                  onChange={(e) => updateLayer({ blendMode: e.target.value as BlendMode })}
                  className={darkInput}
                >
                  {BLEND_MODES.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* Typography */}
            {(selectedLayer.type === 'text' || selectedLayer.type === 'button') && (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <h3 className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  ตัวอักษร (Typography)
                </h3>
                <textarea
                  rows={2}
                  value={selectedLayer.text}
                  onChange={(e) => updateLayer({ text: e.target.value })}
                  className={darkInput}
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <Label>สีตัวอักษร</Label>
                    <div className="flex gap-1">
                      <input
                        type="color"
                        value={selectedLayer.color.startsWith('#') ? selectedLayer.color : '#0f172a'}
                        onChange={(e) => updateLayer({ color: e.target.value })}
                        className="h-7 w-7 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
                      />
                      <input
                        value={selectedLayer.color}
                        onChange={(e) => updateLayer({ color: e.target.value })}
                        className={`${darkInput} font-mono text-[11px]`}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>จัดแนว</Label>
                    <select
                      value={selectedLayer.textAlign}
                      onChange={(e) =>
                        updateLayer({ textAlign: e.target.value as 'left' | 'center' | 'right' })
                      }
                      className={darkInput}
                    >
                      <option value="left">ชิดซ้าย</option>
                      <option value="center">กึ่งกลาง</option>
                      <option value="right">ชิดขวา</option>
                    </select>
                  </div>
                </div>
                <div>
                  <Label>ฟอนต์</Label>
                  <select
                    value={selectedLayer.fontFamily}
                    onChange={(e) => updateLayer({ fontFamily: e.target.value })}
                    className={darkInput}
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <RangeRow
                  label="ขนาดฟอนต์"
                  value={selectedLayer.fontSize}
                  min={10}
                  max={120}
                  unit="px"
                  onChange={(v) => updateLayer({ fontSize: v })}
                />
                <RangeRow
                  label="ความหนา (Weight)"
                  value={selectedLayer.fontWeight}
                  min={400}
                  max={800}
                  step={100}
                  onChange={(v) => updateLayer({ fontWeight: v })}
                />
                <RangeRow
                  label="ระยะบรรทัด"
                  value={selectedLayer.lineHeight}
                  min={0.9}
                  max={2.4}
                  step={0.05}
                  onChange={(v) => updateLayer({ lineHeight: v })}
                />
                <RangeRow
                  label="ระยะห่างตัวอักษร"
                  value={selectedLayer.letterSpacing}
                  min={-2}
                  max={10}
                  step={0.5}
                  unit="px"
                  onChange={(v) => updateLayer({ letterSpacing: v })}
                />
              </section>
            )}

            {/* Sticker Editor */}
            {selectedLayer.type === 'sticker' && (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <h3 className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  สติกเกอร์ / Emoji
                </h3>
                <input
                  value={selectedLayer.text}
                  onChange={(e) => updateLayer({ text: e.target.value })}
                  className={`${darkInput} text-center text-2xl`}
                />
                <RangeRow
                  label="ขนาดสติกเกอร์"
                  value={selectedLayer.fontSize}
                  min={20}
                  max={220}
                  unit="px"
                  onChange={(v) => updateLayer({ fontSize: v })}
                />
              </section>
            )}

            {/* Image / GIF / Video Source */}
            {(selectedLayer.type === 'image' || selectedLayer.type === 'video') && (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <h3 className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  {selectedLayer.type === 'video' ? 'วิดีโอวนลูป (MP4/WebM)' : 'รูปภาพ / GIF เคลื่อนไหว'}
                </h3>
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="w-full rounded-lg border border-indigo-500/50 bg-indigo-600/20 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-600/35"
                >
                  เปลี่ยนไฟล์ (GIF / PNG / JPG / MP4)
                </button>
                <input
                  ref={imgInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/apng,video/mp4,video/webm"
                  onChange={(e) => void handleImageFile(e)}
                  className="hidden"
                />
                <div>
                  <Label>หรือใส่ URL โดยตรง (เช่น Giphy .gif)</Label>
                  <input
                    placeholder="https://..."
                    value={selectedLayer.imageSrc.startsWith('data:') ? '' : selectedLayer.imageSrc}
                    onChange={(e) => updateLayer({ imageSrc: e.target.value })}
                    className={darkInput}
                  />
                </div>
                <div>
                  <Label>การวางสื่อ (Object Fit)</Label>
                  <select
                    value={selectedLayer.imageFit}
                    onChange={(e) =>
                      updateLayer({ imageFit: e.target.value as 'cover' | 'contain' | 'fill' })
                    }
                    className={darkInput}
                  >
                    <option value="cover">Cover (เต็มกรอบ)</option>
                    <option value="contain">Contain (เห็นครบทั้งภาพ)</option>
                    <option value="fill">Fill (ยืดเต็มกรอบ)</option>
                  </select>
                </div>
              </section>
            )}

            {/* Mask & Motion Animation */}
            <section className="space-y-2 border-t border-slate-800 pt-3">
              <h3 className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                รูปทรงตัดขอบ (Mask) & Animation
              </h3>
              <div>
                <Label>Mask รูปทรง (CSS clip-path)</Label>
                <select
                  value={selectedLayer.mask ?? 'none'}
                  onChange={(e) => updateLayer({ mask: e.target.value as LayerMask })}
                  className={darkInput}
                >
                  {MASK_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>การเคลื่อนไหว (Animation)</Label>
                <select
                  value={selectedLayer.animation ?? 'none'}
                  onChange={(e) => updateLayer({ animation: e.target.value as LayerAnimation })}
                  className={darkInput}
                >
                  {ANIMATION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {/* Fill & Stroke */}
            {selectedLayer.type !== 'path' && (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                    สีพื้น (Fill) & เส้นขอบ
                  </h3>
                  <label className="flex items-center gap-1 text-[10px] text-slate-400">
                    <input
                      type="checkbox"
                      checked={selectedLayer.useGradient}
                      onChange={(e) => updateLayer({ useGradient: e.target.checked })}
                      className="accent-indigo-500"
                    />
                    Gradient
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={selectedLayer.fill.startsWith('#') ? selectedLayer.fill : '#4f46e5'}
                    onChange={(e) => updateLayer({ fill: e.target.value })}
                    className="h-7 w-7 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
                  />
                  <input
                    value={selectedLayer.fill}
                    onChange={(e) => updateLayer({ fill: e.target.value })}
                    className={`${darkInput} font-mono text-[11px]`}
                  />
                </div>
                {selectedLayer.useGradient && (
                  <>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selectedLayer.gradientEnd.startsWith('#') ? selectedLayer.gradientEnd : '#06b6d4'}
                        onChange={(e) => updateLayer({ gradientEnd: e.target.value })}
                        className="h-7 w-7 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
                      />
                      <input
                        value={selectedLayer.gradientEnd}
                        onChange={(e) => updateLayer({ gradientEnd: e.target.value })}
                        className={`${darkInput} font-mono text-[11px]`}
                      />
                    </div>
                    <RangeRow
                      label="องศา Gradient"
                      value={selectedLayer.gradientAngle}
                      min={0}
                      max={360}
                      unit="°"
                      onChange={(v) => updateLayer({ gradientAngle: v })}
                    />
                  </>
                )}
                {selectedLayer.type !== 'circle' && (
                  <RangeRow
                    label="ความโค้งมุม (Radius)"
                    value={selectedLayer.borderRadius}
                    min={0}
                    max={200}
                    unit="px"
                    onChange={(v) => updateLayer({ borderRadius: v })}
                  />
                )}
                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <Label>สีเส้นขอบ</Label>
                    <input
                      type="color"
                      value={selectedLayer.strokeColor.startsWith('#') ? selectedLayer.strokeColor : '#0f172a'}
                      onChange={(e) => updateLayer({ strokeColor: e.target.value })}
                      className="h-7 w-full cursor-pointer rounded border border-slate-700 bg-transparent p-0"
                    />
                  </div>
                  <div>
                    <Label>รูปแบบเส้น</Label>
                    <select
                      value={selectedLayer.strokeStyle}
                      onChange={(e) =>
                        updateLayer({
                          strokeStyle: e.target.value as 'solid' | 'dashed' | 'dotted',
                        })
                      }
                      className={darkInput}
                    >
                      <option value="solid">Solid</option>
                      <option value="dashed">Dashed</option>
                      <option value="dotted">Dotted</option>
                    </select>
                  </div>
                </div>
                <RangeRow
                  label="ความหนาเส้นขอบ"
                  value={selectedLayer.strokeWidth}
                  min={0}
                  max={24}
                  unit="px"
                  onChange={(v) => updateLayer({ strokeWidth: v })}
                />
              </section>
            )}

            {/* Path stroke */}
            {selectedLayer.type === 'path' && (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <h3 className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  เส้นพู่กัน
                </h3>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={selectedLayer.strokeColor}
                    onChange={(e) => updateLayer({ strokeColor: e.target.value })}
                    className="h-7 w-7 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
                  />
                  <input
                    value={selectedLayer.strokeColor}
                    onChange={(e) => updateLayer({ strokeColor: e.target.value })}
                    className={`${darkInput} font-mono text-[11px]`}
                  />
                </div>
                <RangeRow
                  label="ความหนาเส้น"
                  value={selectedLayer.strokeWidth}
                  min={1}
                  max={32}
                  unit="px"
                  onChange={(v) => updateLayer({ strokeWidth: v })}
                />
              </section>
            )}

            {/* Drop Shadow */}
            {selectedLayer.type !== 'path' && (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <label className="flex items-center justify-between text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  <span>เงา (Drop Shadow)</span>
                  <input
                    type="checkbox"
                    checked={selectedLayer.shadow.enabled}
                    onChange={(e) =>
                      updateLayer({ shadow: { ...selectedLayer.shadow, enabled: e.target.checked } })
                    }
                    className="accent-indigo-500"
                  />
                </label>
                {selectedLayer.shadow.enabled && (
                  <div className="space-y-1.5">
                    <RangeRow
                      label="X"
                      value={selectedLayer.shadow.x}
                      min={-50}
                      max={50}
                      unit="px"
                      onChange={(v) => updateLayer({ shadow: { ...selectedLayer.shadow, x: v } })}
                    />
                    <RangeRow
                      label="Y"
                      value={selectedLayer.shadow.y}
                      min={-50}
                      max={50}
                      unit="px"
                      onChange={(v) => updateLayer({ shadow: { ...selectedLayer.shadow, y: v } })}
                    />
                    <RangeRow
                      label="Blur"
                      value={selectedLayer.shadow.blur}
                      min={0}
                      max={80}
                      unit="px"
                      onChange={(v) => updateLayer({ shadow: { ...selectedLayer.shadow, blur: v } })}
                    />
                    <div>
                      <Label>สีเงา</Label>
                      <input
                        value={selectedLayer.shadow.color}
                        onChange={(e) =>
                          updateLayer({ shadow: { ...selectedLayer.shadow, color: e.target.value } })
                        }
                        className={`${darkInput} font-mono text-[11px]`}
                      />
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Photoshop Filters */}
            <section className="space-y-2 border-t border-slate-800 pt-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  ฟิลเตอร์ภาพ (Filters)
                </h3>
                <button
                  type="button"
                  onClick={() => updateLayer({ filters: { ...DEFAULT_FILTERS } })}
                  className="flex items-center gap-1 text-[10px] text-indigo-400 hover:text-indigo-300"
                >
                  <RotateCcw className="h-3 w-3" /> รีเซ็ต
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {FILTER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateLayer({ filters: { ...preset.filters } })}
                    className="rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:border-indigo-500 hover:text-white"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="space-y-1.5 pt-1">
                <RangeRow
                  label="Blur (เบลอ)"
                  value={selectedLayer.filters.blur}
                  min={0}
                  max={24}
                  step={0.5}
                  unit="px"
                  onChange={(v) => updateLayer({ filters: { ...selectedLayer.filters, blur: v } })}
                />
                <RangeRow
                  label="Brightness (ความสว่าง)"
                  value={selectedLayer.filters.brightness}
                  min={20}
                  max={200}
                  unit="%"
                  onChange={(v) =>
                    updateLayer({ filters: { ...selectedLayer.filters, brightness: v } })
                  }
                />
                <RangeRow
                  label="Contrast (คอนทราสต์)"
                  value={selectedLayer.filters.contrast}
                  min={20}
                  max={200}
                  unit="%"
                  onChange={(v) =>
                    updateLayer({ filters: { ...selectedLayer.filters, contrast: v } })
                  }
                />
                <RangeRow
                  label="Saturation (ความสดสี)"
                  value={selectedLayer.filters.saturate}
                  min={0}
                  max={200}
                  unit="%"
                  onChange={(v) =>
                    updateLayer({ filters: { ...selectedLayer.filters, saturate: v } })
                  }
                />
                <RangeRow
                  label="Hue Rotate (หมุนเฉดสี)"
                  value={selectedLayer.filters.hueRotate}
                  min={0}
                  max={360}
                  unit="°"
                  onChange={(v) =>
                    updateLayer({ filters: { ...selectedLayer.filters, hueRotate: v } })
                  }
                />
                <RangeRow
                  label="Grayscale (ขาวดำ)"
                  value={selectedLayer.filters.grayscale}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) =>
                    updateLayer({ filters: { ...selectedLayer.filters, grayscale: v } })
                  }
                />
                <RangeRow
                  label="Sepia (โทนอุ่น)"
                  value={selectedLayer.filters.sepia}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => updateLayer({ filters: { ...selectedLayer.filters, sepia: v } })}
                />
              </div>
            </section>

            {/* Flowchart Page Link */}
            {selectedLayer.type !== 'path' && (
              <section className="space-y-2 border-t border-slate-800 pt-3">
                <h3 className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  ลิงก์ข้ามหน้า (ซิงค์กับ Flow)
                </h3>
                <select
                  value={selectedLayer.targetPageId ?? ''}
                  onChange={(e) =>
                    updateLayer({
                      targetPageId: e.target.value || undefined,
                      externalUrl: e.target.value ? undefined : selectedLayer.externalUrl,
                    })
                  }
                  className={darkInput}
                >
                  <option value="">-- ไม่มีลิงก์ --</option>
                  {project.pages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.isHome ? 'index.html' : `${p.slug}.html`})
                    </option>
                  ))}
                </select>
                {!selectedLayer.targetPageId && (
                  <input
                    placeholder="หรือ URL ภายนอก (https://...)"
                    value={selectedLayer.externalUrl ?? ''}
                    onChange={(e) => updateLayer({ externalUrl: e.target.value })}
                    className={darkInput}
                  />
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
