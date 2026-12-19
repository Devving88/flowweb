import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Monitor,
  Play,
  Presentation,
  RotateCcw,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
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
  const [presenting, setPresenting] = useState(false);
  const [slideTick, setSlideTick] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const activeIndex = useMemo(() => {
    const idx = project.pages.findIndex((p) => p.id === activePageId);
    return idx >= 0 ? idx : 0;
  }, [project.pages, activePageId]);

  const activePage = project.pages[activeIndex] ?? project.pages[0];

  const goPrev = () => {
    if (activeIndex > 0) {
      setActivePageId(project.pages[activeIndex - 1].id);
    }
  };

  const goNext = () => {
    if (activeIndex < project.pages.length - 1) {
      setActivePageId(project.pages[activeIndex + 1].id);
    }
  };

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data?.type === 'fw-navigate' && typeof event.data.pageId === 'string') {
        const exists = project.pages.some((p) => p.id === event.data.pageId);
        if (exists) {
          setActivePageId(event.data.pageId);
        }
      } else if (
        event.data?.type === 'fw-open-external' &&
        typeof event.data.url === 'string' &&
        /^https?:\/\//i.test(event.data.url.trim())
      ) {
        window.open(event.data.url.trim(), '_blank', 'noopener,noreferrer');
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (presenting) setPresenting(false);
        else onClose();
      } else if (presenting && (e.key === 'ArrowRight' || e.key === ' ')) {
        e.preventDefault();
        if (activeIndex < project.pages.length - 1) {
          setActivePageId(project.pages[activeIndex + 1].id);
        }
      } else if (presenting && e.key === 'ArrowLeft') {
        e.preventDefault();
        if (activeIndex > 0) {
          setActivePageId(project.pages[activeIndex - 1].id);
        }
      }
    };
    window.addEventListener('message', handleMessage);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('keydown', handleKey);
    };
  }, [activeIndex, onClose, presenting, project.pages]);

  const srcDoc = useMemo(() => {
    if (!activePage) return '';
    return generatePageHtml(activePage, project, {
      mode: 'preview',
      inlineStyles: true,
      previewBridge: true,
    });
  }, [activePage, project]);

  if (!activePage) return null;

  const progress =
    project.pages.length > 0 ? ((activeIndex + 1) / project.pages.length) * 100 : 100;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95">
      {/* Top Preview Chrome (hidden in full-screen presentation mode) */}
      {!presenting && (
        <div className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-700 bg-slate-900 px-4 text-white">
          <div className="flex min-w-0 items-center gap-3">
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300">
              Preview
            </span>
            <div className="hidden items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 font-mono text-xs text-slate-200 sm:flex">
              <span className="text-slate-400">https://my-site.local/</span>
              <span className="font-semibold text-white">{getPageFilename(activePage)}</span>
            </div>
          </div>

          {/* Page switcher pills */}
          <div className="flex items-center gap-1 overflow-x-auto">
            {project.pages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setActivePageId(p.id);
                }}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  p.id === activePage.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>

          {/* Viewport + Replay + Slideshow + Close */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              title="เล่นอนิเมชันหน้านี้อีกครั้ง"
              onClick={() => setSlideTick((t) => t + 1)}
              className="hidden items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 md:flex"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              เล่นซ้ำ
            </button>
            <button
              type="button"
              title="โหมดนำเสนอเต็มจอแบบ Canva / PowerPoint"
              onClick={() => {
                setViewport('desktop');
                setPresenting(true);
                setSlideTick((t) => t + 1);
              }}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
            >
              <Presentation className="h-4 w-4" />
              นำเสนอ
            </button>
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
      )}

      {/* Preview iframe */}
      <div
        className={`relative flex flex-1 justify-center overflow-auto ${
          presenting ? 'bg-black p-0' : 'bg-slate-800 p-4'
        }`}
      >
        <div
          className={`h-full overflow-hidden bg-white shadow-2xl transition-[width] duration-200 ${
            presenting ? 'w-full rounded-none' : 'rounded-xl'
          }`}
          style={{ width: presenting ? '100%' : VIEWPORT_WIDTH[viewport], maxWidth: '100%' }}
        >
          <iframe
            ref={iframeRef}
            key={slideTick}
            title="Interactive Website Preview"
            srcDoc={srcDoc}
            sandbox="allow-scripts"
            className="h-full w-full border-0 bg-white"
          />
        </div>

        {/* Canva / PowerPoint Floating Slideshow Controls */}
        {presenting && (
          <>
            <div className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-slate-900/90 px-3 py-2 text-white shadow-2xl backdrop-blur-md">
              <button
                type="button"
                aria-label="สไลด์ก่อนหน้า"
                disabled={activeIndex <= 0}
                onClick={goPrev}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-35"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <span className="min-w-20 text-center font-mono text-sm font-bold">
                {activeIndex + 1} / {project.pages.length}
              </span>
              <button
                type="button"
                aria-label="สไลด์ถัดไป"
                disabled={activeIndex >= project.pages.length - 1}
                onClick={goNext}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15 disabled:opacity-35"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <span className="mx-1 h-5 w-px bg-white/20" />
              <button
                type="button"
                aria-label="เล่นอนิเมชันสไลด์นี้ซ้ำ"
                title="เล่นอนิเมชันสไลด์นี้ซ้ำ"
                onClick={() => setSlideTick((t) => t + 1)}
                className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-white/15"
              >
                <Play className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPresenting(false)}
                className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold hover:bg-white/25"
              >
                ออกจากนำเสนอ (Esc)
              </button>
            </div>
            {/* Progress bar */}
            <div className="fixed inset-x-0 bottom-0 z-50 h-1 bg-white/15">
              <div
                style={{ width: `${progress}%` }}
                className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
