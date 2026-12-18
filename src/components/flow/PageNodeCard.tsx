import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { FileCode2, Home, Pencil, Trash2 } from 'lucide-react';
import { getPageFilename } from '../../lib/slug';
import { extractPageLinkAnchors, type PageData, type SectionType } from '../../types/schema';

export interface PageNodeData extends Record<string, unknown> {
  page: PageData;
  isSelected: boolean;
  canDelete: boolean;
  targetNameMap: Record<string, string>;
  onEditPage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
}

export type FlowPageNode = Node<PageNodeData, 'pageNode'>;

const SECTION_BADGE_COLORS: Record<SectionType, string> = {
  navbar: 'bg-slate-200 text-slate-700',
  hero: 'bg-indigo-100 text-indigo-700',
  features: 'bg-cyan-100 text-cyan-700',
  content: 'bg-emerald-100 text-emerald-700',
  pricing: 'bg-amber-100 text-amber-700',
  cta: 'bg-violet-100 text-violet-700',
  form: 'bg-rose-100 text-rose-700',
  footer: 'bg-slate-200 text-slate-600',
};

const SECTION_SHORT_LABELS: Record<SectionType, string> = {
  navbar: 'Navbar',
  hero: 'Hero',
  features: 'Features',
  content: 'Content',
  pricing: 'Pricing',
  cta: 'CTA',
  form: 'Form',
  footer: 'Footer',
};

export function PageNodeCard({ data }: NodeProps<FlowPageNode>) {
  const { page, isSelected, canDelete, targetNameMap, onEditPage, onDeletePage } = data;
  const filename = getPageFilename(page);
  const anchors = extractPageLinkAnchors(page);

  return (
    <div
      className={`group relative w-[340px] rounded-2xl border-2 bg-white text-left transition ${
        isSelected
          ? 'border-indigo-500 shadow-lg shadow-indigo-500/15 ring-2 ring-indigo-500/20'
          : 'border-slate-200 shadow-md shadow-slate-900/5 hover:border-indigo-300'
      }`}
    >
      {/* Incoming connection handle */}
      <Handle
        type="target"
        position={Position.Left}
        id="page-in"
        className="!-left-2 !top-10 !h-3.5 !w-3.5 !border-2 !border-white !bg-indigo-500"
        title="ลากเส้นมาเชื่อมเข้าหน้านี้"
      />
      {/* Clean summary outgoing handle (used by Clean bundled mode) */}
      <Handle
        type="source"
        position={Position.Right}
        id="page-out"
        className="!-right-2 !top-10 !h-3.5 !w-3.5 !border-2 !border-white !bg-indigo-500"
        title="ลากออกจากหน้านี้"
      />

      {/* Header */}
      <div className="flex items-start justify-between gap-2 rounded-t-2xl border-b border-slate-100 bg-slate-50/90 px-3.5 py-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            {page.isHome && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                <Home className="h-2.5 w-2.5" />
                HOME
              </span>
            )}
            <h3 className="truncate text-[18px] font-extrabold text-slate-950">{page.name}</h3>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[13px] font-medium text-slate-600">
            <FileCode2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{filename}</span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            title="แก้ไขหน้านี้"
            onClick={(e) => {
              e.stopPropagation();
              onEditPage(page.id);
            }}
            className="nodrag rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          {canDelete && (
            <button
              type="button"
              title="ลบหน้านี้"
              onClick={(e) => {
                e.stopPropagation();
                onDeletePage(page.id);
              }}
              className="nodrag rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Section Wireframe Preview */}
      <div className="px-3.5 py-2.5">
        <div className="mb-2 text-xs font-bold tracking-wide text-slate-700 uppercase">
          โครงสร้างหน้า ({page.sections.length} Sections)
        </div>
        <div className="flex flex-wrap gap-1.5">
          {page.sections.length === 0 ? (
            <span className="text-sm text-slate-500">ยังไม่มี Section</span>
          ) : (
            page.sections.map((section) => (
              <span
                key={section.id}
                className={`rounded-md px-2.5 py-1 text-xs font-bold ${SECTION_BADGE_COLORS[section.type]}`}
              >
                {SECTION_SHORT_LABELS[section.type]}
              </span>
            ))
          )}
          {page.canvas?.enabled && page.canvas.layers.length > 0 && (
            <span className="rounded-md bg-slate-900 px-2.5 py-1 text-xs font-bold text-white">
              Studio ({page.canvas.layers.length})
            </span>
          )}
        </div>
      </div>

      {/* Outgoing interactive link handles */}
      {anchors.length > 0 && (
        <div className="border-t border-slate-200 px-3.5 py-3">
          <div className="mb-2 text-xs font-bold tracking-wide text-slate-700 uppercase">
            จุดเชื่อมลิงก์ (ลากจุดขวาไปหน้าอื่น)
          </div>
          <div className="space-y-1.5">
            {anchors.map((anchor) => {
              const targetLabel = anchor.targetPageId ? targetNameMap[anchor.targetPageId] : undefined;
              const dotColor =
                anchor.kind === 'form'
                  ? '!bg-rose-500'
                  : anchor.kind === 'cta'
                    ? '!bg-indigo-600'
                    : '!bg-slate-600';

              return (
                <div
                  key={anchor.handleId}
                  className="relative flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2 text-[13.5px]"
                >
                  <span className="truncate font-semibold text-slate-900">{anchor.label}</span>
                  <span
                    className={`shrink-0 truncate rounded-md px-2 py-0.5 text-xs font-bold ${
                      targetLabel
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {targetLabel ? `→ ${targetLabel}` : 'ยังไม่เชื่อม'}
                  </span>
                  <Handle
                    type="source"
                    position={Position.Right}
                    id={anchor.handleId}
                    className={`!-right-[20px] !top-1/2 !h-3.5 !w-3.5 !-translate-y-1/2 !border-2 !border-white ${dotColor}`}
                    title={`ลากเพื่อเชื่อม "${anchor.label}" ไปยังหน้าปลายทาง`}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Footer quick action */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onEditPage(page.id);
        }}
        className="nodrag flex w-full items-center justify-center gap-2 rounded-b-2xl border-t border-slate-200 bg-slate-50 py-3 text-sm font-bold text-indigo-700 transition hover:bg-indigo-50"
      >
        <Pencil className="h-4 w-4" />
        เปิดแต่งหน้าเว็บ
      </button>
    </div>
  );
}
