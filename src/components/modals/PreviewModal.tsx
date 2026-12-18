import { useEffect, useMemo, useRef, useState } from 'react';
import { Monitor, Smartphone, Tablet, X } from 'lucide-react';
import { generatePageHtml } from '../../lib/generator';
import { getPageFilename } from '../../lib/slug';
import { useProjectStore } from '../../store/useProjectStore';

type Viewport = 'desktop' | 'tablet' | 'mobile';

const VIEWPORT_WIDTH: Record<Viewport, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '390px',
};

interface PreviewModalProps {
  initialPageId?: string;
  onClose: () => void;
}

export function PreviewModal({ initialPageId, onClose }: PreviewModalProps) {
  const { project } = useProjectStore();
  const [activePageId, setActivePageId] = useState<string>(
    () => initialPageId ?? project.pages.find((p) => p.isHome)?.id ?? project.pages[0]?.id ?? '',
  );
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const activePage = useMemo(
    () => project.pages.find((p) => p.id === activePageId) ?? project.pages[0],
    [project.pages, activePageId],
  );

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data?.type === 'fw-navigate' && typeof event.data.pageId === 'string') {
        const exists = project.pages.some((p) => p.id === event.data.pageId);
        if (exists) {
          setActivePageId(event.data.pageId);
        }
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('message', handleMessage);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('keydown', handleKey);
    };
  }, [project.pages, onClose]);

  const srcDoc = useMemo(() => {
    if (!activePage) return '';
    return generatePageHtml(activePage, project, {
      mode: 'preview',
      inlineStyles: true,
      previewBridge: true,
    });
  }, [activePage, project]);

  if (!activePage) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-900/70 backdrop-blur-xs">
      {/* Top Preview Chrome */}
      <div className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-700 bg-slate-900 px-4 text-white">
        <div className="flex min-w-0 items-center gap-3">
          <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
            Interactive Preview
          </span>
          <div className="hidden items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 font-mono text-xs text-slate-200 sm:flex">
            <span className="text-slate-500">https://my-site.local/</span>
            <span className="font-semibold text-white">{getPageFilename(activePage)}</span>
          </div>
        </div>

        {/* Page switcher pills */}
        <div className="flex items-center gap-1 overflow-x-auto">
          {project.pages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setActivePageId(p.id)}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                p.id === activePage.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>

        {/* Viewport + Close */}
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-0.5 rounded-lg bg-slate-800 p-0.5 md:flex">
            {(
              [
                { id: 'desktop', icon: Monitor, label: 'Desktop' },
                { id: 'tablet', icon: Tablet, label: 'Tablet' },
                { id: 'mobile', icon: Smartphone, label: 'Mobile' },
              ] as const
            ).map((vp) => (
              <button
                key={vp.id}
                type="button"
                title={vp.label}
                onClick={() => setViewport(vp.id)}
                className={`rounded-md p-1.5 transition ${
                  viewport === vp.id ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <vp.icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            <X className="h-4 w-4" />
            ปิด
          </button>
        </div>
      </div>

      {/* Preview iframe */}
      <div className="flex flex-1 justify-center overflow-auto bg-slate-800 p-4">
        <div
          className="h-full overflow-hidden rounded-xl bg-white shadow-2xl transition-all duration-200"
          style={{ width: VIEWPORT_WIDTH[viewport], maxWidth: '100%' }}
        >
          <iframe
            ref={iframeRef}
            key={activePage.id}
            title="Interactive Website Preview"
            srcDoc={srcDoc}
            sandbox="allow-scripts"
            className="h-full w-full border-0 bg-white"
          />
        </div>
      </div>
    </div>
  );
}
