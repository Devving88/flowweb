import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FilePlus2,
  FolderOpen,
  LayoutTemplate,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { downloadProjectJson, parseProjectJson } from '../../lib/exportZip';
import { useProjectStore } from '../../store/useProjectStore';

interface ProjectsModalProps {
  onOpenAi: () => void;
  onClose: () => void;
}

function formatUpdatedAt(iso: string): string {
  try {
    return new Date(iso).toLocaleString('th-TH', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function ProjectsModal({ onOpenAi, onClose }: ProjectsModalProps) {
  const { activeProjectId, savedProjects, dispatch } = useProjectStore();
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingId) {
          setEditingId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editingId, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return savedProjects;
    return savedProjects.filter(
      (entry) =>
        entry.project.name.toLowerCase().includes(q) ||
        entry.project.pages.some((p) => p.name.toLowerCase().includes(q)),
    );
  }, [query, savedProjects]);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const loaded = parseProjectJson(raw);
      dispatch({ type: 'CREATE_PROJECT', project: loaded });
      onClose();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'ไม่สามารถนำเข้าไฟล์โปรเจกต์ได้');
    } finally {
      e.target.value = '';
    }
  };

  const commitRename = (projectId: string) => {
    const trimmed = draftName.trim();
    if (trimmed) {
      dispatch({ type: 'RENAME_SAVED_PROJECT', projectId, name: trimmed });
    }
    setEditingId(null);
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-sm">
              <FolderOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                เว็บไซต์ทั้งหมดของฉัน ({savedProjects.length})
              </h2>
              <p className="text-xs text-slate-500">
                สร้าง สลับ ทำสำเนา หรือลบหลายเว็บไซต์แยกกันได้ในเบราว์เซอร์เดียว
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Action Toolbar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-white px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'CREATE_PROJECT', starter: 'blank' });
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <FilePlus2 className="h-4 w-4" />
              สร้างเว็บเปล่าใหม่
            </button>
            <button
              type="button"
              onClick={() => {
                dispatch({ type: 'CREATE_PROJECT', starter: 'demo' });
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              <LayoutTemplate className="h-4 w-4" />
              สร้างจากตัวอย่าง
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAi();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-92"
            >
              <Sparkles className="h-4 w-4" />
              สร้างเว็บใหม่ด้วย AI
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              นำเข้า .json
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImport}
              className="hidden"
            />
          </div>

          {savedProjects.length > 2 && (
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาชื่อเว็บ..."
                className="w-48 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-2.5 pl-8 text-xs outline-none focus:border-indigo-400 focus:bg-white"
              />
            </div>
          )}
        </div>

        {/* Projects Grid */}
        <div className="studio-scroll flex-1 overflow-y-auto bg-slate-50/70 p-5">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
              ไม่พบเว็บไซต์ที่ตรงกับคำค้น "{query}"
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((entry) => {
                const isActive = entry.id === activeProjectId;
                const p = entry.project;
                const totalSections = p.pages.reduce((sum, pg) => sum + pg.sections.length, 0);
                const totalLayers = p.pages.reduce(
                  (sum, pg) => sum + (pg.canvas?.layers.length ?? 0),
                  0,
                );
                const isEditing = editingId === entry.id;

                return (
                  <div
                    key={entry.id}
                    className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-xs transition ${
                      isActive
                        ? 'border-indigo-500 ring-2 ring-indigo-100'
                        : 'border-slate-200 hover:border-indigo-300 hover:shadow-md'
                    }`}
                  >
                    {/* Theme Swatch Preview Banner */}
                    <button
                      type="button"
                      onClick={() => {
                        dispatch({ type: 'SWITCH_PROJECT', projectId: entry.id });
                        onClose();
                      }}
                      className="relative flex h-24 w-full items-end justify-between p-3 text-left"
                      style={{
                        background: `linear-gradient(135deg, ${p.theme.primary || '#4f46e5'}, ${p.theme.accent || '#06b6d4'})`,
                      }}
                    >
                      <div className="flex items-center gap-1.5">
                        {[p.theme.background, p.theme.surface, p.theme.primary, p.theme.accent].map(
                          (color, idx) => (
                            <span
                              key={idx}
                              className="h-4 w-4 rounded-full border border-white/80 shadow-xs"
                              style={{ backgroundColor: color }}
                            />
                          ),
                        )}
                      </div>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 shadow-xs">
                          <Check className="h-3 w-3" /> กำลังเปิดอยู่
                        </span>
                      )}
                    </button>

                    {/* Body */}
                    <div className="flex flex-1 flex-col gap-2.5 p-3.5">
                      <div className="min-w-0">
                        {isEditing ? (
                          <input
                            autoFocus
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            onBlur={() => commitRename(entry.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename(entry.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            className="w-full rounded-md border border-indigo-400 bg-indigo-50/40 px-2 py-1 text-sm font-bold text-slate-900 outline-none"
                          />
                        ) : (
                          <div className="flex items-center justify-between gap-1">
                            <h3
                              onDoubleClick={() => {
                                setDraftName(p.name);
                                setEditingId(entry.id);
                              }}
                              className="truncate text-[14.5px] font-bold text-slate-900"
                              title={p.name}
                            >
                              {p.name}
                            </h3>
                            <button
                              type="button"
                              title="เปลี่ยนชื่อเว็บ"
                              onClick={() => {
                                setDraftName(p.name);
                                setEditingId(entry.id);
                              }}
                              className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-500">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                            {p.pages.length} หน้า
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5">
                            {totalSections} Sections
                          </span>
                          {totalLayers > 0 && (
                            <span className="rounded bg-violet-50 px-1.5 py-0.5 text-violet-700">
                              {totalLayers} Studio Layers
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 text-[10.5px] text-slate-400">
                          อัปเดตล่าสุด: {formatUpdatedAt(p.updatedAt)}
                        </div>
                      </div>

                      {/* Card Footer Actions */}
                      <div className="mt-auto flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            dispatch({ type: 'SWITCH_PROJECT', projectId: entry.id });
                            onClose();
                          }}
                          className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                            isActive
                              ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                              : 'bg-indigo-600 text-white hover:bg-indigo-700'
                          }`}
                        >
                          {isActive ? 'เปิดดูต่อ' : 'เปิดแก้ไข'}
                        </button>
                        <button
                          type="button"
                          title="ทำสำเนาเว็บนี้"
                          onClick={() =>
                            dispatch({ type: 'DUPLICATE_PROJECT', projectId: entry.id })
                          }
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="ดาวน์โหลดไฟล์ .json"
                          onClick={() => downloadProjectJson(p)}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title={
                            savedProjects.length <= 1
                              ? 'ต้องมีอย่างน้อย 1 เว็บไซต์'
                              : 'ลบเว็บไซต์นี้'
                          }
                          disabled={savedProjects.length <= 1}
                          onClick={() => {
                            if (window.confirm(`ต้องการลบเว็บไซต์ "${p.name}" ถาวรหรือไม่?`)) {
                              dispatch({ type: 'DELETE_PROJECT', projectId: entry.id });
                            }
                          }}
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
