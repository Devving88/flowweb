import { lazy, Suspense, useEffect, useState } from 'react';
import { BuilderView } from './components/builder/BuilderView';
import { FlowCanvas } from './components/flow/FlowCanvas';
import { TopBar, type WorkspaceMode } from './components/TopBar';
import { ProjectProvider, useProjectStore } from './store/useProjectStore';

const DesignStudioView = lazy(() =>
  import('./components/studio/DesignStudioView').then((m) => ({ default: m.DesignStudioView })),
);
const AiSiteModal = lazy(() =>
  import('./components/modals/AiSiteModal').then((m) => ({ default: m.AiSiteModal })),
);
const CodeExportModal = lazy(() =>
  import('./components/modals/CodeExportModal').then((m) => ({ default: m.CodeExportModal })),
);
const CommandPaletteModal = lazy(() =>
  import('./components/modals/CommandPaletteModal').then((m) => ({ default: m.CommandPaletteModal })),
);
const PreviewModal = lazy(() =>
  import('./components/modals/PreviewModal').then((m) => ({ default: m.PreviewModal })),
);
const ProjectsModal = lazy(() =>
  import('./components/modals/ProjectsModal').then((m) => ({ default: m.ProjectsModal })),
);
const ShortcutsModal = lazy(() =>
  import('./components/modals/ShortcutsModal').then((m) => ({ default: m.ShortcutsModal })),
);

function LazyFallback({ dark = false }: { dark?: boolean }) {
  return (
    <div
      className={`flex flex-1 items-center justify-center text-sm font-semibold ${
        dark ? 'bg-slate-950 text-slate-300' : 'bg-slate-50 text-slate-500'
      }`}
    >
      กำลังโหลด...
    </div>
  );
}

function FlowWebShell() {
  const { project, selectedPage, dispatch } = useProjectStore();
  const [mode, setMode] = useState<WorkspaceMode>('flow');
  const [showPreview, setShowPreview] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);
  const [showProjects, setShowProjects] = useState(false);

  // Global Undo / Redo + Command Palette (Ctrl+K) across Flow, Builder, and Design Studio
  // Uses e.code so shortcuts still work when Windows keyboard is set to Thai
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const isEditing =
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target?.isContentEditable);

      if (!isEditing && e.key === '?' && !(e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setShowShortcuts((v) => !v);
        return;
      }

      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();

      if (e.code === 'KeyK' || key === 'k') {
        e.preventDefault();
        setShowPalette((v) => !v);
        return;
      }

      if (isEditing) {
        return;
      }

      if (e.code === 'KeyZ' || key === 'z') {
        e.preventDefault();
        dispatch({ type: e.shiftKey ? 'REDO' : 'UNDO' });
      } else if (e.code === 'KeyY' || key === 'y') {
        e.preventDefault();
        dispatch({ type: 'REDO' });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch]);

  const handleOpenBuilder = (pageId: string) => {
    dispatch({ type: 'SELECT_PAGE', pageId });
    setMode('builder');
  };

  const handleOpenStudio = (pageId?: string, layerId?: string) => {
    const targetPageId = pageId ?? selectedPage?.id;
    const targetPage = project.pages.find((p) => p.id === targetPageId);
    if (targetPageId && targetPageId !== selectedPage?.id) {
      dispatch({ type: 'SELECT_PAGE', pageId: targetPageId });
    }
    if (targetPage && (!targetPage.canvas || targetPage.canvas.layers.length === 0)) {
      dispatch({ type: 'SYNC_CANVAS_FROM_PAGE', pageId: targetPage.id });
    } else if (layerId) {
      dispatch({ type: 'SELECT_LAYER', layerId });
    }
    setMode('studio');
  };

  const handlePreviewPage = (pageId: string) => {
    dispatch({ type: 'SELECT_PAGE', pageId });
    setShowPreview(true);
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50">
      <TopBar
        mode={mode}
        onModeChange={setMode}
        onOpenProjects={() => setShowProjects(true)}
        onOpenAi={() => setShowAiModal(true)}
        onOpenPalette={() => setShowPalette(true)}
        onOpenShortcuts={() => setShowShortcuts(true)}
        onOpenPreview={() => setShowPreview(true)}
        onOpenCode={() => setShowCode(true)}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {mode === 'flow' ? (
          <FlowCanvas
            onOpenBuilder={handleOpenBuilder}
            onOpenStudio={handleOpenStudio}
            onOpenPreview={handlePreviewPage}
            onOpenCode={() => setShowCode(true)}
          />
        ) : mode === 'builder' ? (
          <BuilderView onOpenStudio={handleOpenStudio} />
        ) : (
          <Suspense fallback={<LazyFallback dark />}>
            <DesignStudioView onOpenBuilder={() => setMode('builder')} />
          </Suspense>
        )}
      </div>

      <Suspense fallback={null}>
        {showPreview && (
          <PreviewModal
            initialPageId={selectedPage?.id}
            onClose={() => setShowPreview(false)}
          />
        )}

        {showCode && <CodeExportModal onClose={() => setShowCode(false)} />}

        {showPalette && (
          <CommandPaletteModal
            onClose={() => setShowPalette(false)}
            onModeChange={setMode}
            onOpenProjects={() => setShowProjects(true)}
            onOpenAi={() => setShowAiModal(true)}
            onOpenPreview={() => setShowPreview(true)}
            onOpenCode={() => setShowCode(true)}
          />
        )}

        {showProjects && (
          <ProjectsModal
            onOpenAi={() => setShowAiModal(true)}
            onClose={() => setShowProjects(false)}
          />
        )}

        {showAiModal && (
          <AiSiteModal
            onGenerate={(generated) => {
              dispatch({ type: 'CREATE_PROJECT', project: generated });
              setMode('flow');
            }}
            onClose={() => setShowAiModal(false)}
          />
        )}

        {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} />}
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <ProjectProvider>
      <FlowWebShell />
    </ProjectProvider>
  );
}
