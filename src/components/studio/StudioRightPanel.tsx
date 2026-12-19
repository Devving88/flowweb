import { useRef, useState, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  Code2,
  Copy,
  Eye,
  EyeOff,
  Film,
  FlipHorizontal2,
  FlipVertical2,
  History,
  Image as ImageIcon,
  Layers,
  Lock,
  Minus,
  Paintbrush,
  Pipette,
  RectangleHorizontal,
  RotateCcw,
  RotateCw,
  Sliders,
  Sparkles,
  Square,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import {
  buildBackgroundCss,
  buildClipPathCss,
  buildFilterCss,
  buildShadowCss,
  buildTransformCss,
} from '../../lib/canvasCss';
import {
  ANIMATION_OPTIONS,
  BLEND_MODES,
  DEFAULT_FILTERS,
  ENTRANCE_OPTIONS,
  FILTER_PRESETS,
  HOVER_OPTIONS,
  MASK_OPTIONS,
  TEXT_SHADOW_OPTIONS,
  TRANSFORM_3D_PRESETS,
} from '../../data/canvasCatalog';
import { FONT_OPTIONS } from '../../data/themePresets';
import { useProjectStore } from '../../store/useProjectStore';
import type {
  BlendMode,
  CanvasLayer,
  CanvasLayerType,
  LayerAnimation,
  LayerEntrance,
  LayerHoverEffect,
  LayerMask,
  TextShadowPreset,
} from '../../types/schema';
import { readMediaFileToLayer } from './MediaLibraryModal';

type RightTab = 'props' | 'layers' | 'history';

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
  'w-full rounded-lg border border-slate-600 bg-[#15181e] px-3 py-2 text-[13.5px] text-slate-100 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/30';

function Label({ children }: { children: string }) {
  return (
    <label className="mb-1.5 block text-[12.5px] font-semibold text-slate-200">
      {children}
    </label>
  );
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
      <div className="mb-1 flex items-center justify-between text-[13px]">
        <span className="font-medium text-slate-200">{label}</span>
        <span className="rounded bg-slate-700/80 px-2 py-0.5 font-mono text-xs font-semibold text-indigo-200">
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
        className="h-2 w-full cursor-pointer accent-indigo-400"
      />
    </div>
  );
}

function PanelGroup({
  title,
  defaultOpen = true,
  badge,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  badge?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="overflow-hidden rounded-xl border border-slate-700/90 bg-[#252932]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between bg-[#2b303b] px-3.5 py-2.5 text-left transition hover:bg-[#323846]"
      >
        <span className="flex items-center gap-2 text-[13.5px] font-bold text-white">
          {open ? (
            <ChevronDown className="h-4 w-4 text-indigo-300" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-400" />
          )}
          {title}
        </span>
        {badge && (
          <span className="rounded-md bg-indigo-500/20 px-2 py-0.5 text-[11px] font-semibold text-indigo-200">
            {badge}
          </span>
        )}
      </button>
      {open && <div className="space-y-3.5 p-3.5">{children}</div>}
    </div>
  );
}

export function StudioRightPanel() {
  const { project, selectedPage, selectedLayer, selectedLayerIds, historyLabels, dispatch } = useProjectStore();
  const [tab, setTab] = useState<RightTab>('props');
  const [dragLayerIndex, setDragLayerIndex] = useState<number | null>(null);
  const [copiedCss, setCopiedCss] = useState(false);
  const imgInputRef = useRef<HTMLInputElement>(null);

  const pickColorWithEyedropper = async (onPicked: (hex: string) => void) => {
    const EyeDropperCtor = (window as unknown as {
      EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
    }).EyeDropper;
    if (!EyeDropperCtor) {
      window.alert('เบราว์เซอร์นี้ไม่รองรับเครื่องมือดูดสีจากหน้าจอ (รองรับ Chrome / Edge)');
      return;
    }
    try {
      const result = await new EyeDropperCtor().open();
      if (result?.sRGBHex) onPicked(result.sRGBHex);
    } catch {
      // User cancelled eyedropper
    }
  };

  const buildSelectedCss = (layer: CanvasLayer) => {
    const lines = [
      `width: ${layer.width}px;`,
      `height: ${layer.height}px;`,
      `left: ${layer.x}px;`,
      `top: ${layer.y}px;`,
      `opacity: ${layer.opacity.toFixed(2)};`,
      `mix-blend-mode: ${layer.blendMode};`,
    ];
    const transform = buildTransformCss(layer);
    if (transform !== 'none') lines.push(`transform: ${transform};`);
    if (layer.type !== 'path') {
      lines.push(
        `background: ${buildBackgroundCss(layer.fill, layer.useGradient, layer.gradientEnd, layer.gradientAngle)};`,
      );
      if (layer.borderRadius > 0) lines.push(`border-radius: ${layer.borderRadius}px;`);
      if (layer.strokeWidth > 0) {
        lines.push(`border: ${layer.strokeWidth}px ${layer.strokeStyle} ${layer.strokeColor};`);
      }
      const shadow = buildShadowCss(layer.shadow);
      if (shadow !== 'none') lines.push(`box-shadow: ${shadow};`);
    }
    const filter = buildFilterCss(layer.filters);
    if (filter !== 'none') lines.push(`filter: ${filter};`);
    if (layer.backdropBlur && layer.backdropBlur > 0) {
      lines.push(`backdrop-filter: blur(${layer.backdropBlur}px);`);
    }
    const clipPath = buildClipPathCss(layer.mask);
    if (clipPath !== 'none') lines.push(`clip-path: ${clipPath};`);
    if (layer.entrance && layer.entrance !== 'none') {
      lines.push(`animation: fw-enter-${layer.entrance} ${layer.animDuration ?? 0.7}s ${layer.animDelay ?? 0}ms both;`);
    }
    return lines.join('\n');
  };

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
    <aside className="flex h-full w-96 shrink-0 flex-col border-l border-slate-700/80 bg-[#1e2128] text-slate-100">
      {/* Tabs */}
      <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-slate-700/80 bg-[#181b21] p-1.5">
        <button
          type="button"
          onClick={() => setTab('props')}
          className={`flex items-center justify-center gap-1 rounded-lg py-2 text-[12.5px] font-bold transition ${
            tab === 'props'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          ปรับแต่ง
        </button>
        <button
          type="button"
          onClick={() => setTab('layers')}
          className={`flex items-center justify-center gap-1 rounded-lg py-2 text-[12.5px] font-bold transition ${
            tab === 'layers'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Layers ({artboard.layers.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`flex items-center justify-center gap-1 rounded-lg py-2 text-[12.5px] font-bold transition ${
            tab === 'history'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <History className="h-3.5 w-3.5" />
          ประวัติ
        </button>
      </div>

      {/* Tab Body */}
      <div className="studio-scroll flex-1 overflow-y-auto p-3.5">
        {tab === 'history' && (
          <div className="space-y-1.5">
            <div className="mb-2 text-xs font-bold text-slate-400">
              คลิกขั้นใดก็ได้เพื่อย้อนหรือข้ามกลับทันที (เหมือน History ใน Photoshop)
            </div>
            {[...historyLabels].reverse().map((entry) => (
              <button
                key={entry.index}
                type="button"
                onClick={() => dispatch({ type: 'JUMP_HISTORY', targetIndex: entry.index })}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-[13px] font-semibold transition ${
                  entry.isCurrent
                    ? 'border-indigo-400 bg-indigo-600 text-white shadow'
                    : 'border-slate-700 bg-[#252932] text-slate-200 hover:border-indigo-400/70 hover:bg-slate-700'
                }`}
              >
                <span className="truncate">{entry.label}</span>
                <span className="ml-2 shrink-0 font-mono text-[11px] opacity-75">
                  #{entry.index + 1}
                </span>
              </button>
            ))}
          </div>
        )}

        {tab === 'layers' && (
          <div className="space-y-2">
            {(selectedLayerIds.length >= 2 || selectedLayer?.groupId) && (
              <div className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#252932] p-2">
                {selectedLayerIds.length >= 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'GROUP_LAYERS',
                        pageId: selectedPage.id,
                        layerIds: selectedLayerIds,
                      })
                    }
                    className="flex-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
                  >
                    จัดกลุ่ม ({selectedLayerIds.length})
                  </button>
                )}
                {(selectedLayer?.groupId ||
                  artboard.layers.some(
                    (l) => selectedLayerIds.includes(l.id) && Boolean(l.groupId),
                  )) && (
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'UNGROUP_LAYERS',
                        pageId: selectedPage.id,
                        layerIds:
                          selectedLayerIds.length > 0
                            ? selectedLayerIds
                            : selectedLayer
                              ? [selectedLayer.id]
                              : [],
                      })
                    }
                    className="flex-1 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
                  >
                    ยกเลิกกลุ่ม
                  </button>
                )}
              </div>
            )}
            {layersTopFirst.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-600 px-4 py-10 text-center text-sm text-slate-400">
                ยังไม่มี Layer
                <br />
                เลือกเครื่องมือด้านซ้ายเพื่อเพิ่มได้เลย
              </div>
            ) : (
              layersTopFirst.map(({ layer, realIndex }) => {
                const Icon = LAYER_ICONS[layer.type];
                const active =
                  selectedLayer?.id === layer.id || selectedLayerIds.includes(layer.id);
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
                    onClick={(e) => {
                      if (e.shiftKey) {
                        dispatch({ type: 'SELECT_LAYER', layerId: layer.id, additive: true });
                      } else if (layer.groupId) {
                        const groupIds = artboard.layers
                          .filter((l) => l.groupId === layer.groupId)
                          .map((l) => l.id);
                        dispatch({ type: 'SELECT_LAYERS', layerIds: groupIds });
                      } else {
                        dispatch({ type: 'SELECT_LAYER', layerId: layer.id });
                      }
                    }}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition ${
                      active
                        ? 'border-indigo-400 bg-indigo-600/25 text-white shadow'
                        : 'border-slate-700 bg-[#252932] text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        active ? 'bg-indigo-500 text-white' : 'bg-slate-700/80 text-indigo-300'
                      }`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold">{layer.name}</span>
                        {layer.groupId && (
                          <span className="shrink-0 rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                            กลุ่ม
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400">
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
                      className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
                    >
                      {layer.visible ? (
                        <Eye className="h-4 w-4" />
                      ) : (
                        <EyeOff className="h-4 w-4 text-slate-500" />
                      )}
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
                      className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
                    >
                      {layer.locked ? (
                        <Lock className="h-4 w-4 text-amber-400" />
                      ) : (
                        <Unlock className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                );
              })
            )}

            {selectedLayer && (
              <div className="mt-4 flex items-center gap-2 border-t border-slate-700 pt-3.5">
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
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-700/80 py-2 text-[13px] font-semibold text-white hover:bg-slate-600"
                >
                  <ArrowUp className="h-4 w-4" /> ขึ้นหน้า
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
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-700/80 py-2 text-[13px] font-semibold text-white hover:bg-slate-600"
                >
                  <ArrowDown className="h-4 w-4" /> ลงหลัง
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
                  className="rounded-xl bg-slate-700/80 p-2 text-white hover:bg-slate-600"
                >
                  <Copy className="h-4 w-4" />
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
                  className="rounded-xl bg-rose-500/20 p-2 text-rose-300 hover:bg-rose-500/35"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'props' && !selectedLayer && (
          <div className="space-y-3">
            <PanelGroup title="ตั้งค่ากระดาน Artboard">
              <div className="grid grid-cols-2 gap-3">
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
              <div>
                <Label>การปรับขนาดบนจอมือถือ (Mobile Responsive)</Label>
                <select
                  value={artboard.mobileScale ?? 'fit'}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_CANVAS',
                      pageId: selectedPage.id,
                      patch: { mobileScale: e.target.value as 'fit' | 'tall' },
                    })
                  }
                  className={darkInput}
                >
                  <option value="fit">ย่อตามสัดส่วนเดิม (Fit Aspect)</option>
                  <option value="tall">ทรงตั้ง 4:5 (อ่านง่ายบนมือถือ)</option>
                </select>
              </div>
            </PanelGroup>

            <PanelGroup title="พื้นหลังกระดาน (Background)">
              <label className="flex items-center justify-between text-[13px] font-medium text-slate-200">
                <span>ใช้สีไล่เฉด (Gradient)</span>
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
                  className="h-4 w-4 accent-indigo-400"
                />
              </label>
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
                  className="h-10 w-10 cursor-pointer rounded-lg border border-slate-600 bg-transparent p-0"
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
                      className="h-10 w-10 cursor-pointer rounded-lg border border-slate-600 bg-transparent p-0"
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
            </PanelGroup>

            <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/35 p-4 text-[13px] leading-relaxed text-indigo-100">
              คลิกเลือก Layer บนกระดาน หรือคลิกขวาที่กระดานเพื่อเพิ่มข้อความ รูปทรง GIF และสติกเกอร์ได้เลยครับ
            </div>
          </div>
        )}

        {tab === 'props' && selectedLayer && (
          <div className="space-y-3">
            {/* Selected Layer Header */}
            <div className="flex items-center gap-2 rounded-xl border border-slate-700 bg-[#252932] p-2.5">
              <input
                value={selectedLayer.name}
                onChange={(e) => updateLayer({ name: e.target.value })}
                className={`${darkInput} font-bold`}
              />
              <button
                type="button"
                title="ทำสำเนา Layer (Ctrl+D)"
                onClick={() =>
                  dispatch({
                    type: 'DUPLICATE_LAYER',
                    pageId: selectedPage.id,
                    layerId: selectedLayer.id,
                  })
                }
                className="rounded-lg bg-slate-700 p-2 text-slate-100 hover:bg-slate-600"
              >
                <Copy className="h-4 w-4" />
              </button>
              <button
                type="button"
                title="ลบ Layer (Delete)"
                onClick={() =>
                  dispatch({
                    type: 'DELETE_LAYER',
                    pageId: selectedPage.id,
                    layerId: selectedLayer.id,
                  })
                }
                className="rounded-lg bg-rose-500/20 p-2 text-rose-300 hover:bg-rose-500/35"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {/* Transform & Blend */}
            <PanelGroup title="ตำแหน่ง, ขนาด & Blend Mode" defaultOpen>
              <div className="grid grid-cols-4 gap-2">
                {(
                  [
                    ['x', 'X'],
                    ['y', 'Y'],
                    ['width', 'กว้าง'],
                    ['height', 'สูง'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <Label>{label}</Label>
                    <input
                      type="number"
                      min={key === 'width' || key === 'height' ? 12 : undefined}
                      value={selectedLayer[key]}
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        const safe = Number.isFinite(raw) ? raw : 0;
                        updateLayer({
                          [key]: key === 'width' || key === 'height' ? Math.max(12, safe) : safe,
                        });
                      }}
                      className={`${darkInput} px-2 py-1.5 text-center font-mono text-[13px]`}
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
              {/* Photoshop Flip H / Flip V / Rotate ±90° */}
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  title="พลิกแนวนอน (Flip H)"
                  onClick={() => updateLayer({ flipX: !selectedLayer.flipX })}
                  className={`flex items-center justify-center rounded-lg border py-2 text-xs font-bold transition ${
                    selectedLayer.flipX
                      ? 'border-indigo-400 bg-indigo-600 text-white'
                      : 'border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  <FlipHorizontal2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="พลิกแนวตั้ง (Flip V)"
                  onClick={() => updateLayer({ flipY: !selectedLayer.flipY })}
                  className={`flex items-center justify-center rounded-lg border py-2 text-xs font-bold transition ${
                    selectedLayer.flipY
                      ? 'border-indigo-400 bg-indigo-600 text-white'
                      : 'border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  <FlipVertical2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="หมุนซ้าย 90°"
                  onClick={() =>
                    updateLayer({
                      rotation: ((((selectedLayer.rotation - 90 + 180) % 360) + 360) % 360) - 180,
                    })
                  }
                  className="flex items-center justify-center gap-0.5 rounded-lg border border-slate-600 bg-slate-800 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />90°
                </button>
                <button
                  type="button"
                  title="หมุนขวา 90°"
                  onClick={() =>
                    updateLayer({
                      rotation: ((((selectedLayer.rotation + 90 + 180) % 360) + 360) % 360) - 180,
                    })
                  }
                  className="flex items-center justify-center gap-0.5 rounded-lg border border-slate-600 bg-slate-800 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700"
                >
                  <RotateCw className="h-3.5 w-3.5" />90°
                </button>
              </div>
              <RangeRow
                label="ความทึบแสง (Opacity)"
                value={Math.round(selectedLayer.opacity * 100)}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => updateLayer({ opacity: v / 100 })}
              />
              <div>
                <Label>โหมดผสมสี (Blend Mode)</Label>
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
            </PanelGroup>

            {/* Sticker Editor */}
            {selectedLayer.type === 'sticker' && (
              <PanelGroup title="สติกเกอร์ / Emoji" defaultOpen>
                <input
                  value={selectedLayer.text}
                  onChange={(e) => updateLayer({ text: e.target.value })}
                  className={`${darkInput} text-center text-4xl`}
                />
                <RangeRow
                  label="ขนาดสติกเกอร์"
                  value={selectedLayer.fontSize}
                  min={20}
                  max={220}
                  unit="px"
                  onChange={(v) => updateLayer({ fontSize: v })}
                />
              </PanelGroup>
            )}

            {/* Image / GIF / Video Source */}
            {(selectedLayer.type === 'image' || selectedLayer.type === 'video') && (
              <PanelGroup
                title={selectedLayer.type === 'video' ? 'วิดีโอวนลูป (MP4/WebM)' : 'รูปภาพ / GIF'}
                defaultOpen
              >
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="w-full rounded-xl bg-indigo-600 py-2.5 text-[13.5px] font-bold text-white transition hover:bg-indigo-500"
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
              </PanelGroup>
            )}

            {/* Typography */}
            {(selectedLayer.type === 'text' || selectedLayer.type === 'button') && (
              <PanelGroup title="ข้อความ & ฟอนต์" defaultOpen>
                <div>
                  <Label>ข้อความ</Label>
                  <textarea
                    rows={2}
                    value={selectedLayer.text}
                    onChange={(e) => updateLayer({ text: e.target.value })}
                    className={darkInput}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <Label>สีตัวอักษร</Label>
                    <div className="flex gap-1.5">
                      <input
                        type="color"
                        value={selectedLayer.color.startsWith('#') ? selectedLayer.color : '#0f172a'}
                        onChange={(e) => updateLayer({ color: e.target.value })}
                        className="h-9 w-9 cursor-pointer rounded-lg border border-slate-600 bg-transparent p-0"
                      />
                      <input
                        value={selectedLayer.color}
                        onChange={(e) => updateLayer({ color: e.target.value })}
                        className={`${darkInput} font-mono text-xs`}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>การจัดแนว</Label>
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
                <div>
                  <Label>เอฟเฟกต์ตัวอักษร (Text Shadow / 3D / Neon)</Label>
                  <select
                    value={selectedLayer.textShadow ?? 'none'}
                    onChange={(e) =>
                      updateLayer({ textShadow: e.target.value as TextShadowPreset })
                    }
                    className={darkInput}
                  >
                    {TEXT_SHADOW_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </PanelGroup>
            )}

            {/* Fill & Stroke */}
            {selectedLayer.type !== 'path' && (
              <PanelGroup title="สีพื้น & เส้นขอบ" defaultOpen={selectedLayer.type !== 'text'}>
                <label className="flex items-center justify-between text-[13px] font-medium text-slate-200">
                  <span>ไล่เฉดสี (Gradient)</span>
                  <input
                    type="checkbox"
                    checked={selectedLayer.useGradient}
                    onChange={(e) => updateLayer({ useGradient: e.target.checked })}
                    className="h-4 w-4 accent-indigo-400"
                  />
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={
                      /^#[0-9a-fA-F]{6}$/.test(selectedLayer.fill)
                        ? selectedLayer.fill
                        : '#4f46e5'
                    }
                    onChange={(e) => updateLayer({ fill: e.target.value })}
                    className="h-9 w-9 cursor-pointer rounded-lg border border-slate-600 bg-transparent p-0"
                  />
                  <input
                    value={selectedLayer.fill}
                    onChange={(e) => updateLayer({ fill: e.target.value })}
                    className={`${darkInput} font-mono`}
                  />
                  <button
                    type="button"
                    title="ดูดสีจากหน้าจอ (Eyedropper)"
                    onClick={() =>
                      void pickColorWithEyedropper((hex) => updateLayer({ fill: hex }))
                    }
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-slate-200 hover:border-indigo-400 hover:bg-indigo-600 hover:text-white"
                  >
                    <Pipette className="h-4 w-4" />
                  </button>
                </div>
                {/* Canva/Figma-style Theme Color Swatches */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    project.theme.primary,
                    project.theme.accent,
                    project.theme.text,
                    project.theme.surface,
                    '#f43f5e',
                    '#f59e0b',
                    '#10b981',
                    '#ffffff',
                    '#0f172a',
                    'transparent',
                  ].map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      title={swatch}
                      onClick={() => updateLayer({ fill: swatch })}
                      style={{
                        backgroundColor: swatch === 'transparent' ? undefined : swatch,
                      }}
                      className={`h-6 w-6 rounded-full border transition hover:scale-110 ${
                        swatch === 'transparent'
                          ? 'border-dashed border-slate-400 bg-[linear-gradient(45deg,#475569_25%,transparent_25%,transparent_75%,#475569_75%)] bg-[length:6px_6px]'
                          : 'border-white/30'
                      } ${selectedLayer.fill === swatch ? 'ring-2 ring-indigo-400 ring-offset-2 ring-offset-[#252932]' : ''}`}
                    />
                  ))}
                </div>
                {selectedLayer.useGradient && (
                  <>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={
                          selectedLayer.gradientEnd.startsWith('#')
                            ? selectedLayer.gradientEnd
                            : '#06b6d4'
                        }
                        onChange={(e) => updateLayer({ gradientEnd: e.target.value })}
                        className="h-9 w-9 cursor-pointer rounded-lg border border-slate-600 bg-transparent p-0"
                      />
                      <input
                        value={selectedLayer.gradientEnd}
                        onChange={(e) => updateLayer({ gradientEnd: e.target.value })}
                        className={`${darkInput} font-mono`}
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
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>สีเส้นขอบ</Label>
                    <input
                      type="color"
                      value={
                        selectedLayer.strokeColor.startsWith('#')
                          ? selectedLayer.strokeColor
                          : '#0f172a'
                      }
                      onChange={(e) => updateLayer({ strokeColor: e.target.value })}
                      className="h-9 w-full cursor-pointer rounded-lg border border-slate-600 bg-transparent p-0"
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
                      <option value="solid">Solid (เส้นทึบ)</option>
                      <option value="dashed">Dashed (เส้นประ)</option>
                      <option value="dotted">Dotted (จุดไข่ปลา)</option>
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
              </PanelGroup>
            )}

            {/* Path stroke */}
            {selectedLayer.type === 'path' && (
              <PanelGroup title="เส้นพู่กัน" defaultOpen>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={selectedLayer.strokeColor}
                    onChange={(e) => updateLayer({ strokeColor: e.target.value })}
                    className="h-9 w-9 cursor-pointer rounded-lg border border-slate-600 bg-transparent p-0"
                  />
                  <input
                    value={selectedLayer.strokeColor}
                    onChange={(e) => updateLayer({ strokeColor: e.target.value })}
                    className={`${darkInput} font-mono`}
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
              </PanelGroup>
            )}

            {/* CSS 3D Transform & Glassmorphism */}
            <PanelGroup
              title="3D Transform, เอียง & Glassmorphism"
              defaultOpen={Boolean(
                selectedLayer.rotateX ||
                  selectedLayer.rotateY ||
                  selectedLayer.backdropBlur ||
                  selectedLayer.skewX,
              )}
              badge={selectedLayer.rotateX || selectedLayer.rotateY ? '3D' : undefined}
            >
              <div className="flex flex-wrap gap-1.5">
                {TRANSFORM_3D_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateLayer(preset.patch)}
                    className="rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-100 hover:border-indigo-400 hover:bg-indigo-600"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <RangeRow
                label="Perspective (มิติความลึก)"
                value={selectedLayer.perspective ?? 0}
                min={0}
                max={1600}
                step={50}
                unit="px"
                onChange={(v) => updateLayer({ perspective: v })}
              />
              <RangeRow
                label="หมุนแกน X (RotateX 3D)"
                value={selectedLayer.rotateX ?? 0}
                min={-75}
                max={75}
                unit="°"
                onChange={(v) => updateLayer({ rotateX: v })}
              />
              <RangeRow
                label="หมุนแกน Y (RotateY 3D)"
                value={selectedLayer.rotateY ?? 0}
                min={-75}
                max={75}
                unit="°"
                onChange={(v) => updateLayer({ rotateY: v })}
              />
              <RangeRow
                label="เอียง SkewX"
                value={selectedLayer.skewX ?? 0}
                min={-45}
                max={45}
                unit="°"
                onChange={(v) => updateLayer({ skewX: v })}
              />
              <RangeRow
                label="เอียง SkewY"
                value={selectedLayer.skewY ?? 0}
                min={-45}
                max={45}
                unit="°"
                onChange={(v) => updateLayer({ skewY: v })}
              />
              <RangeRow
                label="กระจกฝ้า (Glass Backdrop Blur)"
                value={selectedLayer.backdropBlur ?? 0}
                min={0}
                max={32}
                unit="px"
                onChange={(v) => updateLayer({ backdropBlur: v })}
              />
            </PanelGroup>

            {/* Mask & Presentation Animations */}
            <PanelGroup
              title="ตัดขอบ (Mask) & อนิเมชันนำเสนอ"
              defaultOpen={false}
              badge={
                selectedLayer.entrance && selectedLayer.entrance !== 'none'
                  ? selectedLayer.entrance
                  : selectedLayer.animation && selectedLayer.animation !== 'none'
                    ? selectedLayer.animation
                    : undefined
              }
            >
              <div>
                <Label>รูปทรงตัดขอบ (CSS clip-path)</Label>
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
                <Label>อนิเมชันตอนเปิดตัว (แบบ Canva / PowerPoint)</Label>
                <select
                  value={selectedLayer.entrance ?? 'none'}
                  onChange={(e) => updateLayer({ entrance: e.target.value as LayerEntrance })}
                  className={darkInput}
                >
                  {ENTRANCE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              {selectedLayer.entrance && selectedLayer.entrance !== 'none' && (
                <div className="grid grid-cols-2 gap-3">
                  <RangeRow
                    label="ระยะเวลา (Duration)"
                    value={selectedLayer.animDuration ?? 0.7}
                    min={0.2}
                    max={3}
                    step={0.1}
                    unit="s"
                    onChange={(v) => updateLayer({ animDuration: v })}
                  />
                  <RangeRow
                    label="หน่วงเวลา (Delay)"
                    value={selectedLayer.animDelay ?? 0}
                    min={0}
                    max={3000}
                    step={100}
                    unit="ms"
                    onChange={(v) => updateLayer({ animDelay: v })}
                  />
                </div>
              )}
              <div>
                <Label>อนิเมชันต่อเนื่อง (Loop / 3D)</Label>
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
              <div>
                <Label>เอฟเฟกต์เมื่อชี้เมาส์ (Hover Effect)</Label>
                <select
                  value={selectedLayer.hoverEffect ?? 'none'}
                  onChange={(e) => updateLayer({ hoverEffect: e.target.value as LayerHoverEffect })}
                  className={darkInput}
                >
                  {HOVER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </PanelGroup>

            {/* Drop Shadow */}
            {selectedLayer.type !== 'path' && (
              <PanelGroup
                title="เงา (Drop Shadow)"
                defaultOpen={selectedLayer.shadow.enabled}
                badge={selectedLayer.shadow.enabled ? 'เปิด' : undefined}
              >
                <label className="flex items-center justify-between text-[13px] font-medium text-slate-200">
                  <span>เปิดใช้งานเงา</span>
                  <input
                    type="checkbox"
                    checked={selectedLayer.shadow.enabled}
                    onChange={(e) =>
                      updateLayer({ shadow: { ...selectedLayer.shadow, enabled: e.target.checked } })
                    }
                    className="h-4 w-4 accent-indigo-400"
                  />
                </label>
                {selectedLayer.shadow.enabled && (
                  <div className="space-y-3">
                    <RangeRow
                      label="ระยะแนวนอน (X)"
                      value={selectedLayer.shadow.x}
                      min={-50}
                      max={50}
                      unit="px"
                      onChange={(v) => updateLayer({ shadow: { ...selectedLayer.shadow, x: v } })}
                    />
                    <RangeRow
                      label="ระยะแนวตั้ง (Y)"
                      value={selectedLayer.shadow.y}
                      min={-50}
                      max={50}
                      unit="px"
                      onChange={(v) => updateLayer({ shadow: { ...selectedLayer.shadow, y: v } })}
                    />
                    <RangeRow
                      label="ความฟุ้ง (Blur)"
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
                        className={`${darkInput} font-mono text-xs`}
                      />
                    </div>
                  </div>
                )}
              </PanelGroup>
            )}

            {/* Photoshop Filters */}
            <PanelGroup title="ฟิลเตอร์ภาพ (Filters)" defaultOpen={false}>
              <div className="flex flex-wrap gap-1.5">
                {FILTER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateLayer({ filters: { ...preset.filters } })}
                    className="rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-100 hover:border-indigo-400 hover:bg-indigo-600"
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => updateLayer({ filters: { ...DEFAULT_FILTERS } })}
                  className="flex items-center gap-1 rounded-lg bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-slate-600"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> รีเซ็ต
                </button>
              </div>
              <div className="space-y-3 pt-1">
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
            </PanelGroup>

            {/* Flowchart Page Link */}
            {selectedLayer.type !== 'path' && (
              <PanelGroup title="ลิงก์ข้ามหน้า (เชื่อม Flow)" defaultOpen={Boolean(selectedLayer.targetPageId)}>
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
              </PanelGroup>
            )}

            {/* Figma Dev Mode: Live CSS Inspector */}
            <PanelGroup title="Inspect CSS (Dev Mode)" defaultOpen={false}>
              <pre className="studio-scroll max-h-48 overflow-auto rounded-lg border border-slate-700 bg-[#12151a] p-3 font-mono text-xs leading-relaxed text-cyan-200">
                <code>{buildSelectedCss(selectedLayer)}</code>
              </pre>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(buildSelectedCss(selectedLayer));
                    setCopiedCss(true);
                    setTimeout(() => setCopiedCss(false), 1600);
                  } catch {
                    window.alert('คัดลอกไม่ได้ กรุณาคัดลอกข้อความจากกล่องด้านบน');
                  }
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-cyan-600 py-2 text-xs font-bold text-white transition hover:bg-cyan-500"
              >
                {copiedCss ? (
                  <>
                    <Check className="h-4 w-4" /> คัดลอก CSS แล้ว!
                  </>
                ) : (
                  <>
                    <Code2 className="h-4 w-4" /> คัดลอก CSS ของ Layer นี้
                  </>
                )}
              </button>
            </PanelGroup>
          </div>
        )}
      </div>
    </aside>
  );
}
