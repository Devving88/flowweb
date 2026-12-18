import { useEffect, useState } from 'react';
import { BuilderView } from './components/builder/BuilderView';
import { FlowCanvas } from './components/flow/FlowCanvas';
import { CodeExportModal } from './components/modals/CodeExportModal';
import { PreviewModal } from './components/modals/PreviewModal';
import { DesignStudioView } from './components/studio/DesignStudioView';
import { TopBar, type WorkspaceMode } from './components/TopBar';
import { ProjectProvider, useProjectStore } from './store/useProjectStore';

function FlowWebShell() {
  const { selectedPage, dispatch } = useProjectStore();
  const [mode, setMode] = useState<WorkspaceMode>('flow');
  const [showPreview, setShowPreview] = useState(false);
  const [showCode, setShowCode] = useState(false);

  // Global Undo / Redo shortcuts across Flow, Builder, and Design Studio views
  // Uses e.code so Ctrl+Z / Ctrl+Y still works when Windows keyboard is set to Thai
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      const key = e.key.toLowerCase();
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

  const handleOpenStudio = (pageId: string) => {
    dispatch({ type: 'SELECT_PAGE', pageId });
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
          <BuilderView />
        ) : (
          <DesignStudioView />
        )}
      </div>

      {showPreview && (
        <PreviewModal
          initialPageId={selectedPage?.id}
          onClose={() => setShowPreview(false)}
        />
      )}

      {showCode && <CodeExportModal onClose={() => setShowCode(false)} />}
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
