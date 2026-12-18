import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { Globe, Home, Pencil, Trash2 } from 'lucide-react';
import { getPageFilename } from '../../lib/slug';
import { extractPageLinkAnchors, type PageData, type Section } from '../../types/schema';

export interface PageNodeData extends Record<string, unknown> {
  page: PageData;
  isSelected: boolean;
  canDelete: boolean;
  targetNameMap: Record<string, string>;
  onEditPage: (pageId: string) => void;
  onDeletePage: (pageId: string) => void;
}

export type FlowPageNode = Node<PageNodeData, 'pageNode'>;

function getPageAccent(page: PageData): {
  bar: string;
  badgeBg: string;
  badgeText: string;
  ring: string;
  dot: string;
} {
  if (page.isHome) {
    return {
      bar: 'from-indigo-600 via-indigo-500 to-cyan-500',
      badgeBg: 'bg-indigo-600',
      badgeText: 'text-white',
      ring: 'border-indigo-500 ring-indigo-500/20',
      dot: 'bg-indigo-500',
    };
  }
  const hasForm = page.sections.some((s) => s.type === 'form');
  const hasPricing = page.sections.some((s) => s.type === 'pricing');
  const isThankYou = /thank|ขอบคุณ/i.test(`${page.slug} ${page.name}`);

  if (hasForm) {
    return {
      bar: 'from-rose-500 to-pink-500',
      badgeBg: 'bg-rose-100',
      badgeText: 'text-rose-700',
      ring: 'border-rose-400 ring-rose-500/20',
      dot: 'bg-rose-500',
    };
  }
  if (hasPricing) {
    return {
      bar: 'from-amber-500 to-orange-500',
      badgeBg: 'bg-amber-100',
      badgeText: 'text-amber-800',
      ring: 'border-amber-400 ring-amber-500/20',
      dot: 'bg-amber-500',
    };
  }
  if (isThankYou) {
    return {
      bar: 'from-emerald-500 to-teal-500',
      badgeBg: 'bg-emerald-100',
      badgeText: 'text-emerald-800',
      ring: 'border-emerald-400 ring-emerald-500/20',
      dot: 'bg-emerald-500',
    };
  }
  return {
    bar: 'from-sky-500 to-indigo-500',
    badgeBg: 'bg-sky-100',
    badgeText: 'text-sky-800',
    ring: 'border-sky-400 ring-sky-500/20',
    dot: 'bg-sky-500',
  };
}

function MiniSectionWireframe({ section }: { section: Section }) {
  switch (section.type) {
    case 'navbar':
      return (
        <div className="flex items-center justify-between rounded bg-slate-100 px-2 py-1">
          <span className="h-1.5 w-8 rounded-full bg-slate-500" />
          <div className="flex items-center gap-1">
            <span className="h-1 w-4 rounded-full bg-slate-300" />
            <span className="h-1 w-4 rounded-full bg-slate-300" />
            <span className="h-2 w-6 rounded-full bg-indigo-500" />
          </div>
        </div>
      );
    case 'hero':
      return (
        <div className="flex flex-col items-center gap-1 rounded-md bg-gradient-to-br from-indigo-50 via-white to-cyan-50 px-3 py-2.5 ring-1 ring-indigo-100">
          <span className="h-1 w-8 rounded-full bg-indigo-300" />
          <span className="h-2 w-28 rounded-full bg-slate-700" />
          <span className="h-1.5 w-20 rounded-full bg-slate-300" />
          <div className="mt-1 flex gap-1">
            <span className="h-2.5 w-10 rounded-full bg-indigo-500" />
            <span className="h-2.5 w-8 rounded-full bg-white ring-1 ring-slate-300" />
          </div>
        </div>
      );
    case 'features':
      return (
        <div className="grid grid-cols-3 gap-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-1 rounded bg-cyan-50/80 p-1.5 ring-1 ring-cyan-100">
              <span className="block h-2 w-2 rounded bg-cyan-400" />
              <span className="block h-1 w-full rounded-full bg-slate-400" />
              <span className="block h-1 w-2/3 rounded-full bg-slate-300" />
            </div>
          ))}
        </div>
      );
    case 'content':
      return (
        <div className="grid grid-cols-2 items-center gap-1.5 rounded bg-emerald-50/60 p-1.5 ring-1 ring-emerald-100">
          <div className="space-y-1">
            <span className="block h-1.5 w-3/4 rounded-full bg-slate-600" />
            <span className="block h-1 w-full rounded-full bg-slate-300" />
            <span className="block h-1 w-5/6 rounded-full bg-slate-300" />
          </div>
          <div className="h-7 rounded bg-gradient-to-br from-emerald-200 to-cyan-200" />
        </div>
      );
    case 'pricing':
      return (
        <div className="grid grid-cols-3 gap-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`space-y-1 rounded p-1.5 ring-1 ${
                i === 1
                  ? 'bg-amber-50 ring-amber-400'
                  : 'bg-slate-50 ring-slate-200'
              }`}
            >
              <span className="block h-1.5 w-2/3 rounded-full bg-slate-500" />
              <span className="block h-2 w-1/2 rounded-full bg-amber-500" />
              <span className="block h-1 w-full rounded-full bg-slate-300" />
              <span className="block h-2 w-full rounded-full bg-indigo-500/80" />
            </div>
          ))}
        </div>
      );
    case 'cta':
      return (
        <div className="flex flex-col items-center gap-1 rounded-md bg-gradient-to-r from-indigo-500 to-cyan-500 px-3 py-2">
          <span className="h-1.5 w-20 rounded-full bg-white/90" />
          <span className="h-2 w-9 rounded-full bg-white" />
        </div>
      );
    case 'form':
      return (
        <div className="space-y-1 rounded-md bg-rose-50/70 p-2 ring-1 ring-rose-100">
          <span className="block h-2 w-full rounded bg-white ring-1 ring-rose-200" />
          <span className="block h-2 w-full rounded bg-white ring-1 ring-rose-200" />
          <span className="block h-3.5 w-full rounded bg-white ring-1 ring-rose-200" />
          <span className="block h-2.5 w-full rounded-full bg-rose-500" />
        </div>
      );
    case 'footer':
      return (
        <div className="flex items-center justify-between rounded bg-slate-200/70 px-2 py-1">
          <span className="h-1 w-10 rounded-full bg-slate-500" />
          <span className="h-1 w-8 rounded-full bg-slate-400" />
        </div>
      );
  }
}

export function PageNodeCard({ data, selected }: NodeProps<FlowPageNode>) {
  const { page, isSelected, canDelete, targetNameMap, onEditPage, onDeletePage } = data;
  const active = isSelected || Boolean(selected);
  const filename = getPageFilename(page);
  const accent = getPageAccent(page);
  const anchors = extractPageLinkAnchors(page);
  const keyAnchors = anchors.filter((a) => a.kind !== 'link');

  return (
    <div
      className={`group relative w-[290px] overflow-hidden rounded-2xl border-2 bg-white text-left transition-all duration-150 ${
        active
          ? `${accent.ring} shadow-2xl shadow-indigo-900/15 ring-4`
          : 'border-slate-200/90 shadow-lg shadow-slate-900/6 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-xl'
      }`}
    >
      {/* Top gradient accent stripe */}
      <div className={`h-1.5 w-full bg-gradient-to-r ${accent.bar}`} />

      {/* Incoming / Outgoing clean flowchart handles */}
      <Handle
        type="target"
        position={Position.Left}
        id="page-in"
        className="!-left-[7px] !top-1/2 !h-3.5 !w-3.5 !-translate-y-1/2 !border-2 !border-white !bg-indigo-500 shadow-sm"
        title="จุดรับเส้นเชื่อม"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="page-out"
        className="!-right-[7px] !top-1/2 !h-3.5 !w-3.5 !-translate-y-1/2 !border-2 !border-white !bg-indigo-500 shadow-sm"
        title="จุดลากเส้นเชื่อมออก"
      />
      {/* Fallback anchors for navbar/footer/extra CTA handles so 'All' & 'CTA' modes never warn */}
      {anchors
        .filter(
          (a) => a.kind === 'link' || keyAnchors.slice(4).some((extra) => extra.handleId === a.handleId),
        )
        .map((a) => (
          <Handle
            key={`hidden-${a.handleId}`}
            type="source"
            position={Position.Right}
            id={a.handleId}
            style={{ top: '50%', right: -4, opacity: 0, pointerEvents: 'none' }}
          />
        ))}

      {/* Mini Browser Chrome Header */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/90 px-3 py-2">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-center gap-1 rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200/80">
          <Globe className="h-2.5 w-2.5 shrink-0 text-slate-400" />
          <span className="truncate">{filename}</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            title="แก้ไขหน้านี้"
            onClick={(e) => {
              e.stopPropagation();
              onEditPage(page.id);
            }}
            className="nodrag rounded-md p-1 text-slate-500 hover:bg-indigo-50 hover:text-indigo-700"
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
              className="nodrag rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Page Title */}
      <div className="flex items-center justify-between gap-2 px-3.5 pt-2.5 pb-1.5">
        <div className="flex min-w-0 items-center gap-2">
          {page.isHome ? (
            <span
              className={`inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${accent.badgeBg} ${accent.badgeText}`}
            >
              <Home className="h-2.5 w-2.5" />
              HOME
            </span>
          ) : (
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${accent.dot}`} />
          )}
          <h3 className="truncate text-[16px] font-extrabold text-slate-950">{page.name}</h3>
        </div>
        {page.canvas?.enabled && page.canvas.layers.length > 0 && (
          <span className="shrink-0 rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold text-white">
            3D/PS
          </span>
        )}
      </div>

      {/* Real Miniature Wireframe Preview */}
      <div className="px-3 pb-2.5">
        <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-white p-2 shadow-inner shadow-slate-900/[0.02]">
          {page.sections.length === 0 ? (
            <div className="py-5 text-center text-xs font-medium text-slate-400">
              หน้าว่าง — ดับเบิลคลิกเพื่อเพิ่มบล็อก
            </div>
          ) : (
            page.sections.slice(0, 6).map((section) => (
              <MiniSectionWireframe key={section.id} section={section} />
            ))
          )}
          {page.sections.length > 6 && (
            <div className="pt-0.5 text-center text-[10px] font-semibold text-slate-400">
              + อีก {page.sections.length - 6} Sections
            </div>
          )}
        </div>
      </div>

      {/* Compact Outgoing Link Handles (keeps cards gorgeous & neat) */}
      {keyAnchors.length > 0 && (
        <div className="border-t border-slate-100 bg-slate-50/60 px-3 py-2">
          <div className="space-y-1">
            {keyAnchors.slice(0, 4).map((anchor) => {
              const targetLabel = anchor.targetPageId ? targetNameMap[anchor.targetPageId] : undefined;
              const dotColor = anchor.kind === 'form' ? '!bg-rose-500' : '!bg-indigo-500';
              return (
                <div
                  key={anchor.handleId}
                  className="relative flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1 text-xs ring-1 ring-slate-200/70"
                >
                  <span className="truncate font-semibold text-slate-700">{anchor.label}</span>
                  <span
                    className={`shrink-0 truncate rounded px-1.5 py-0.5 text-[10.5px] font-bold ${
                      targetLabel ? 'bg-indigo-50 text-indigo-700' : 'text-slate-400'
                    }`}
                  >
                    {targetLabel ? `→ ${targetLabel}` : 'ยังไม่เชื่อม'}
                  </span>
                  <Handle
                    type="source"
                    position={Position.Right}
                    id={anchor.handleId}
                    className={`!-right-[16px] !top-1/2 !h-2.5 !w-2.5 !-translate-y-1/2 !border-2 !border-white ${dotColor}`}
                    title={`ลากเพื่อเชื่อม "${anchor.label}"`}
                  />
                </div>
              );
            })}
            {keyAnchors.length > 4 && (
              <div className="pt-0.5 text-center text-[10.5px] font-semibold text-slate-500">
                + อีก {keyAnchors.length - 4} ปุ่ม
              </div>
            )}
          </div>
        </div>
      )}

      {/* Subtle Bottom Action */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onEditPage(page.id);
        }}
        className="nodrag flex w-full items-center justify-center gap-1.5 border-t border-slate-100 bg-white py-2 text-xs font-bold text-indigo-600 transition hover:bg-indigo-50 hover:text-indigo-800"
      >
        <Pencil className="h-3.5 w-3.5" />
        เปิดแต่งหน้าเว็บ
      </button>
    </div>
  );
}
