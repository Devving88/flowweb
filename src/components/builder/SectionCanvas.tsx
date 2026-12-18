import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Monitor,
  Smartphone,
  Tablet,
  Trash2,
} from 'lucide-react';
import { generateStylesCss, renderSectionHtml } from '../../lib/generator';
import { escapeHtml, getPageFilename } from '../../lib/slug';
import { useProjectStore } from '../../store/useProjectStore';

type Viewport = 'desktop' | 'tablet' | 'mobile';

const VIEWPORT_WIDTH: Record<Viewport, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '390px',
};

export function SectionCanvas() {
  const { project, selectedPage, selectedSection, dispatch } = useProjectStore();
  const [viewport, setViewport] = useState<Viewport>('desktop');
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data?.type === 'fw-select-section' && typeof event.data.sectionId === 'string') {
        dispatch({ type: 'SELECT_SECTION', sectionId: event.data.sectionId });
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [dispatch]);

  const srcDoc = useMemo(() => {
    if (!selectedPage) return '';
    const css = generateStylesCss(project.theme);
    const bodySections = selectedPage.sections
      .map((section) => {
        const isSelected = selectedSection?.id === section.id;
        const inner = renderSectionHtml(section, project.pages, { mode: 'preview' });
        return `<div class="fw-canvas-slot${isSelected ? ' is-selected' : ''}" data-section-id="${escapeHtml(section.id)}" data-section-label="${escapeHtml(section.type.toUpperCase())}">${inner}</div>`;
      })
      .join('\n');

    const emptyState =
      selectedPage.sections.length === 0
        ? `<div style="padding:120px 24px;text-align:center;color:#64748b;font-family:system-ui,sans-serif;">
            <h2 style="margin:0 0 8px;">หน้านี้ยังไม่มี Section</h2>
            <p style="margin:0;">คลิกเลือกบล็อกจากแถบด้านซ้ายเพื่อเริ่มออกแบบได้เลย</p>
           </div>`
        : '';

    return `<!doctype html>
<html lang="th">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
    <style>
      ${css}
      .fw-canvas-slot {
        position: relative;
        cursor: pointer;
        outline: 2px solid transparent;
        outline-offset: -2px;
        transition: outline-color 0.14s ease;
      }
      .fw-canvas-slot:hover {
        outline-color: rgba(79, 70, 229, 0.45);
      }
      .fw-canvas-slot.is-selected {
        outline: 2px solid #4f46e5;
      }
      .fw-canvas-slot::before {
        content: attr(data-section-label);
        position: absolute;
        top: 6px;
        left: 8px;
        z-index: 60;
        padding: 2px 8px;
        border-radius: 6px;
        font-family: system-ui, sans-serif;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.04em;
        background: #4f46e5;
        color: #fff;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.12s ease;
      }
      .fw-canvas-slot:hover::before,
      .fw-canvas-slot.is-selected::before {
        opacity: 1;
      }
    </style>
  </head>
  <body>
    ${bodySections || emptyState}
    <script>
      document.addEventListener('click', function (e) {
        var slot = e.target.closest('[data-section-id]');
        if (slot) {
          e.preventDefault();
          e.stopPropagation();
          window.parent.postMessage({ type: 'fw-select-section', sectionId: slot.getAttribute('data-section-id') }, '*');
        }
      }, true);
      document.addEventListener('submit', function (e) { e.preventDefault(); }, true);
    </script>
  </body>
</html>`;
  }, [project.theme, project.pages, selectedPage, selectedSection?.id]);

  if (!selectedPage) return null;

  const selectedIndex = selectedSection
    ? selectedPage.sections.findIndex((s) => s.id === selectedSection.id)
    : -1;

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-slate-100">
      {/* Canvas Toolbar */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4">
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="truncate font-bold text-slate-950">{selectedPage.name}</span>
          <span className="rounded bg-slate-200 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
            {getPageFilename(selectedPage)}
          </span>
        </div>

        {/* Viewport Toggle */}
        <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 bg-slate-50 p-0.5">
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
                viewport === vp.id
                  ? 'bg-white text-indigo-600 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <vp.icon className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>

        {/* Selected Section Quick Actions */}
        <div className="flex items-center gap-1">
          {selectedSection && selectedIndex !== -1 ? (
            <>
              <span className="mr-1 hidden rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 uppercase lg:inline">
                {selectedSection.type}
              </span>
              <button
                type="button"
                title="เลื่อนขึ้น"
                disabled={selectedIndex <= 0}
                onClick={() =>
                  dispatch({
                    type: 'REORDER_SECTIONS',
                    pageId: selectedPage.id,
                    fromIndex: selectedIndex,
                    toIndex: selectedIndex - 1,
                  })
                }
                className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-35"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="เลื่อนลง"
                disabled={selectedIndex >= selectedPage.sections.length - 1}
                onClick={() =>
                  dispatch({
                    type: 'REORDER_SECTIONS',
                    pageId: selectedPage.id,
                    fromIndex: selectedIndex,
                    toIndex: selectedIndex + 1,
                  })
                }
                className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-35"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="ทำสำเนา Section"
                onClick={() =>
                  dispatch({
                    type: 'DUPLICATE_SECTION',
                    pageId: selectedPage.id,
                    sectionId: selectedSection.id,
                  })
                }
                className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="ลบ Section"
                onClick={() =>
                  dispatch({
                    type: 'DELETE_SECTION',
                    pageId: selectedPage.id,
                    sectionId: selectedSection.id,
                  })
                }
                className="rounded-md border border-slate-200 p-1 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <span className="text-[11px] text-slate-400">คลิก Section เพื่อแก้ไข</span>
          )}
        </div>
      </div>

      {/* Live Preview Frame */}
      {selectedPage.canvas?.enabled && selectedPage.canvas.layers.some((l) => l.visible) && (
        <div className="flex shrink-0 items-center justify-center gap-2 border-b border-indigo-200 bg-indigo-50 px-4 py-2 text-[13px] font-semibold text-indigo-900">
          <span>
            หน้านี้มีงานออกแบบจาก <strong>สตูดิโออิสระ</strong> ({selectedPage.canvas.layers.length} Layers) — จะแสดงเหนือ Section ใน Preview และไฟล์ Export
          </span>
        </div>
      )}
      <div className="flex flex-1 justify-center overflow-auto p-4">
        <div
          className="h-full min-h-[520px] overflow-hidden rounded-xl border border-slate-300/80 bg-white shadow-lg transition-all duration-200"
          style={{ width: VIEWPORT_WIDTH[viewport], maxWidth: '100%' }}
        >
          <iframe
            ref={iframeRef}
            title={`Preview ${selectedPage.name}`}
            srcDoc={srcDoc}
            sandbox="allow-scripts"
            className="h-full w-full border-0 bg-white"
          />
        </div>
      </div>
    </main>
  );
}
