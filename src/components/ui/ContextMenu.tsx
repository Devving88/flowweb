import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

export interface ContextMenuItem {
  id: string;
  label?: string;
  icon?: ReactNode;
  shortcut?: string;
  danger?: boolean;
  disabled?: boolean;
  divider?: boolean;
  header?: string;
  onSelect?: () => void;
}

interface ContextMenuProps {
  x: number;
  y: number;
  items: ContextMenuItem[];
  variant?: 'light' | 'dark';
  onClose: () => void;
}

export function ContextMenu({ x, y, items, variant = 'light', onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 12;
    const left = Math.min(x, window.innerWidth - rect.width - pad);
    const top = Math.min(y, window.innerHeight - rect.height - pad);
    setPos({ left: Math.max(pad, left), top: Math.max(pad, top) });
  }, [x, y, items.length]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onScroll = () => onClose();

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [onClose]);

  const isDark = variant === 'dark';

  return (
    <div
      ref={menuRef}
      style={{ left: pos.left, top: pos.top }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      className={`fixed z-[100] max-h-[82vh] min-w-72 overflow-y-auto rounded-2xl border p-2 text-sm shadow-2xl backdrop-blur-md ${
        isDark
          ? 'border-slate-700 bg-slate-900/98 text-slate-100 shadow-black/60'
          : 'border-slate-200 bg-white/98 text-slate-800 shadow-slate-900/20'
      }`}
    >
      {items.map((item) => {
        if (item.divider) {
          return (
            <div
              key={item.id}
              className={`my-1.5 h-px ${isDark ? 'bg-slate-700/80' : 'bg-slate-200/80'}`}
            />
          );
        }
        if (item.header) {
          return (
            <div
              key={item.id}
              className={`px-3 pt-2 pb-1 text-xs font-bold tracking-wide uppercase ${
                isDark ? 'text-indigo-300' : 'text-indigo-600'
              }`}
            >
              {item.header}
            </div>
          );
        }
        return (
          <button
            key={item.id}
            type="button"
            disabled={item.disabled}
            onClick={() => {
              if (item.disabled) return;
              item.onSelect?.();
              onClose();
            }}
            className={`flex w-full items-center justify-between gap-5 rounded-xl px-3 py-2 text-left text-[13.5px] font-medium transition ${
              item.disabled
                ? isDark
                  ? 'cursor-not-allowed text-slate-600'
                  : 'cursor-not-allowed text-slate-300'
                : item.danger
                  ? isDark
                    ? 'text-rose-400 hover:bg-rose-500/20'
                    : 'text-rose-600 hover:bg-rose-50'
                  : isDark
                    ? 'text-slate-100 hover:bg-indigo-600 hover:text-white'
                    : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
            }`}
          >
            <span className="flex items-center gap-2.5">
              {item.icon && (
                <span className="flex h-4 w-4 shrink-0 items-center justify-center opacity-85">
                  {item.icon}
                </span>
              )}
              <span className="whitespace-nowrap">{item.label}</span>
            </span>
            {item.shortcut && (
              <span
                className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[11px] ${
                  isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {item.shortcut}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
