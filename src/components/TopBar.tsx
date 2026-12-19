import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Code2,
  Download,
  Eye,
  FolderOpen,
  GitBranch,
  Keyboard,
  LayoutTemplate,
  Loader2,
  Paintbrush,
  Redo2,
  RotateCcw,
  Search,
  Sparkles,
  Undo2,
  Upload,
} from 'lucide-react';
import { downloadProjectJson, parseProjectJson } from '../lib/exportZip';
import { useProjectStore } from '../store/useProjectStore';

export type WorkspaceMode = 'flow' | 'builder' | 'studio';

interface TopBarProps {
  mode: WorkspaceMode;
  onModeChange: (mode: WorkspaceMode) => void;
  onOpenProjects: () => void;
  onOpenAi: () => void;
  onOpenPalette: () => void;
  onOpenShortcuts: () => void;
  onOpenPreview: () => void;
  onOpenCode: () => void;
}

export function TopBar({
  mode,
  onModeChange,
  onOpenProjects,
  onOpenAi,
  onOpenPalette,
  onOpenShortcuts,
  onOpenPreview,
  onOpenCode,
}: TopBarProps) {
  const { project, savedProjects, saveStatus, saveError, canUndo, canRedo, dispatch } = useProjectStore();
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(project.name);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const commitName = () => {
    setEditingName(false);
    const trimmed = draftName.trim();
    if (trimmed && trimmed !== project.name) {
      dispatch({ type: 'RENAME_PROJECT', name: trimmed });
    } else {
      setDraftName(project.name);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const loaded = parseProjectJson(raw);
      dispatch({ type: 'CREATE_PROJECT', project: loaded });
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'ไม่สามารถนำเข้าไฟล์โปรเจกต์ได้');
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = () => {
    if (window.confirm('ต้องการรีเซ็ตกลับไปเป็นโปรเจกต์ตัวอย่างเริ่มต้นหรือไม่? การแก้ไขปัจจุบันจะถูกล้าง')) {
      dispatch({ type: 'RESET_DEMO' });
    }
  };

  return (
    <header className="flex h-15 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-5 shadow-xs">
      {/* Brand + Project Name */}
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-cyan-500 text-white shadow-sm">
            <GitBranch className="h-4 w-4" />
          </div>
          <span className="hidden text-base font-extrabold tracking-tight text-slate-900 sm:inline">
            FlowWeb
          </span>
        </div>

        <span className="h-5 w-px bg-slate-200" />

        <button
          type="button"
          onClick={onOpenProjects}
          title="สลับ สร้าง หรือจัดการหลายเว็บไซต์"
          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">เว็บทั้งหมด</span>
          <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-indigo-700 ring-1 ring-slate-200">
            {savedProjects.length}
          </span>
        </button>

        {editingName ? (
          <input
            autoFocus
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitName();
              if (e.key === 'Escape') {
                setDraftName(project.name);
                setEditingName(false);
              }
            }}
            className="w-44 rounded-md border border-indigo-400 bg-indigo-50/40 px-2 py-1 text-sm font-semibold text-slate-900 outline-none"
          />
        ) : (
          <button
            type="button"
            title="คลิกเพื่อเปลี่ยนชื่อโปรเจกต์"
            onClick={() => {
              setDraftName(project.name);
              setEditingName(true);
            }}
            className="max-w-44 truncate rounded-md px-2 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            {project.name}
          </button>
        )}

        <span
          title={
            saveStatus === 'error'
              ? (saveError ?? 'บันทึกข้อมูลไม่สำเร็จ')
              : saveStatus === 'saving'
                ? 'กำลังบันทึกโปรเจกต์ลง IndexedDB...'
                : 'บันทึกอัตโนมัติลงเบราว์เซอร์แล้ว (IndexedDB)'
          }
          className={`items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            saveStatus === 'error'
              ? 'inline-flex bg-rose-50 text-rose-700 ring-1 ring-rose-200'
              : saveStatus === 'saving'
                ? 'hidden bg-amber-50 text-amber-700 ring-1 ring-amber-200 xl:inline-flex'
                : 'hidden bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 xl:inline-flex'
          }`}
        >
          {saveStatus === 'error' ? (
            <>
              <AlertTriangle className="h-3 w-3" /> บันทึกไม่ติด
            </>
          ) : saveStatus === 'saving' ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" /> กำลังบันทึก
            </>
          ) : (
            <>
              <Check className="h-3 w-3" /> บันทึกแล้ว
            </>
          )}
        </span>
      </div>

      {/* Mode Switcher */}
      <nav
        className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1"
        aria-label="มุมมองการทำงาน"
      >
        <button
          type="button"
          onClick={() => onModeChange('flow')}
          className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13.5px] font-semibold transition ${
            mode === 'flow'
              ? 'bg-white text-indigo-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <GitBranch className="h-4 w-4" />
          <span>ผัง Flow</span>
        </button>
        <button
          type="button"
          onClick={() => onModeChange('builder')}
          className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13.5px] font-semibold transition ${
            mode === 'builder'
              ? 'bg-white text-indigo-700 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <LayoutTemplate className="h-4 w-4" />
          <span>แต่งหน้าเว็บ</span>
        </button>
        <button
          type="button"
          onClick={() => onModeChange('studio')}
          className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13.5px] font-semibold transition ${
            mode === 'studio'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Paintbrush className="h-4 w-4" />
          <span>สตูดิโออิสระ</span>
        </button>
      </nav>

      {/* Actions */}
      <div className="flex items-center gap-1.5">
        <div className="hidden items-center gap-0.5 md:flex">
          <button
            type="button"
            disabled={!canUndo}
            onClick={() => dispatch({ type: 'UNDO' })}
            title="ย้อนกลับ (Undo)"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Undo2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={() => dispatch({ type: 'REDO' })}
            title="ทำซ้ำ (Redo)"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Redo2 className="h-4 w-4" />
          </button>
          <span className="mx-1 h-5 w-px bg-slate-200" />
          <button
            type="button"
            onClick={() => downloadProjectJson(project)}
            title="บันทึกโปรเจกต์ (.json)"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="นำเข้าโปรเจกต์ (.json)"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          >
            <Upload className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onOpenShortcuts}
            title="รวมคีย์ลัดทั้งหมด (?)"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
          >
            <Keyboard className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            title="รีเซ็ตเป็นโปรเจกต์ตัวอย่าง"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        <span className="mx-1 hidden h-5 w-px bg-slate-200 md:block" />

        <button
          type="button"
          onClick={onOpenAi}
          title="สร้างเว็บไซต์ทั้งระบบจากข้อความ"
          className="hidden items-center gap-1.5 rounded-lg bg-gradient-to-r from-fuchsia-600 to-indigo-600 px-3 py-2 text-[13px] font-bold text-white shadow-xs transition hover:opacity-92 xl:flex"
        >
          <Sparkles className="h-4 w-4" />
          <span>สร้างจากข้อความ</span>
        </button>

        <button
          type="button"
          onClick={onOpenPalette}
          title="ค้นหาคำสั่งทั้งหมด (Ctrl+K)"
          className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 lg:flex"
        >
          <Search className="h-4 w-4" />
          <span>คำสั่ง</span>
          <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-500 ring-1 ring-slate-200">
            Ctrl+K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onOpenPreview}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Eye className="h-4 w-4" />
          <span className="hidden sm:inline">Preview</span>
        </button>

        <button
          type="button"
          onClick={onOpenCode}
          className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-[13px] font-semibold text-white shadow-xs hover:bg-indigo-700"
        >
          <Code2 className="h-4 w-4" />
          <span>ดูโค้ด / Export</span>
        </button>
      </div>
    </header>
  );
}
