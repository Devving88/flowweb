import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  CreditCard,
  FilePlus2,
  GripVertical,
  Home,
  LayoutGrid,
  Megaphone,
  MessageSquare,
  Paintbrush,
  PanelBottom,
  PanelTop,
  Plus,
  Sparkles,
  SplitSquareHorizontal,
  Trash2,
} from 'lucide-react';
import { BLOCK_CATALOG } from '../../data/blockCatalog';
import { useProjectStore } from '../../store/useProjectStore';
import type { SectionType } from '../../types/schema';
import { ContextMenu, type ContextMenuItem } from '../ui/ContextMenu';

const BLOCK_ICONS: Record<SectionType, typeof PanelTop> = {
  navbar: PanelTop,
  hero: Sparkles,
  features: LayoutGrid,
  content: SplitSquareHorizontal,
  pricing: CreditCard,
  cta: Megaphone,
  form: MessageSquare,
  footer: PanelBottom,
};

const SECTION_LABELS: Record<SectionType, string> = {
  navbar: 'Navbar',
  hero: 'Hero',
  features: 'Features',
  content: 'Split Content',
  pricing: 'Pricing',
  cta: 'CTA Banner',
  form: 'Form',
  footer: 'Footer',
};

interface BlockPaletteProps {
  onOpenStudio?: (pageId?: string, layerId?: string) => void;
  onSelectSection?: () => void;
}

export function BlockPalette({ onOpenStudio, onSelectSection }: BlockPaletteProps) {
  const { project, selectedPage, selectedSection, dispatch } = useProjectStore();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    items: ContextMenuItem[];
  } | null>(null);

  if (!selectedPage) return null;

  const handleDrop = (targetIndex: number) => {
    if (dragIndex !== null && dragIndex !== targetIndex) {
      dispatch({
        type: 'REORDER_SECTIONS',
        pageId: selectedPage.id,
        fromIndex: dragIndex,
        toIndex: targetIndex,
      });
    }
    setDragIndex(null);
    setOverIndex(null);
  };

  return (
    <aside className="studio-scroll flex h-full w-72 shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-white">
      {/* Pages Quick Switcher */}
      <div className="border-b border-slate-200 p-3">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            หน้าเว็บ ({project.pages.length})
          </h2>
          <button
            type="button"
            title="เพิ่มหน้าใหม่"
            onClick={() => dispatch({ type: 'ADD_PAGE', template: 'landing' })}
            className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            เพิ่ม
          </button>
        </div>
        <div className="space-y-1">
          {project.pages.map((page) => {
            const active = page.id === selectedPage.id;
            return (
              <button
                key={page.id}
                type="button"
                onClick={() => dispatch({ type: 'SELECT_PAGE', pageId: page.id })}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setContextMenu({
                    x: e.clientX,
                    y: e.clientY,
                    items: [
                      { id: 'hdr', header: page.name },
                      ...(onOpenStudio
                        ? [
                            {
                              id: 'studio',
                              label: 'เปิดในสตูดิโออิสระ',
                              icon: <Paintbrush className="h-3.5 w-3.5" />,
                              onSelect: () => onOpenStudio(page.id),
                            },
                          ]
                        : []),
                      {
                        id: 'dup',
                        label: 'ทำสำเนาหน้านี้',
                        icon: <Copy className="h-3.5 w-3.5" />,
                        onSelect: () => dispatch({ type: 'DUPLICATE_PAGE', pageId: page.id }),
                      },
                      {
                        id: 'home',
                        label: 'ตั้งเป็นหน้าแรก (index.html)',
                        icon: <Home className="h-3.5 w-3.5" />,
                        disabled: page.isHome,
                        onSelect: () => dispatch({ type: 'SET_HOME_PAGE', pageId: page.id }),
                      },
                      { id: 'div', divider: true },
                      {
                        id: 'del',
                        label: 'ลบหน้านี้',
                        icon: <Trash2 className="h-3.5 w-3.5" />,
                        danger: true,
                        disabled: project.pages.length <= 1,
                        onSelect: () => {
                          if (window.confirm(`ต้องการลบหน้า "${page.name}" หรือไม่?`)) {
                            dispatch({ type: 'DELETE_PAGE', pageId: page.id });
                          }
                        },
                      },
                    ],
                  });
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[13.5px] font-medium transition ${
                  active
                    ? 'bg-indigo-100 font-bold text-indigo-800'
                    : 'text-slate-800 hover:bg-slate-100'
                }`}
              >
                <span className="flex min-w-0 items-center gap-1.5 truncate">
                  {page.isHome && <Home className="h-3 w-3 shrink-0 text-indigo-500" />}
                  <span className="truncate">{page.name}</span>
                </span>
                <span className="ml-2 shrink-0 text-[10px] text-slate-400">
                  {page.sections.length}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Layers (Drag & Drop Reorder) */}
      <div className="border-b border-slate-200 p-3">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
            ลำดับ Section (ลากสลับได้)
          </h2>
        </div>
        <div className="space-y-1">
          {selectedPage.sections.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 px-3 py-4 text-center text-[11px] text-slate-400">
              กดเพิ่มบล็อกด้านล่างได้เลย
            </div>
          ) : (
            selectedPage.sections.map((section, index) => {
              const active = selectedSection?.id === section.id;
              const isOver = overIndex === index && dragIndex !== index;
              const Icon = BLOCK_ICONS[section.type];
              return (
                <div
                  key={section.id}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOverIndex(index);
                  }}
                  onDragLeave={() => setOverIndex(null)}
                  onDrop={() => handleDrop(index)}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setOverIndex(null);
                  }}
                  onClick={() => {
                    dispatch({ type: 'SELECT_SECTION', sectionId: section.id });
                    onSelectSection?.();
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    dispatch({ type: 'SELECT_SECTION', sectionId: section.id });
                    onSelectSection?.();
                    setContextMenu({
                      x: e.clientX,
                      y: e.clientY,
                      items: [
                        { id: 'hdr', header: `Section: ${SECTION_LABELS[section.type]}` },
                        {
                          id: 'up',
                          label: 'เลื่อนขึ้น',
                          icon: <ArrowUp className="h-3.5 w-3.5" />,
                          disabled: index <= 0,
                          onSelect: () =>
                            dispatch({
                              type: 'REORDER_SECTIONS',
                              pageId: selectedPage.id,
                              fromIndex: index,
                              toIndex: index - 1,
                            }),
                        },
                        {
                          id: 'down',
                          label: 'เลื่อนลง',
                          icon: <ArrowDown className="h-3.5 w-3.5" />,
                          disabled: index >= selectedPage.sections.length - 1,
                          onSelect: () =>
                            dispatch({
                              type: 'REORDER_SECTIONS',
                              pageId: selectedPage.id,
                              fromIndex: index,
                              toIndex: index + 1,
                            }),
                        },
                        {
                          id: 'dup',
                          label: 'ทำสำเนา Section',
                          icon: <Copy className="h-3.5 w-3.5" />,
                          onSelect: () =>
                            dispatch({
                              type: 'DUPLICATE_SECTION',
                              pageId: selectedPage.id,
                              sectionId: section.id,
                            }),
                        },
                        ...(onOpenStudio
                          ? [
                              {
                                id: 'open-studio',
                                label: 'เปิดหน้านี้ในสตูดิโออิสระ',
                                icon: <Paintbrush className="h-3.5 w-3.5" />,
                                onSelect: () => onOpenStudio(selectedPage.id),
                              },
                            ]
                          : []),
                        { id: 'div-add', divider: true },
                        { id: 'hdr-add', header: 'แทรกด้านล่าง' },
                        ...(['hero', 'features', 'pricing', 'cta', 'form'] as const).map((t) => ({
                          id: `ins-${t}`,
                          label: `+ ${SECTION_LABELS[t]}`,
                          onSelect: () =>
                            dispatch({
                              type: 'ADD_SECTION',
                              pageId: selectedPage.id,
                              sectionType: t,
                              index: index + 1,
                            }),
                        })),
                        { id: 'div-del', divider: true },
                        {
                          id: 'del',
                          label: 'ลบ Section นี้',
                          icon: <Trash2 className="h-3.5 w-3.5" />,
                          danger: true,
                          onSelect: () =>
                            dispatch({
                              type: 'DELETE_SECTION',
                              pageId: selectedPage.id,
                              sectionId: section.id,
                            }),
                        },
                      ],
                    });
                  }}
                  className={`group flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 text-[13.5px] transition ${
                    isOver
                      ? 'border-indigo-400 bg-indigo-50'
                      : active
                        ? 'border-indigo-400 bg-indigo-50 font-bold text-indigo-900'
                        : 'border-transparent bg-slate-50 font-medium text-slate-800 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-1.5">
                    <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-slate-400" />
                    <Icon className="h-3.5 w-3.5 shrink-0 opacity-75" />
                    <span className="truncate font-medium">{SECTION_LABELS[section.type]}</span>
                  </div>
                  <button
                    type="button"
                    title="ลบ Section"
                    onClick={(e) => {
                      e.stopPropagation();
                      dispatch({
                        type: 'DELETE_SECTION',
                        pageId: selectedPage.id,
                        sectionId: section.id,
                      });
                    }}
                    className="rounded p-0.5 text-slate-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Add Block Palette */}
      <div className="p-3">
        <h2 className="mb-2 text-xs font-bold tracking-wider text-slate-500 uppercase">
          เพิ่มบล็อก (Section)
        </h2>
        <div className="grid grid-cols-1 gap-1.5">
          {onOpenStudio && (
            <button
              type="button"
              onClick={() => onOpenStudio(selectedPage.id)}
              className="group mb-1 flex items-center gap-2.5 rounded-xl border border-violet-300 bg-gradient-to-r from-violet-50 to-indigo-50 p-2.5 text-left transition hover:border-violet-500 hover:from-violet-100 hover:to-indigo-100"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-xs">
                <Paintbrush className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-bold text-violet-950">สตูดิโออิสระ (3D / PS)</div>
                <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-violet-700">
                  {selectedPage.canvas?.enabled
                    ? `แก้ไข Artboard (${selectedPage.canvas.layers.filter((l) => l.visible).length} Layers)`
                    : 'กดเพื่อสร้าง/ตกแต่งแบบอิสระ'}
                </p>
              </div>
            </button>
          )}
          {BLOCK_CATALOG.map((block) => {
            const Icon = BLOCK_ICONS[block.type];
            return (
              <button
                key={block.type}
                type="button"
                onClick={() =>
                  dispatch({
                    type: 'ADD_SECTION',
                    pageId: selectedPage.id,
                    sectionType: block.type,
                  })
                }
                className="group flex items-start gap-2.5 rounded-xl border border-slate-200 bg-white p-2 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition group-hover:bg-indigo-100 group-hover:text-indigo-700">
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-[13px] font-semibold text-slate-800">
                    <span>{block.label}</span>
                    <Plus className="h-3.5 w-3.5 text-slate-400 group-hover:text-indigo-600" />
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[11.5px] text-slate-500">
                    {block.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={contextMenu.items}
          onClose={() => setContextMenu(null)}
        />
      )}
    </aside>
  );
}
