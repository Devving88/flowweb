import { useState } from 'react';
import {
  Copy,
  Eye,
  EyeOff,
  FileText,
  Paintbrush,
  Palette,
  Plus,
  RectangleHorizontal,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Type,
  Circle,
} from 'lucide-react';
import { FONT_OPTIONS, THEME_PRESETS } from '../../data/themePresets';
import { createId } from '../../lib/slug';
import { useProjectStore } from '../../store/useProjectStore';
import type { ArtboardTemplateKey } from '../../data/canvasCatalog';
import type { LinkRef, PageData, Section } from '../../types/schema';

export type InspectorTab = 'section' | 'page' | 'studio' | 'theme';

const ARTBOARD_TEMPLATE_CHOICES: Array<{
  key: ArtboardTemplateKey;
  label: string;
  desc: string;
}> = [
  { key: 'poster', label: 'โปสเตอร์ / แบนเนอร์', desc: 'ดีไซน์หัวเว็บแบบอิสระพร้อม Layer ซ้อนทับ' },
  { key: 'promo', label: 'โปรโมชัน / Flash Sale', desc: 'พื้นหลังสีเข้มพร้อมแสง Glow & CTA' },
  { key: 'bio', label: 'Link-in-Bio', desc: 'รวมลิงก์สไตล์ครีเอเตอร์พร้อมปุ่มกด' },
  { key: 'product', label: 'การ์ดสินค้าเด่น', desc: 'โชว์สินค้า + ราคา + ปุ่มสั่งซื้อ' },
  { key: 'blank', label: 'หน้าเปล่า (Blank)', desc: 'เริ่มวาง Layer เองตั้งแต่ศูนย์' },
];

function FieldLabel({ children }: { children: string }) {
  return <label className="mb-1.5 block text-[13.5px] font-bold text-slate-800">{children}</label>;
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14.5px] text-slate-950 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100';

interface LinkEditorProps {
  title: string;
  link: LinkRef;
  pages: PageData[];
  onChange: (next: LinkRef) => void;
  onJumpToPage?: (pageId: string) => void;
  onRemove?: () => void;
}

function LinkEditor({ title, link, pages, onChange, onJumpToPage, onRemove }: LinkEditorProps) {
  const targetPage = link.targetPageId
    ? pages.find((p) => p.id === link.targetPageId)
    : undefined;
  const isSafeExternal = Boolean(link.externalUrl && /^https?:\/\//i.test(link.externalUrl.trim()));

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-bold text-slate-800">{title}</span>
        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        )}
      </div>
      <div>
        <FieldLabel>ข้อความปุ่ม / ลิงก์</FieldLabel>
        <input
          className={inputCls}
          value={link.label}
          onChange={(e) => onChange({ ...link, label: e.target.value })}
        />
      </div>
      <div>
        <FieldLabel>ลิงก์ไปยังหน้า (ซิงค์กับ Flowchart)</FieldLabel>
        <select
          className={inputCls}
          value={link.targetPageId ?? ''}
          onChange={(e) =>
            onChange({
              ...link,
              targetPageId: e.target.value || undefined,
              externalUrl: e.target.value ? undefined : link.externalUrl,
            })
          }
        >
          <option value="">-- ไม่เชื่อมหน้าในเว็บ --</option>
          {pages.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.isHome ? 'index.html' : `${p.slug}.html`})
            </option>
          ))}
        </select>
        {targetPage && onJumpToPage && (
          <button
            type="button"
            onClick={() => onJumpToPage(targetPage.id)}
            className="mt-1.5 w-full rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
          >
            ไปที่หน้า "{targetPage.name}" →
          </button>
        )}
      </div>
      {!link.targetPageId && (
        <div>
          <FieldLabel>หรือ URL ภายนอก (https://...)</FieldLabel>
          <input
            className={inputCls}
            placeholder="https://example.com"
            value={link.externalUrl ?? ''}
            onChange={(e) => onChange({ ...link, externalUrl: e.target.value })}
          />
          {isSafeExternal && (
            <button
              type="button"
              onClick={() => window.open(link.externalUrl!.trim(), '_blank', 'noopener,noreferrer')}
              className="mt-1.5 w-full rounded-lg border border-cyan-200 bg-cyan-50 px-2.5 py-1.5 text-xs font-bold text-cyan-700 transition hover:bg-cyan-100"
            >
              เปิดลิงก์ภายนอกในแท็บใหม่ →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface InspectorPanelProps {
  activeTab?: InspectorTab;
  onTabChange?: (tab: InspectorTab) => void;
  onOpenStudio?: (pageId?: string, layerId?: string) => void;
}

export function InspectorPanel({ activeTab, onTabChange, onOpenStudio }: InspectorPanelProps) {
  const { project, selectedPage, selectedSection, selectedLayer, dispatch } = useProjectStore();
  const [internalTab, setInternalTab] = useState<InspectorTab>('section');
  const tab = activeTab ?? internalTab;
  const setTab = (next: InspectorTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };

  if (!selectedPage) return null;

  const updateSection = (updater: (s: Section) => Section) => {
    if (!selectedSection) return;
    dispatch({
      type: 'UPDATE_SECTION',
      pageId: selectedPage.id,
      sectionId: selectedSection.id,
      updater,
    });
  };

  return (
    <aside className="flex h-full w-96 shrink-0 flex-col border-l border-slate-200 bg-white">
      {/* Tabs */}
      <div className="grid shrink-0 grid-cols-4 border-b border-slate-200 bg-slate-50/70 p-1.5">
        {(
          [
            { id: 'section', icon: SlidersHorizontal, label: 'Section' },
            { id: 'studio', icon: Paintbrush, label: 'Studio' },
            { id: 'page', icon: FileText, label: 'หน้าเว็บ' },
            { id: 'theme', icon: Palette, label: 'Theme' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`flex items-center justify-center gap-1 rounded-lg py-2 text-[12.5px] font-semibold transition ${
              tab === item.id
                ? item.id === 'studio'
                  ? 'bg-violet-600 text-white shadow-xs'
                  : 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <item.icon className="h-3.5 w-3.5" />
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="studio-scroll flex-1 overflow-y-auto p-3.5">
        {tab === 'studio' && (
          <div className="space-y-3.5">
            {onOpenStudio && (
              <button
                type="button"
                onClick={() => onOpenStudio(selectedPage.id)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-3.5 py-2.5 text-[13.5px] font-bold text-white shadow-sm transition hover:from-violet-500 hover:to-indigo-500"
              >
                <Paintbrush className="h-4 w-4" />
                <span>เปิดแก้ไขเต็มหน้าจอในสตูดิโออิสระ</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (
                  !selectedPage.canvas ||
                  selectedPage.canvas.layers.length === 0 ||
                  window.confirm(
                    `ต้องการดึงดีไซน์ ข้อความ และสีธีมจริงจากหน้า "${selectedPage.name}" มาแทนที่ Artboard เดิมหรือไม่?`,
                  )
                ) {
                  dispatch({ type: 'SYNC_CANVAS_FROM_PAGE', pageId: selectedPage.id });
                }
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:border-emerald-400 hover:bg-emerald-100"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>ดึงดีไซน์จากหน้า "{selectedPage.name}" มาแต่ง</span>
            </button>

            {!selectedPage.canvas ? (
              <div className="space-y-2.5">
                <div className="rounded-xl border border-dashed border-violet-300 bg-violet-50/60 p-3 text-center">
                  <div className="text-[13.5px] font-bold text-violet-900">
                    หน้านี้ยังไม่มี Artboard สตูดิโออิสระ
                  </div>
                  <p className="mt-1 text-xs text-violet-700">
                    เลือกเทมเพลตด้านล่างเพื่อสร้างและปรับแต่งบนหน้าเว็บนี้ได้ทันที
                  </p>
                </div>
                <div className="space-y-1.5">
                  {ARTBOARD_TEMPLATE_CHOICES.map((tpl) => (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() =>
                        dispatch({
                          type: 'INIT_CANVAS',
                          pageId: selectedPage.id,
                          template: tpl.key,
                        })
                      }
                      className="flex w-full flex-col rounded-xl border border-slate-200 bg-white p-2.5 text-left transition hover:border-violet-400 hover:bg-violet-50/40"
                    >
                      <span className="text-[13px] font-bold text-slate-900">{tpl.label}</span>
                      <span className="text-[11.5px] text-slate-500">{tpl.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      Artboard ({selectedPage.canvas.width} × {selectedPage.canvas.height}px)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {selectedPage.canvas.layers.filter((l) => l.visible).length} /{' '}
                      {selectedPage.canvas.layers.length} Layers กำลังแสดงผล
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({
                        type: 'UPDATE_CANVAS',
                        pageId: selectedPage.id,
                        patch: { enabled: !selectedPage.canvas?.enabled },
                      })
                    }
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      selectedPage.canvas.enabled
                        ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                        : 'bg-slate-200 text-slate-600 hover:bg-slate-300'
                    }`}
                  >
                    {selectedPage.canvas.enabled ? (
                      <>
                        <Eye className="h-3.5 w-3.5" /> แสดงผล
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> ซ่อนอยู่
                      </>
                    )}
                  </button>
                </div>

                {/* Quick Artboard Background & Size */}
                <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    ตั้งค่า Artboard
                  </div>
                  <div>
                    <FieldLabel>ตำแหน่งบนหน้าเว็บ</FieldLabel>
                    <select
                      className={inputCls}
                      value={selectedPage.canvas.placement ?? 'top'}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_CANVAS',
                          pageId: selectedPage.id,
                          patch: {
                            placement: e.target.value as 'top' | 'replace-hero' | 'bottom',
                          },
                        })
                      }
                    >
                      <option value="top">ด้านบน (ใต้ Navbar / เหนือเนื้อหา)</option>
                      <option value="replace-hero">แทนที่ Hero เดิม (ไม่ให้ซ้ำกัน)</option>
                      <option value="bottom">ด้านล่าง (ก่อน Footer)</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <FieldLabel>กว้าง (px)</FieldLabel>
                      <input
                        type="number"
                        min={320}
                        max={2000}
                        step={20}
                        className={inputCls}
                        value={selectedPage.canvas.width}
                        onChange={(e) =>
                          dispatch({
                            type: 'UPDATE_CANVAS',
                            pageId: selectedPage.id,
                            patch: { width: Math.max(320, Number(e.target.value) || 1080) },
                          })
                        }
                      />
                    </div>
                    <div>
                      <FieldLabel>สูง (px)</FieldLabel>
                      <input
                        type="number"
                        min={200}
                        max={2400}
                        step={20}
                        className={inputCls}
                        value={selectedPage.canvas.height}
                        onChange={(e) =>
                          dispatch({
                            type: 'UPDATE_CANVAS',
                            pageId: selectedPage.id,
                            patch: { height: Math.max(200, Number(e.target.value) || 620) },
                          })
                        }
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700">สีพื้นหลัง</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={
                          /^#[0-9a-fA-F]{6}$/.test(selectedPage.canvas.background)
                            ? selectedPage.canvas.background
                            : '#ffffff'
                        }
                        onChange={(e) =>
                          dispatch({
                            type: 'UPDATE_CANVAS',
                            pageId: selectedPage.id,
                            patch: { background: e.target.value },
                          })
                        }
                        className="h-7 w-7 cursor-pointer rounded border border-slate-200 p-0.5"
                      />
                      <input
                        value={selectedPage.canvas.background}
                        onChange={(e) =>
                          dispatch({
                            type: 'UPDATE_CANVAS',
                            pageId: selectedPage.id,
                            patch: { background: e.target.value },
                          })
                        }
                        className="w-24 rounded border border-slate-200 px-1.5 py-1 font-mono text-[11px]"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedPage.canvas.useGradient}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_CANVAS',
                          pageId: selectedPage.id,
                          patch: { useGradient: e.target.checked },
                        })
                      }
                      className="accent-violet-600"
                    />
                    ใช้พื้นหลังไล่เฉดสี (Gradient)
                  </label>
                  {selectedPage.canvas.useGradient && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-slate-600">สีปลายทาง</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={
                            /^#[0-9a-fA-F]{6}$/.test(selectedPage.canvas.gradientEnd)
                              ? selectedPage.canvas.gradientEnd
                              : '#4f46e5'
                          }
                          onChange={(e) =>
                            dispatch({
                              type: 'UPDATE_CANVAS',
                              pageId: selectedPage.id,
                              patch: { gradientEnd: e.target.value },
                            })
                          }
                          className="h-7 w-7 cursor-pointer rounded border border-slate-200 p-0.5"
                        />
                        <input
                          value={selectedPage.canvas.gradientEnd}
                          onChange={(e) =>
                            dispatch({
                              type: 'UPDATE_CANVAS',
                              pageId: selectedPage.id,
                              patch: { gradientEnd: e.target.value },
                            })
                          }
                          className="w-24 rounded border border-slate-200 px-1.5 py-1 font-mono text-[11px]"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Add Layers */}
                <div>
                  <div className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    เพิ่ม Layer ด่วนลงหน้าเว็บ
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(
                      [
                        { type: 'text', label: 'ข้อความ', icon: Type },
                        { type: 'rect', label: 'กล่อง', icon: Square },
                        { type: 'circle', label: 'วงกลม', icon: Circle },
                        { type: 'button', label: 'ปุ่ม', icon: RectangleHorizontal },
                        { type: 'sticker', label: 'สติกเกอร์', icon: Sparkles },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() =>
                          dispatch({
                            type: 'ADD_LAYER',
                            pageId: selectedPage.id,
                            layerType: item.type,
                          })
                        }
                        className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-1 py-2 text-[10.5px] font-semibold text-slate-700 transition hover:border-violet-400 hover:bg-violet-50 hover:text-violet-700"
                      >
                        <item.icon className="h-3.5 w-3.5" />
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Layer List */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                      Layers ({selectedPage.canvas.layers.length})
                    </span>
                    {selectedPage.canvas.layers.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('ต้องการล้าง Layer ทั้งหมดในหน้านี้หรือไม่?')) {
                            dispatch({ type: 'CLEAR_CANVAS', pageId: selectedPage.id });
                          }
                        }}
                        className="text-[11px] font-semibold text-rose-500 hover:underline"
                      >
                        ล้างทั้งหมด
                      </button>
                    )}
                  </div>
                  {selectedPage.canvas.layers.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-slate-200 py-4 text-center text-xs text-slate-400">
                      กดปุ่มด้านบนเพื่อเพิ่ม Layer แรกได้เลย
                    </div>
                  ) : (
                    <div className="max-h-52 space-y-1 overflow-y-auto pr-0.5">
                      {[...selectedPage.canvas.layers].reverse().map((layer) => {
                        const active = selectedLayer?.id === layer.id;
                        return (
                          <div
                            key={layer.id}
                            onClick={() => dispatch({ type: 'SELECT_LAYER', layerId: layer.id })}
                            className={`group flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs transition ${
                              active
                                ? 'border-violet-400 bg-violet-50 font-bold text-violet-900'
                                : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <span className="min-w-0 flex-1 truncate">
                              {layer.name || layer.text || layer.type}
                            </span>
                            <div className="ml-2 flex shrink-0 items-center gap-0.5">
                              {onOpenStudio && (
                                <button
                                  type="button"
                                  title="แก้ไขในสตูดิโออิสระ"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenStudio(selectedPage.id, layer.id);
                                  }}
                                  className="rounded p-1 text-violet-600 hover:bg-violet-100"
                                >
                                  <Paintbrush className="h-3 w-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                title={layer.visible ? 'ซ่อน Layer' : 'แสดง Layer'}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  dispatch({
                                    type: 'UPDATE_LAYER',
                                    pageId: selectedPage.id,
                                    layerId: layer.id,
                                    patch: { visible: !layer.visible },
                                  });
                                }}
                                className="rounded p-1 text-slate-500 hover:bg-slate-200"
                              >
                                {layer.visible ? (
                                  <Eye className="h-3 w-3" />
                                ) : (
                                  <EyeOff className="h-3 w-3 opacity-50" />
                                )}
                              </button>
                              <button
                                type="button"
                                title="ทำสำเนา Layer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  dispatch({
                                    type: 'DUPLICATE_LAYER',
                                    pageId: selectedPage.id,
                                    layerId: layer.id,
                                  });
                                }}
                                className="rounded p-1 text-slate-500 hover:bg-slate-200"
                              >
                                <Copy className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                title="ลบ Layer"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  dispatch({
                                    type: 'DELETE_LAYER',
                                    pageId: selectedPage.id,
                                    layerId: layer.id,
                                  });
                                }}
                                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Selected Layer Quick Edit */}
                {selectedLayer && (
                  <div className="space-y-2.5 rounded-xl border border-violet-200 bg-violet-50/40 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-violet-900">
                        แก้ไขด่วน: {selectedLayer.name}
                      </span>
                      <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-violet-700 uppercase">
                        {selectedLayer.type}
                      </span>
                    </div>
                    <div>
                      <FieldLabel>ชื่อ Layer</FieldLabel>
                      <input
                        className={inputCls}
                        value={selectedLayer.name}
                        onChange={(e) =>
                          dispatch({
                            type: 'UPDATE_LAYER',
                            pageId: selectedPage.id,
                            layerId: selectedLayer.id,
                            patch: { name: e.target.value },
                          })
                        }
                      />
                    </div>
                    {(selectedLayer.type === 'text' ||
                      selectedLayer.type === 'button' ||
                      selectedLayer.type === 'sticker') && (
                      <div>
                        <FieldLabel>ข้อความ</FieldLabel>
                        <textarea
                          rows={2}
                          className={inputCls}
                          value={selectedLayer.text}
                          onChange={(e) =>
                            dispatch({
                              type: 'UPDATE_LAYER',
                              pageId: selectedPage.id,
                              layerId: selectedLayer.id,
                              patch: { text: e.target.value },
                            })
                          }
                        />
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <FieldLabel>ตำแหน่ง X</FieldLabel>
                        <input
                          type="number"
                          className={inputCls}
                          value={Math.round(selectedLayer.x)}
                          onChange={(e) =>
                            dispatch({
                              type: 'UPDATE_LAYER',
                              pageId: selectedPage.id,
                              layerId: selectedLayer.id,
                              patch: { x: Number(e.target.value) || 0 },
                            })
                          }
                        />
                      </div>
                      <div>
                        <FieldLabel>ตำแหน่ง Y</FieldLabel>
                        <input
                          type="number"
                          className={inputCls}
                          value={Math.round(selectedLayer.y)}
                          onChange={(e) =>
                            dispatch({
                              type: 'UPDATE_LAYER',
                              pageId: selectedPage.id,
                              layerId: selectedLayer.id,
                              patch: { y: Number(e.target.value) || 0 },
                            })
                          }
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700">
                        {selectedLayer.type === 'text' ? 'สีข้อความ' : 'สีพื้นหลัง'}
                      </span>
                      <input
                        type="color"
                        value={
                          /^#[0-9a-fA-F]{6}$/.test(
                            selectedLayer.type === 'text'
                              ? selectedLayer.color
                              : selectedLayer.fill,
                          )
                            ? selectedLayer.type === 'text'
                              ? selectedLayer.color
                              : selectedLayer.fill
                            : '#4f46e5'
                        }
                        onChange={(e) =>
                          dispatch({
                            type: 'UPDATE_LAYER',
                            pageId: selectedPage.id,
                            layerId: selectedLayer.id,
                            patch:
                              selectedLayer.type === 'text'
                                ? { color: e.target.value }
                                : { fill: e.target.value, useGradient: false },
                          })
                        }
                        className="h-7 w-10 cursor-pointer rounded border border-slate-200 p-0.5"
                      />
                    </div>
                    {onOpenStudio && (
                      <button
                        type="button"
                        onClick={() => onOpenStudio(selectedPage.id, selectedLayer.id)}
                        className="w-full rounded-lg border border-violet-300 bg-white py-2 text-xs font-bold text-violet-700 transition hover:bg-violet-100"
                      >
                        ปรับแต่ง 3D / ฟิลเตอร์ / อนิเมชัน ในสตูดิโออิสระ →
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {tab === 'page' && (
          <div className="space-y-3.5">
            <div>
              <FieldLabel>ชื่อหน้า (Page Title)</FieldLabel>
              <input
                className={inputCls}
                value={selectedPage.name}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_PAGE',
                    pageId: selectedPage.id,
                    patch: { name: e.target.value },
                  })
                }
              />
            </div>
            <div>
              <FieldLabel>ชื่อไฟล์ (Slug)</FieldLabel>
              <div className="flex items-center gap-1">
                <input
                  className={`${inputCls} font-mono`}
                  disabled={selectedPage.isHome}
                  value={selectedPage.isHome ? 'index' : selectedPage.slug}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_PAGE',
                      pageId: selectedPage.id,
                      patch: { slug: e.target.value },
                    })
                  }
                />
                <span className="shrink-0 font-mono text-xs text-slate-400">.html</span>
              </div>
              {selectedPage.isHome && (
                <p className="mt-1 text-[10px] text-slate-400">
                  หน้าแรกจะถูก Export เป็น index.html เสมอ
                </p>
              )}
            </div>
            <div>
              <FieldLabel>คำอธิบายหน้า (Meta Description)</FieldLabel>
              <textarea
                rows={3}
                className={inputCls}
                value={selectedPage.description}
                onChange={(e) =>
                  dispatch({
                    type: 'UPDATE_PAGE',
                    pageId: selectedPage.id,
                    patch: { description: e.target.value },
                  })
                }
              />
            </div>
            {!selectedPage.isHome && (
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_HOME_PAGE', pageId: selectedPage.id })}
                className="w-full rounded-lg border border-indigo-200 bg-indigo-50 py-2.5 text-[13.5px] font-bold text-indigo-700 hover:bg-indigo-100"
              >
                ตั้งเป็นหน้าแรก (index.html)
              </button>
            )}

            {/* Webflow-style Google SEO Search Preview */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="mb-2 text-xs font-bold tracking-wide text-slate-600 uppercase">
                ตัวอย่างบน Google (SEO Preview)
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="truncate font-mono text-xs text-emerald-700">
                  https://your-site.com/{selectedPage.isHome ? 'index.html' : `${selectedPage.slug}.html`}
                </div>
                <div className="mt-0.5 truncate text-[15px] font-bold text-blue-700">
                  {selectedPage.name} — {project.name}
                </div>
                <div className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {selectedPage.description || 'เพิ่มคำอธิบายหน้า (Meta Description) เพื่อช่วยให้ผู้ใช้ค้นพบเว็บของคุณบน Google ได้ดีขึ้น'}
                </div>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="text-xs font-bold tracking-wide text-slate-600 uppercase">
                Favicon & รูปแชร์โซเชียล (ทั้งเว็บ)
              </div>
              <div>
                <FieldLabel>Favicon URL (ไอคอนแท็บเบราว์เซอร์)</FieldLabel>
                <input
                  className={inputCls}
                  placeholder="https://example.com/favicon.png"
                  value={project.faviconUrl ?? ''}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_SEO_META',
                      patch: { faviconUrl: e.target.value },
                    })
                  }
                />
              </div>
              <div>
                <FieldLabel>Open Graph Image URL (รูปตอนแชร์ลิงก์)</FieldLabel>
                <input
                  className={inputCls}
                  placeholder="https://example.com/og-cover.png"
                  value={project.ogImageUrl ?? ''}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_SEO_META',
                      patch: { ogImageUrl: e.target.value },
                    })
                  }
                />
              </div>
            </div>
          </div>
        )}

        {tab === 'theme' && (
          <div className="space-y-4">
            <div>
              <h3 className="mb-2 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                ชุดสีสำเร็จรูป
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {THEME_PRESETS.map((preset) => {
                  const active = project.theme.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        dispatch({ type: 'APPLY_THEME_PRESET', presetId: preset.id })
                      }
                      className={`flex items-center justify-between rounded-xl border p-2.5 text-left transition ${
                        active
                          ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-100'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="text-[14px] font-bold text-slate-950">{preset.name}</div>
                        <div className="text-xs text-slate-600">{preset.description}</div>
                      </div>
                      <div className="flex shrink-0 -space-x-1">
                        {[preset.tokens.primary, preset.tokens.accent, preset.tokens.background].map(
                          (color, i) => (
                            <span
                              key={i}
                              className="h-4 w-4 rounded-full border border-white shadow-xs"
                              style={{ backgroundColor: color }}
                            />
                          ),
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5 border-t border-slate-100 pt-3">
              <h3 className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                ปรับสีและสไตล์เอง
              </h3>
              {(
                [
                  ['primary', 'สีหลัก (Primary)'],
                  ['accent', 'สีรอง (Accent)'],
                  ['background', 'พื้นหลัง (Background)'],
                  ['surface', 'พื้นผิวการ์ด (Surface)'],
                  ['text', 'สีตัวอักษร (Text)'],
                  ['muted', 'สีตัวอักษรรอง (Muted)'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="flex items-center justify-between gap-2">
                  <span className="text-[13.5px] font-semibold text-slate-800">{label}</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={
                        /^#[0-9a-fA-F]{6}$/.test(project.theme[key])
                          ? project.theme[key]
                          : '#4f46e5'
                      }
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_THEME',
                          patch: { [key]: e.target.value, presetId: 'custom' },
                        })
                      }
                      className="h-7 w-7 cursor-pointer rounded border border-slate-200 bg-transparent p-0.5"
                    />
                    <input
                      value={project.theme[key]}
                      onChange={(e) =>
                        dispatch({
                          type: 'UPDATE_THEME',
                          patch: { [key]: e.target.value, presetId: 'custom' },
                        })
                      }
                      className="w-20 rounded border border-slate-200 px-1.5 py-1 font-mono text-[11px]"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-slate-100 pt-3">
              <div>
                <FieldLabel>ฟอนต์หลัก</FieldLabel>
                <select
                  className={inputCls}
                  value={project.theme.fontFamily}
                  onChange={(e) =>
                    dispatch({ type: 'UPDATE_THEME', patch: { fontFamily: e.target.value } })
                  }
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="flex justify-between text-[13px] font-bold text-slate-800">
                  <span>ความโค้งมุม (Border Radius)</span>
                  <span>{project.theme.borderRadius}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={28}
                  value={project.theme.borderRadius}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_THEME',
                      patch: { borderRadius: Number(e.target.value) },
                    })
                  }
                  className="mt-1 w-full accent-indigo-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                  <span>ความกว้างคอนเทนเนอร์</span>
                  <span>{project.theme.maxWidth}px</span>
                </div>
                <input
                  type="range"
                  min={900}
                  max={1360}
                  step={20}
                  value={project.theme.maxWidth}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_THEME',
                      patch: { maxWidth: Number(e.target.value) },
                    })
                  }
                  className="mt-1 w-full accent-indigo-600"
                />
              </div>
            </div>
            <div className="space-y-3 border-t border-slate-100 pt-3">
              <div>
                <FieldLabel>Custom CSS (เพิ่มเติมทั้งเว็บ)</FieldLabel>
                <textarea
                  rows={4}
                  placeholder=".fw-hero-title { letter-spacing: -0.04em; }"
                  value={project.customCss ?? ''}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_CUSTOM_CODE',
                      patch: { customCss: e.target.value },
                    })
                  }
                  className={`${inputCls} font-mono text-xs`}
                />
              </div>
              <div>
                <FieldLabel>Custom JavaScript (ทำงานเมื่อ Export)</FieldLabel>
                <textarea
                  rows={3}
                  placeholder="console.log('FlowWeb ready!');"
                  value={project.customJs ?? ''}
                  onChange={(e) =>
                    dispatch({
                      type: 'UPDATE_CUSTOM_CODE',
                      patch: { customJs: e.target.value },
                    })
                  }
                  className={`${inputCls} font-mono text-xs`}
                />
              </div>
            </div>
          </div>
        )}

        {tab === 'section' && !selectedSection && (
          <div className="py-12 text-center text-xs text-slate-400">
            คลิกเลือก Section ในหน้าเว็บหรือในแถบด้านซ้ายเพื่อแก้ไขรายละเอียด
          </div>
        )}

        {tab === 'section' && selectedSection && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 uppercase">
                {selectedSection.type}
              </span>
              <span className="font-mono text-[10px] text-slate-400">{selectedSection.id}</span>
            </div>

            {selectedSection.type === 'navbar' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    dispatch({
                      type: 'SYNC_GLOBAL_NAVBAR',
                      sourcePageId: selectedPage.id,
                      sectionId: selectedSection.id,
                    });
                    window.alert(`ซิงค์ Navbar ไปครบทั้ง ${project.pages.length} หน้าเรียบร้อยแล้ว!`);
                  }}
                  className="w-full rounded-xl border border-indigo-200 bg-indigo-50 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
                >
                  🔗 ใช้ Navbar นี้กับทุกหน้า (Global Sync)
                </button>
                <div>
                  <FieldLabel>ชื่อแบรนด์ / โลโก้</FieldLabel>
                  <input
                    className={inputCls}
                    value={selectedSection.brand}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'navbar' ? { ...s, brand: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={selectedSection.sticky}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'navbar' ? { ...s, sticky: e.target.checked } : s,
                      )
                    }
                    className="accent-indigo-600"
                  />
                  ติดขอบด้านบนเมื่อเลื่อนหน้า (Sticky)
                </label>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-600">เมนูนำทาง</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSection((s) =>
                          s.type === 'navbar'
                            ? {
                                ...s,
                                links: [...s.links, { id: createId('lnk'), label: 'เมนูใหม่' }],
                              }
                            : s,
                        )
                      }
                      className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50"
                    >
                      <Plus className="h-3 w-3" /> เพิ่มเมนู
                    </button>
                  </div>
                  {selectedSection.links.map((lnk, idx) => (
                    <LinkEditor
                      key={lnk.id}
                      title={`ลิงก์ #${idx + 1}`}
                      link={lnk}
                      pages={project.pages}
                      onJumpToPage={(pageId) => dispatch({ type: 'SELECT_PAGE', pageId })}
                      onChange={(next) =>
                        updateSection((s) =>
                          s.type === 'navbar'
                            ? { ...s, links: s.links.map((x) => (x.id === lnk.id ? next : x)) }
                            : s,
                        )
                      }
                      onRemove={() =>
                        updateSection((s) =>
                          s.type === 'navbar'
                            ? { ...s, links: s.links.filter((x) => x.id !== lnk.id) }
                            : s,
                        )
                      }
                    />
                  ))}
                </div>

                {selectedSection.cta ? (
                  <LinkEditor
                    title="ปุ่ม CTA ด้านขวา"
                    link={selectedSection.cta}
                    pages={project.pages}
                      onJumpToPage={(pageId) => dispatch({ type: 'SELECT_PAGE', pageId })}
                    onChange={(next) =>
                      updateSection((s) => (s.type === 'navbar' ? { ...s, cta: next } : s))
                    }
                    onRemove={() =>
                      updateSection((s) => (s.type === 'navbar' ? { ...s, cta: undefined } : s))
                    }
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      updateSection((s) =>
                        s.type === 'navbar'
                          ? { ...s, cta: { id: createId('lnk'), label: 'เริ่มต้นเลย' } }
                          : s,
                      )
                    }
                    className="w-full rounded-lg border border-dashed border-slate-300 py-2 text-xs font-semibold text-slate-600 hover:border-indigo-400 hover:text-indigo-600"
                  >
                    + เพิ่มปุ่ม CTA ใน Navbar
                  </button>
                )}
              </>
            )}

            {selectedSection.type === 'hero' && (
              <>
                <div>
                  <FieldLabel>ป้ายกำกับด้านบน (Eyebrow)</FieldLabel>
                  <input
                    className={inputCls}
                    value={selectedSection.eyebrow}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'hero' ? { ...s, eyebrow: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>หัวข้อหลัก (Heading)</FieldLabel>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={selectedSection.heading}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'hero' ? { ...s, heading: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>คำอธิบาย (Subheading)</FieldLabel>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={selectedSection.subheading}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'hero' ? { ...s, subheading: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <FieldLabel>การจัดวาง</FieldLabel>
                    <select
                      className={inputCls}
                      value={selectedSection.align}
                      onChange={(e) =>
                        updateSection((s) =>
                          s.type === 'hero'
                            ? { ...s, align: e.target.value as 'center' | 'left' }
                            : s,
                        )
                      }
                    >
                      <option value="center">กึ่งกลาง</option>
                      <option value="left">ชิดซ้าย</option>
                    </select>
                  </div>
                  <div>
                    <FieldLabel>พื้นหลัง</FieldLabel>
                    <select
                      className={inputCls}
                      value={selectedSection.backgroundStyle}
                      onChange={(e) =>
                        updateSection((s) =>
                          s.type === 'hero'
                            ? {
                                ...s,
                                backgroundStyle: e.target.value as
                                  | 'default'
                                  | 'subtle'
                                  | 'gradient',
                              }
                            : s,
                        )
                      }
                    >
                      <option value="gradient">ไล่เฉดสี (Gradient)</option>
                      <option value="subtle">พื้นผิวอ่อน (Surface)</option>
                      <option value="default">พื้นหลังปกติ</option>
                    </select>
                  </div>
                </div>
                <LinkEditor
                  title="ปุ่มหลัก (Primary CTA)"
                  link={selectedSection.primaryCta}
                  pages={project.pages}
                      onJumpToPage={(pageId) => dispatch({ type: 'SELECT_PAGE', pageId })}
                  onChange={(next) =>
                    updateSection((s) => (s.type === 'hero' ? { ...s, primaryCta: next } : s))
                  }
                />
                {selectedSection.secondaryCta ? (
                  <LinkEditor
                    title="ปุ่มรอง (Secondary CTA)"
                    link={selectedSection.secondaryCta}
                    pages={project.pages}
                      onJumpToPage={(pageId) => dispatch({ type: 'SELECT_PAGE', pageId })}
                    onChange={(next) =>
                      updateSection((s) => (s.type === 'hero' ? { ...s, secondaryCta: next } : s))
                    }
                    onRemove={() =>
                      updateSection((s) =>
                        s.type === 'hero' ? { ...s, secondaryCta: undefined } : s,
                      )
                    }
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      updateSection((s) =>
                        s.type === 'hero'
                          ? { ...s, secondaryCta: { id: createId('lnk'), label: 'ดูเพิ่มเติม' } }
                          : s,
                      )
                    }
                    className="w-full rounded-lg border border-dashed border-slate-300 py-2 text-xs font-semibold text-slate-600 hover:border-indigo-400 hover:text-indigo-600"
                  >
                    + เพิ่มปุ่มรอง
                  </button>
                )}
              </>
            )}

            {selectedSection.type === 'features' && (
              <>
                <div>
                  <FieldLabel>หัวข้อ</FieldLabel>
                  <input
                    className={inputCls}
                    value={selectedSection.heading}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'features' ? { ...s, heading: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>คำอธิบาย</FieldLabel>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={selectedSection.subheading}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'features' ? { ...s, subheading: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>จำนวนคอลัมน์</FieldLabel>
                  <select
                    className={inputCls}
                    value={selectedSection.columns}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'features'
                          ? { ...s, columns: Number(e.target.value) as 2 | 3 }
                          : s,
                      )
                    }
                  >
                    <option value={2}>2 คอลัมน์</option>
                    <option value={3}>3 คอลัมน์</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-600">รายการจุดเด่น</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSection((s) =>
                          s.type === 'features'
                            ? {
                                ...s,
                                items: [
                                  ...s.items,
                                  {
                                    id: createId('ft'),
                                    icon: '✨',
                                    title: 'จุดเด่นใหม่',
                                    description: 'คำอธิบายจุดเด่น...',
                                  },
                                ],
                              }
                            : s,
                        )
                      }
                      className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50"
                    >
                      <Plus className="h-3 w-3" /> เพิ่ม
                    </button>
                  </div>
                  {selectedSection.items.map((item) => (
                    <div
                      key={item.id}
                      className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                    >
                      <div className="flex gap-1.5">
                        <input
                          className="w-12 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-xs"
                          value={item.icon}
                          onChange={(e) =>
                            updateSection((s) =>
                              s.type === 'features'
                                ? {
                                    ...s,
                                    items: s.items.map((x) =>
                                      x.id === item.id ? { ...x, icon: e.target.value } : x,
                                    ),
                                  }
                                : s,
                            )
                          }
                        />
                        <input
                          className={inputCls}
                          value={item.title}
                          onChange={(e) =>
                            updateSection((s) =>
                              s.type === 'features'
                                ? {
                                    ...s,
                                    items: s.items.map((x) =>
                                      x.id === item.id ? { ...x, title: e.target.value } : x,
                                    ),
                                  }
                                : s,
                            )
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSection((s) =>
                              s.type === 'features'
                                ? { ...s, items: s.items.filter((x) => x.id !== item.id) }
                                : s,
                            )
                          }
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        className={inputCls}
                        value={item.description}
                        onChange={(e) =>
                          updateSection((s) =>
                            s.type === 'features'
                              ? {
                                  ...s,
                                  items: s.items.map((x) =>
                                    x.id === item.id ? { ...x, description: e.target.value } : x,
                                  ),
                                }
                              : s,
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            {selectedSection.type === 'content' && (
              <>
                <div>
                  <FieldLabel>Eyebrow</FieldLabel>
                  <input
                    className={inputCls}
                    value={selectedSection.eyebrow}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'content' ? { ...s, eyebrow: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>หัวข้อ</FieldLabel>
                  <input
                    className={inputCls}
                    value={selectedSection.heading}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'content' ? { ...s, heading: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>เนื้อหา</FieldLabel>
                  <textarea
                    rows={4}
                    className={inputCls}
                    value={selectedSection.body}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'content' ? { ...s, body: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>URL รูปภาพ (เว้นว่างเพื่อใช้ Placeholder)</FieldLabel>
                  <input
                    className={inputCls}
                    placeholder="https://images.unsplash.com/..."
                    value={selectedSection.imageUrl}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'content' ? { ...s, imageUrl: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>ตำแหน่งรูปภาพ</FieldLabel>
                  <select
                    className={inputCls}
                    value={selectedSection.imageSide}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'content'
                          ? { ...s, imageSide: e.target.value as 'left' | 'right' }
                          : s,
                      )
                    }
                  >
                    <option value="right">ด้านขวา</option>
                    <option value="left">ด้านซ้าย</option>
                  </select>
                </div>
                {selectedSection.cta ? (
                  <LinkEditor
                    title="ปุ่ม CTA"
                    link={selectedSection.cta}
                    pages={project.pages}
                      onJumpToPage={(pageId) => dispatch({ type: 'SELECT_PAGE', pageId })}
                    onChange={(next) =>
                      updateSection((s) => (s.type === 'content' ? { ...s, cta: next } : s))
                    }
                    onRemove={() =>
                      updateSection((s) => (s.type === 'content' ? { ...s, cta: undefined } : s))
                    }
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      updateSection((s) =>
                        s.type === 'content'
                          ? { ...s, cta: { id: createId('lnk'), label: 'ดูเพิ่มเติม' } }
                          : s,
                      )
                    }
                    className="w-full rounded-lg border border-dashed border-slate-300 py-2 text-xs font-semibold text-slate-600 hover:border-indigo-400 hover:text-indigo-600"
                  >
                    + เพิ่มปุ่ม CTA
                  </button>
                )}
              </>
            )}

            {selectedSection.type === 'pricing' && (
              <>
                <div>
                  <FieldLabel>หัวข้อ</FieldLabel>
                  <input
                    className={inputCls}
                    value={selectedSection.heading}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'pricing' ? { ...s, heading: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>คำอธิบาย</FieldLabel>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={selectedSection.subheading}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'pricing' ? { ...s, subheading: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div className="space-y-3">
                  {selectedSection.tiers.map((tier) => (
                    <div
                      key={tier.id}
                      className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/60 p-2.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">{tier.name}</span>
                        <label className="flex items-center gap-1 text-[10px] font-semibold text-indigo-700">
                          <input
                            type="checkbox"
                            checked={tier.highlighted}
                            onChange={(e) =>
                              updateSection((s) =>
                                s.type === 'pricing'
                                  ? {
                                      ...s,
                                      tiers: s.tiers.map((t) =>
                                        t.id === tier.id
                                          ? { ...t, highlighted: e.target.checked }
                                          : t,
                                      ),
                                    }
                                  : s,
                              )
                            }
                            className="accent-indigo-600"
                          />
                          แนะนำ
                        </label>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          className={inputCls}
                          value={tier.name}
                          onChange={(e) =>
                            updateSection((s) =>
                              s.type === 'pricing'
                                ? {
                                    ...s,
                                    tiers: s.tiers.map((t) =>
                                      t.id === tier.id ? { ...t, name: e.target.value } : t,
                                    ),
                                  }
                                : s,
                            )
                          }
                        />
                        <input
                          className={inputCls}
                          value={tier.price}
                          onChange={(e) =>
                            updateSection((s) =>
                              s.type === 'pricing'
                                ? {
                                    ...s,
                                    tiers: s.tiers.map((t) =>
                                      t.id === tier.id ? { ...t, price: e.target.value } : t,
                                    ),
                                  }
                                : s,
                            )
                          }
                        />
                        <input
                          className={inputCls}
                          value={tier.period}
                          onChange={(e) =>
                            updateSection((s) =>
                              s.type === 'pricing'
                                ? {
                                    ...s,
                                    tiers: s.tiers.map((t) =>
                                      t.id === tier.id ? { ...t, period: e.target.value } : t,
                                    ),
                                  }
                                : s,
                            )
                          }
                        />
                      </div>
                      <div>
                        <FieldLabel>รายการฟีเจอร์ (1 บรรทัดต่อ 1 ข้อ)</FieldLabel>
                        <textarea
                          rows={3}
                          className={inputCls}
                          value={tier.features.join('\n')}
                          onChange={(e) =>
                            updateSection((s) =>
                              s.type === 'pricing'
                                ? {
                                    ...s,
                                    tiers: s.tiers.map((t) =>
                                      t.id === tier.id
                                        ? {
                                            ...t,
                                            features: e.target.value
                                              .split('\n')
                                              .map((line) => line.trim())
                                              .filter(Boolean),
                                          }
                                        : t,
                                    ),
                                  }
                                : s,
                            )
                          }
                        />
                      </div>
                      <LinkEditor
                        title="ปุ่มแพ็กเกจ"
                        link={tier.cta}
                        pages={project.pages}
                      onJumpToPage={(pageId) => dispatch({ type: 'SELECT_PAGE', pageId })}
                        onChange={(next) =>
                          updateSection((s) =>
                            s.type === 'pricing'
                              ? {
                                  ...s,
                                  tiers: s.tiers.map((t) =>
                                    t.id === tier.id ? { ...t, cta: next } : t,
                                  ),
                                }
                              : s,
                          )
                        }
                      />
                    </div>
                  ))}
                </div>
              </>
            )}

            {selectedSection.type === 'cta' && (
              <>
                <div>
                  <FieldLabel>หัวข้อ</FieldLabel>
                  <input
                    className={inputCls}
                    value={selectedSection.heading}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'cta' ? { ...s, heading: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>คำอธิบาย</FieldLabel>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={selectedSection.subheading}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'cta' ? { ...s, subheading: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>สไตล์พื้นหลัง</FieldLabel>
                  <select
                    className={inputCls}
                    value={selectedSection.style}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'cta'
                          ? { ...s, style: e.target.value as 'primary' | 'surface' | 'dark' }
                          : s,
                      )
                    }
                  >
                    <option value="primary">ไล่สีหลัก (Primary Gradient)</option>
                    <option value="surface">พื้นผิวอ่อน (Surface)</option>
                    <option value="dark">เข้ม (Dark)</option>
                  </select>
                </div>
                <LinkEditor
                  title="ปุ่ม CTA"
                  link={selectedSection.cta}
                  pages={project.pages}
                      onJumpToPage={(pageId) => dispatch({ type: 'SELECT_PAGE', pageId })}
                  onChange={(next) =>
                    updateSection((s) => (s.type === 'cta' ? { ...s, cta: next } : s))
                  }
                />
              </>
            )}

            {selectedSection.type === 'form' && (
              <>
                <div>
                  <FieldLabel>หัวข้อฟอร์ม</FieldLabel>
                  <input
                    className={inputCls}
                    value={selectedSection.heading}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'form' ? { ...s, heading: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>คำอธิบาย</FieldLabel>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={selectedSection.subheading}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'form' ? { ...s, subheading: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>ข้อความปุ่มส่งฟอร์ม</FieldLabel>
                  <input
                    className={inputCls}
                    value={selectedSection.submitLabel}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'form' ? { ...s, submitLabel: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>ส่งฟอร์มแล้วไปหน้า (ซิงค์กับเส้นสีแดง)</FieldLabel>
                  <select
                    className={inputCls}
                    value={selectedSection.submitTargetPageId ?? ''}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'form'
                          ? { ...s, submitTargetPageId: e.target.value || undefined }
                          : s,
                      )
                    }
                  >
                    <option value="">-- ไม่เปลี่ยนหน้า --</option>
                    {project.pages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.isHome ? 'index.html' : `${p.slug}.html`})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-600">ช่องกรอกข้อมูล</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSection((s) =>
                          s.type === 'form'
                            ? {
                                ...s,
                                fields: [
                                  ...s.fields,
                                  {
                                    id: createId('fld'),
                                    label: 'หัวข้อใหม่',
                                    name: `field_${s.fields.length + 1}`,
                                    type: 'text',
                                    placeholder: 'กรอกข้อมูล...',
                                    required: false,
                                  },
                                ],
                              }
                            : s,
                        )
                      }
                      className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50"
                    >
                      <Plus className="h-3 w-3" /> เพิ่มช่อง
                    </button>
                  </div>
                  {selectedSection.fields.map((field) => (
                    <div
                      key={field.id}
                      className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <input
                          className={inputCls}
                          value={field.label}
                          onChange={(e) =>
                            updateSection((s) =>
                              s.type === 'form'
                                ? {
                                    ...s,
                                    fields: s.fields.map((f) =>
                                      f.id === field.id ? { ...f, label: e.target.value } : f,
                                    ),
                                  }
                                : s,
                            )
                          }
                        />
                        <select
                          className="rounded-lg border border-slate-200 bg-white px-1.5 py-1.5 text-[11px]"
                          value={field.type}
                          onChange={(e) =>
                            updateSection((s) =>
                              s.type === 'form'
                                ? {
                                    ...s,
                                    fields: s.fields.map((f) =>
                                      f.id === field.id
                                        ? {
                                            ...f,
                                            type: e.target.value as
                                              | 'text'
                                              | 'email'
                                              | 'tel'
                                              | 'textarea',
                                          }
                                        : f,
                                    ),
                                  }
                                : s,
                            )
                          }
                        >
                          <option value="text">Text</option>
                          <option value="email">Email</option>
                          <option value="tel">Tel</option>
                          <option value="textarea">Textarea</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            updateSection((s) =>
                              s.type === 'form'
                                ? { ...s, fields: s.fields.filter((f) => f.id !== field.id) }
                                : s,
                            )
                          }
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <label className="flex items-center gap-1.5 text-[10px] text-slate-600">
                        <input
                          type="checkbox"
                          checked={field.required}
                          onChange={(e) =>
                            updateSection((s) =>
                              s.type === 'form'
                                ? {
                                    ...s,
                                    fields: s.fields.map((f) =>
                                      f.id === field.id ? { ...f, required: e.target.checked } : f,
                                    ),
                                  }
                                : s,
                            )
                          }
                          className="accent-indigo-600"
                        />
                        บังคับกรอก (required)
                      </label>
                    </div>
                  ))}
                </div>
              </>
            )}

            {selectedSection.type === 'footer' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    dispatch({
                      type: 'SYNC_GLOBAL_FOOTER',
                      sourcePageId: selectedPage.id,
                      sectionId: selectedSection.id,
                    });
                    window.alert(`ซิงค์ Footer ไปครบทั้ง ${project.pages.length} หน้าเรียบร้อยแล้ว!`);
                  }}
                  className="w-full rounded-xl border border-indigo-200 bg-indigo-50 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
                >
                  🔗 ใช้ Footer นี้กับทุกหน้า (Global Sync)
                </button>
                <div>
                  <FieldLabel>ชื่อแบรนด์</FieldLabel>
                  <input
                    className={inputCls}
                    value={selectedSection.brand}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'footer' ? { ...s, brand: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>คำอธิบาย</FieldLabel>
                  <textarea
                    rows={2}
                    className={inputCls}
                    value={selectedSection.description}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'footer' ? { ...s, description: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div>
                  <FieldLabel>ข้อความลิขสิทธิ์</FieldLabel>
                  <input
                    className={inputCls}
                    value={selectedSection.copyright}
                    onChange={(e) =>
                      updateSection((s) =>
                        s.type === 'footer' ? { ...s, copyright: e.target.value } : s,
                      )
                    }
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-600">ลิงก์ส่วนท้าย</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSection((s) =>
                          s.type === 'footer'
                            ? {
                                ...s,
                                links: [...s.links, { id: createId('lnk'), label: 'ลิงก์ใหม่' }],
                              }
                            : s,
                        )
                      }
                      className="flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50"
                    >
                      <Plus className="h-3 w-3" /> เพิ่ม
                    </button>
                  </div>
                  {selectedSection.links.map((lnk, idx) => (
                    <LinkEditor
                      key={lnk.id}
                      title={`ลิงก์ #${idx + 1}`}
                      link={lnk}
                      pages={project.pages}
                      onJumpToPage={(pageId) => dispatch({ type: 'SELECT_PAGE', pageId })}
                      onChange={(next) =>
                        updateSection((s) =>
                          s.type === 'footer'
                            ? { ...s, links: s.links.map((x) => (x.id === lnk.id ? next : x)) }
                            : s,
                        )
                      }
                      onRemove={() =>
                        updateSection((s) =>
                          s.type === 'footer'
                            ? { ...s, links: s.links.filter((x) => x.id !== lnk.id) }
                            : s,
                        )
                      }
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
