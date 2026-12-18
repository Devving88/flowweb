import { useEffect, useRef, useState } from 'react';
import { useProjectStore } from '../../store/useProjectStore';
import type { CanvasLayer, CanvasLayerType, ProjectSchema } from '../../types/schema';
import { MediaLibraryModal } from './MediaLibraryModal';
import { QuickTransformBar } from './QuickTransformBar';
import { StudioCanvas } from './StudioCanvas';
import { StudioRightPanel } from './StudioRightPanel';
import { StudioToolbar, type StudioTool } from './StudioToolbar';

export function DesignStudioView() {
  const { project, selectedPage, selectedLayer, dispatch } = useProjectStore();
  const [activeTool, setActiveTool] = useState<StudioTool>('select');
  const [brushColor, setBrushColor] = useState('#4f46e5');
  const [brushWidth, setBrushWidth] = useState(5);
  const [mediaModalTab, setMediaModalTab] = useState<'upload' | 'url' | 'stickers' | null>(null);
  const [transformLayerId, setTransformLayerId] = useState<string | null>(null);
  const transformSnapshotRef = useRef<ProjectSchema | null>(null);

  const openQuickTransform = (targetLayer?: CanvasLayer) => {
    const layer = targetLayer ?? selectedLayer;
    if (!layer || layer.locked) return;
    transformSnapshotRef.current = project;
    setTransformLayerId(layer.id);
  };

  const handleAddMediaLayer = (layerType: CanvasLayerType, overrides?: Partial<CanvasLayer>) => {
    if (!selectedPage) return;
    dispatch({
      type: 'ADD_LAYER',
      pageId: selectedPage.id,
      layerType,
      overrides,
    });
    setActiveTool('select');
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
      if (mediaModalTab !== null || transformLayerId !== null) return;

      const key = e.key.toLowerCase();

      if (e.key === 'Enter' && selectedPage && selectedLayer && !selectedLayer.locked) {
        e.preventDefault();
        openQuickTransform();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyD' || key === 'd') && selectedPage && selectedLayer) {
        e.preventDefault();
        dispatch({ type: 'DUPLICATE_LAYER', pageId: selectedPage.id, layerId: selectedLayer.id });
        return;
      }
      if (e.ctrlKey || e.metaKey) return;

      if (key === 'v') setActiveTool('select');
      else if (key === 't') setActiveTool('text');
      else if (key === 'r') setActiveTool('rect');
      else if (key === 'o') setActiveTool('circle');
      else if (key === 'l') setActiveTool('line');
      else if (key === 'b') setActiveTool('button');
      else if (key === 'p') setActiveTool('brush');
      else if (key === 'i') setMediaModalTab('upload');
      else if (key === 's') setMediaModalTab('stickers');
      else if ((key === 'delete' || key === 'backspace') && selectedPage && selectedLayer) {
        e.preventDefault();
        dispatch({ type: 'DELETE_LAYER', pageId: selectedPage.id, layerId: selectedLayer.id });
      } else if (
        ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key) &&
        selectedPage &&
        selectedLayer &&
        !selectedLayer.locked
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0;
        const dy = key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0;
        dispatch({
          type: 'UPDATE_LAYER',
          pageId: selectedPage.id,
          layerId: selectedLayer.id,
          patch: { x: selectedLayer.x + dx, y: selectedLayer.y + dy },
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch, project, selectedPage, selectedLayer, mediaModalTab, transformLayerId]);

  const transformLayer = transformLayerId
    ? selectedPage?.canvas?.layers.find((l) => l.id === transformLayerId)
    : undefined;

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-slate-950">
      <StudioToolbar
        activeTool={activeTool}
        onSelectTool={setActiveTool}
        onOpenMedia={(tab) => setMediaModalTab(tab)}
        brushColor={brushColor}
        brushWidth={brushWidth}
        onBrushColorChange={setBrushColor}
        onBrushWidthChange={setBrushWidth}
      />
      <StudioCanvas
        activeTool={activeTool}
        onToolChange={setActiveTool}
        onOpenMedia={(tab) => setMediaModalTab(tab)}
        onOpenQuickTransform={openQuickTransform}
        brushColor={brushColor}
        brushWidth={brushWidth}
      />
      <StudioRightPanel />

      {transformLayer && selectedPage && (
        <QuickTransformBar
          layer={transformLayer}
          onPreviewPatch={(patch) =>
            dispatch({
              type: 'UPDATE_LAYER',
              pageId: selectedPage.id,
              layerId: transformLayer.id,
              patch,
              recordHistory: false,
            })
          }
          onCommit={() => {
            if (transformSnapshotRef.current) {
              dispatch({ type: 'PUSH_SNAPSHOT', snapshot: transformSnapshotRef.current });
              transformSnapshotRef.current = null;
            }
            setTransformLayerId(null);
          }}
          onCancel={(original) => {
            dispatch({
              type: 'UPDATE_LAYER',
              pageId: selectedPage.id,
              layerId: transformLayer.id,
              patch: {
                x: original.x,
                y: original.y,
                width: original.width,
                height: original.height,
                rotation: original.rotation,
                opacity: original.opacity,
                fontSize: original.fontSize,
                strokeWidth: original.strokeWidth,
                pathPoints: original.pathPoints,
              },
              recordHistory: false,
            });
            transformSnapshotRef.current = null;
            setTransformLayerId(null);
          }}
        />
      )}

      {mediaModalTab && (
        <MediaLibraryModal
          initialTab={mediaModalTab}
          onAddLayer={handleAddMediaLayer}
          onClose={() => setMediaModalTab(null)}
        />
      )}
    </div>
  );
}
