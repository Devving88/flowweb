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
  onClose: () => void;
}

export function ContextMenu({ x, y, items, onClose }: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pad = 10;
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

  return (
    <div
      ref={menuRef}
      style={{ left: pos.left, top: pos.top }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      className="fixed z-[100] max-h-[80vh] min-w-56 overflow-y-auto rounded-xl border border-slate-200 bg-white/98 p-1.5 text-xs text-slate-800 shadow-2xl shadow-slate-900/20 backdrop-blur-sm"
    >
      {items.map((item) => {
        if (item.divider) {
          return <div key={item.id} className="my-1 h-px bg-slate-100" />;
        }
        if (item.header) {
          return (
            <div
              key={item.id}
              className="px-2.5 pt-1.5 pb-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase"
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
            className={`flex w-full items-center justify-between gap-4 rounded-lg px-2.5 py-1.5 text-left font-medium transition ${
              item.disabled
                ? 'cursor-not-allowed text-slate-300'
                : item.danger
                  ? 'text-rose-600 hover:bg-rose-50'
                  : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
            }`}
          >
            <span className="flex items-center gap-2">
              {item.icon && <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center opacity-80">{item.icon}</span>}
              <span className="whitespace-nowrap">{item.label}</span>
            </span>
            {item.shortcut && (
              <span className="shrink-0 font-mono text-[10px] text-slate-400">
                {item.shortcut}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
