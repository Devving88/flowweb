import { useEffect, useRef, useState } from 'react';
import { useProjectStore } from '../../store/useProjectStore';
import type { CanvasLayer, CanvasLayerType, ProjectSchema } from '../../types/schema';
import { MediaLibraryModal } from './MediaLibraryModal';
import { QuickTransformBar } from './QuickTransformBar';
import { StudioCanvas } from './StudioCanvas';
import { StudioRightPanel } from './StudioRightPanel';
import { StudioToolbar, type StudioTool } from './StudioToolbar';

interface DesignStudioViewProps {
  onOpenBuilder?: () => void;
}

export function DesignStudioView({ onOpenBuilder }: DesignStudioViewProps) {
  const { project, selectedPage, selectedLayer, selectedLayerIds, copiedLayers, setCopiedLayers, dispatch } = useProjectStore();
  const [activeTool, setActiveTool] = useState<StudioTool>('select');
  const [brushColor, setBrushColor] = useState('#4f46e5');
  const [brushWidth, setBrushWidth] = useState(5);
  const [replayKey, setReplayKey] = useState(0);
  const [mediaModalTab, setMediaModalTab] = useState<'upload' | 'url' | 'stickers' | null>(null);
  const [transformLayerId, setTransformLayerId] = useState<string | null>(null);
  const transformSnapshotRef = useRef<ProjectSchema | null>(null);

  const openQuickTransform = (targetLayer?: CanvasLayer) => {
    const layer = targetLayer ?? selectedLayer;
    if (!layer || layer.locked) return;
    transformSnapshotRef.current = project;
    setTransformLayerId(layer.id);
  };

  const handleEyedropper = async () => {
    if (!selectedPage || !selectedLayer || selectedLayer.locked) return;
    const EyeDropperCtor = (window as unknown as {
      EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
    }).EyeDropper;
    if (!EyeDropperCtor) {
      window.alert('เบราว์เซอร์นี้ไม่รองรับเครื่องมือดูดสี (รองรับ Chrome / Edge)');
      return;
    }
    try {
      const result = await new EyeDropperCtor().open();
      if (result?.sRGBHex) {
        dispatch({
          type: 'UPDATE_LAYER',
          pageId: selectedPage.id,
          layerId: selectedLayer.id,
          patch:
            selectedLayer.type === 'text'
              ? { color: result.sRGBHex }
              : selectedLayer.type === 'path'
                ? { strokeColor: result.sRGBHex }
                : { fill: result.sRGBHex, useGradient: false },
        });
      }
    } catch {
      // User cancelled
    }
  };

  const handleSelectTool = (tool: StudioTool) => {
    setActiveTool(tool);
    if (tool === 'highlighter') {
      setBrushColor('#facc15');
      setBrushWidth(22);
    } else if (tool === 'brush' && brushWidth > 16) {
      setBrushWidth(5);
    }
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
      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyC' || key === 'c') && selectedPage?.canvas) {
        const ids = selectedLayerIds.length > 0 ? selectedLayerIds : selectedLayer ? [selectedLayer.id] : [];
        const picked = selectedPage.canvas.layers.filter((l) => ids.includes(l.id));
        if (picked.length > 0) {
          e.preventDefault();
          setCopiedLayers(picked);
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyV' || key === 'v') && selectedPage && copiedLayers.length > 0) {
        e.preventDefault();
        dispatch({ type: 'PASTE_LAYERS', pageId: selectedPage.id, layers: copiedLayers });
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyG' || key === 'g') && selectedPage) {
        e.preventDefault();
        if (e.shiftKey) {
          const ids = selectedLayerIds.length > 0 ? selectedLayerIds : selectedLayer ? [selectedLayer.id] : [];
          dispatch({ type: 'UNGROUP_LAYERS', pageId: selectedPage.id, layerIds: ids });
        } else if (selectedLayerIds.length >= 2) {
          dispatch({ type: 'GROUP_LAYERS', pageId: selectedPage.id, layerIds: selectedLayerIds });
        }
        return;
      }
      if (e.ctrlKey || e.metaKey) return;

      if (key === 'v') handleSelectTool('select');
      else if (key === 't') handleSelectTool('text');
      else if (key === 'r') handleSelectTool('rect');
      else if (key === 'o') handleSelectTool('circle');
      else if (key === 'l') handleSelectTool('line');
      else if (key === 'b') handleSelectTool('button');
      else if (key === 'p') handleSelectTool('brush');
      else if (key === 'h') handleSelectTool('highlighter');
      else if (key === 'e') void handleEyedropper();
      else if (key === 'g' && selectedPage) {
        handleAddMediaLayer('rect', {
          name: 'การ์ดกระจก',
          width: 300,
          height: 180,
          fill: 'rgba(255,255,255,0.28)',
          useGradient: false,
          strokeColor: 'rgba(255,255,255,0.65)',
          strokeWidth: 2,
          borderRadius: 24,
          backdropBlur: 14,
          shadow: { enabled: true, x: 0, y: 14, blur: 32, spread: -6, color: 'rgba(15,23,42,0.2)' },
        });
      }
      else if (key === 'i') setMediaModalTab('upload');
      else if (key === 's') setMediaModalTab('stickers');
      else if ((key === 'delete' || key === 'backspace') && selectedPage && (selectedLayerIds.length > 0 || selectedLayer)) {
        e.preventDefault();
        if (selectedLayerIds.length > 1) {
          dispatch({ type: 'DELETE_LAYERS', pageId: selectedPage.id, layerIds: selectedLayerIds });
        } else if (selectedLayer) {
          dispatch({ type: 'DELETE_LAYER', pageId: selectedPage.id, layerId: selectedLayer.id });
        }
      } else if (
        ['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key) &&
        selectedPage &&
        (selectedLayerIds.length > 0 || (selectedLayer && !selectedLayer.locked))
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = key === 'arrowleft' ? -step : key === 'arrowright' ? step : 0;
        const dy = key === 'arrowup' ? -step : key === 'arrowdown' ? step : 0;
        if (selectedLayerIds.length > 1) {
          dispatch({
            type: 'MOVE_LAYERS',
            pageId: selectedPage.id,
            layerIds: selectedLayerIds,
            dx,
            dy,
          });
        } else if (selectedLayer && !selectedLayer.locked) {
          dispatch({
            type: 'UPDATE_LAYER',
            pageId: selectedPage.id,
            layerId: selectedLayer.id,
            patch: { x: selectedLayer.x + dx, y: selectedLayer.y + dy },
          });
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch, project, selectedPage, selectedLayer, selectedLayerIds, copiedLayers, setCopiedLayers, mediaModalTab, transformLayerId]);

  const transformLayer = transformLayerId
    ? selectedPage?.canvas?.layers.find((l) => l.id === transformLayerId)
    : undefined;

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden bg-slate-950">
      <StudioToolbar
        activeTool={activeTool}
        onSelectTool={handleSelectTool}
        onQuickAdd={handleAddMediaLayer}
        onOpenMedia={(tab) => setMediaModalTab(tab)}
        onOpenTransform={() => openQuickTransform()}
        onEyedropper={() => void handleEyedropper()}
        onToggleGrid={() => {
          if (!selectedPage || !selectedPage.canvas) return;
          dispatch({
            type: 'UPDATE_CANVAS',
            pageId: selectedPage.id,
            patch: { showGrid: !selectedPage.canvas.showGrid },
          });
        }}
        onReplay={() => setReplayKey((k) => k + 1)}
        gridVisible={Boolean(selectedPage?.canvas?.showGrid)}
        canTransform={Boolean(selectedLayer && !selectedLayer.locked)}
        brushColor={brushColor}
        brushWidth={brushWidth}
        onBrushColorChange={setBrushColor}
        onBrushWidthChange={setBrushWidth}
      />
      <StudioCanvas
        activeTool={activeTool}
        onToolChange={handleSelectTool}
        onOpenMedia={(tab) => setMediaModalTab(tab)}
        onOpenQuickTransform={openQuickTransform}
        onOpenBuilder={onOpenBuilder}
        brushColor={brushColor}
        brushWidth={brushWidth}
        externalReplayKey={replayKey}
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
