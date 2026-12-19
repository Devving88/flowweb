import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Code2,
  Eye,
  FilePlus2,
  FileText,
  FolderOpen,
  GitBranch,
  LayoutGrid,
  LayoutTemplate,
  Paintbrush,
  Palette,
  Redo2,
  Search,
  Sparkles,
  StickyNote,
  Undo2,
} from 'lucide-react';
import { PAGE_TEMPLATES } from '../../data/blockCatalog';
import { THEME_PRESETS } from '../../data/themePresets';
import { useProjectStore } from '../../store/useProjectStore';
import type { WorkspaceMode } from '../TopBar';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  keywords?: string;
  icon: ReactNode;
  run: () => void;
}

interface CommandPaletteModalProps {
  onClose: () => void;
  onModeChange: (mode: WorkspaceMode) => void;
  onOpenProjects: () => void;
  onOpenAi: () => void;
  onOpenPreview: () => void;
  onOpenCode: () => void;
}

export function CommandPaletteModal({
  onClose,
  onModeChange,
  onOpenProjects,
  onOpenAi,
  onOpenPreview,
  onOpenCode,
}: CommandPaletteModalProps) {
  const { activeProjectId, savedProjects, project, canUndo, canRedo, dispatch } = useProjectStore();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeItemRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const commands = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [
      // Modes
      {
        id: 'mode-flow',
        group: 'สลับโหมดการทำงาน',
        label: 'ไปที่ ผัง Flow (Sitemap & เส้นเชื่อม)',
        keywords: 'flow sitemap diagram chart',
        icon: <GitBranch className="h-4 w-4 text-indigo-500" />,
        run: () => onModeChange('flow'),
      },
      {
        id: 'mode-builder',
        group: 'สลับโหมดการทำงาน',
        label: 'ไปที่ แต่งหน้าเว็บ (Section Builder)',
        keywords: 'builder section webflow',
        icon: <LayoutTemplate className="h-4 w-4 text-cyan-600" />,
        run: () => onModeChange('builder'),
      },
      {
        id: 'mode-studio',
        group: 'สลับโหมดการทำงาน',
        label: 'ไปที่ สตูดิโออิสระ (Photoshop / Canvas)',
        keywords: 'studio photoshop design canvas gif sticker',
        icon: <Paintbrush className="h-4 w-4 text-fuchsia-600" />,
        run: () => onModeChange('studio'),
      },
      // Quick actions
      {
        id: 'act-projects',
        group: 'คำสั่งด่วน',
        label: `จัดการ / สลับเว็บไซต์ทั้งหมด (${savedProjects.length} เว็บ)`,
        keywords: 'project site switch list multi website manage',
        icon: <FolderOpen className="h-4 w-4 text-indigo-600" />,
        run: onOpenProjects,
      },
      {
        id: 'act-ai-site',
        group: 'คำสั่งด่วน',
        label: 'สร้างเว็บไซต์ทั้งระบบจากข้อความ (Prompt-to-Site)',
        keywords: 'ai generate prompt create site',
        icon: <Sparkles className="h-4 w-4 text-fuchsia-600" />,
        run: onOpenAi,
      },
      {
        id: 'act-preview',
        group: 'คำสั่งด่วน',
        label: 'เปิด Interactive Preview ทั้งเว็บไซต์',
        keywords: 'preview play test',
        icon: <Eye className="h-4 w-4 text-emerald-600" />,
        run: onOpenPreview,
      },
      {
        id: 'act-export',
        group: 'คำสั่งด่วน',
        label: 'ดูโค้ด HTML / CSS / Tailwind & Export ZIP',
        keywords: 'code export html css tailwind zip download',
        icon: <Code2 className="h-4 w-4 text-indigo-600" />,
        run: onOpenCode,
      },
      {
        id: 'act-autolayout',
        group: 'คำสั่งด่วน',
        label: 'จัดเรียงหน้าเว็บในผัง Flow อัตโนมัติ (Auto Layout)',
        keywords: 'auto layout arrange grid',
        icon: <LayoutGrid className="h-4 w-4 text-slate-600" />,
        run: () => {
          dispatch({ type: 'AUTO_LAYOUT_PAGES' });
          onModeChange('flow');
        },
      },
      {
        id: 'act-note',
        group: 'คำสั่งด่วน',
        label: 'เพิ่มโน้ตแปะไอเดีย (Sticky Note) บนผัง Flow',
        keywords: 'sticky note comment miro',
        icon: <StickyNote className="h-4 w-4 text-amber-500" />,
        run: () => {
          dispatch({ type: 'ADD_NOTE' });
          onModeChange('flow');
        },
      },
    ];

    if (canUndo) {
      list.push({
        id: 'act-undo',
        group: 'คำสั่งด่วน',
        label: 'ย้อนกลับ (Undo)',
        keywords: 'undo ctrl z',
        icon: <Undo2 className="h-4 w-4 text-slate-600" />,
        run: () => dispatch({ type: 'UNDO' }),
      });
    }
    if (canRedo) {
      list.push({
        id: 'act-redo',
        group: 'คำสั่งด่วน',
        label: 'ทำซ้ำ (Redo)',
        keywords: 'redo ctrl y',
        icon: <Redo2 className="h-4 w-4 text-slate-600" />,
        run: () => dispatch({ type: 'REDO' }),
      });
    }

    // Switch between saved websites
    for (const entry of savedProjects) {
      if (entry.id === activeProjectId) continue;
      list.push({
        id: `proj-${entry.id}`,
        group: 'สลับเว็บไซต์',
        label: `เปิดเว็บ: ${entry.project.name} (${entry.project.pages.length} หน้า)`,
        keywords: `project switch website ${entry.project.name}`,
        icon: <FolderOpen className="h-4 w-4 text-emerald-600" />,
        run: () => dispatch({ type: 'SWITCH_PROJECT', projectId: entry.id }),
      });
    }

    // Jump to any page
    for (const p of project.pages) {
      list.push({
        id: `page-${p.id}`,
        group: 'เปิดหน้าเว็บ',
        label: `${p.name} (${p.isHome ? 'index.html' : `${p.slug}.html`})`,
        keywords: `page open ${p.slug}`,
        icon: <FileText className="h-4 w-4 text-slate-500" />,
        run: () => {
          dispatch({ type: 'SELECT_PAGE', pageId: p.id });
          onModeChange('builder');
        },
      });
    }

    // Add page templates
    for (const tpl of PAGE_TEMPLATES) {
      list.push({
        id: `new-${tpl.key}`,
        group: 'สร้างหน้าใหม่',
        label: `สร้างหน้า ${tpl.label} — ${tpl.description}`,
        keywords: `add new page ${tpl.key}`,
        icon: <FilePlus2 className="h-4 w-4 text-indigo-500" />,
        run: () => {
          dispatch({ type: 'ADD_PAGE', template: tpl.key });
          onModeChange('flow');
        },
      });
    }

    // Theme presets
    for (const preset of THEME_PRESETS) {
      list.push({
        id: `theme-${preset.id}`,
        group: 'เปลี่ยนชุดสี Theme',
        label: `ใช้ Theme: ${preset.name} (${preset.description})`,
        keywords: `theme color palette ${preset.id}`,
        icon: <Palette className="h-4 w-4 text-rose-500" />,
        run: () => dispatch({ type: 'APPLY_THEME_PRESET', presetId: preset.id }),
      });
    }

    return list;
  }, [activeProjectId, canRedo, canUndo, dispatch, onModeChange, onOpenAi, onOpenCode, onOpenPreview, onOpenProjects, project.pages, savedProjects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.keywords?.toLowerCase().includes(q) ?? false),
    );
  }, [commands, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, filtered, onClose]);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center bg-slate-950/65 px-4 pt-[12vh]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5">
          <Search className="h-5 w-5 shrink-0 text-indigo-500" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="พิมพ์ค้นหาหน้าเว็บ, เปลี่ยนโหมด, เพิ่มหน้า, เปลี่ยน Theme, Export..."
            className="w-full bg-transparent text-[15px] font-medium text-slate-900 outline-none placeholder:text-slate-400"
          />
          <kbd className="shrink-0 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-500">
            Esc
          </kbd>
        </div>

        <div className="studio-scroll max-h-[55vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              ไม่พบคำสั่งที่ตรงกับ &ldquo;{query}&rdquo;
            </div>
          ) : (
            filtered.map((item, idx) => {
              const showGroup = idx === 0 || filtered[idx - 1].group !== item.group;
              const active = idx === activeIndex;
              return (
                <div key={item.id}>
                  {showGroup && (
                    <div className="px-3 pt-2.5 pb-1 text-xs font-bold tracking-wide text-slate-500 uppercase">
                      {item.group}
                    </div>
                  )}
                  <button
                    ref={active ? activeItemRef : null}
                    type="button"
                    onMouseEnter={() => {
                      if (activeIndex !== idx) setActiveIndex(idx);
                    }}
                    onClick={() => {
                      item.run();
                      onClose();
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14.5px] font-medium ${
                      active ? 'bg-indigo-600 text-white' : 'text-slate-800'
                    }`}
                  >
                    <span className={active ? 'text-white [&_svg]:text-white' : ''}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
