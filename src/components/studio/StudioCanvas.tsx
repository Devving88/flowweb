import { useEffect, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDown,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  Circle,
  ClipboardPaste,
  Copy,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  Grid3x3,
  Image as ImageIcon,
  LayoutTemplate,
  Lock,
  Magnet,
  Maximize2,
  Minus,
  Monitor,
  Paintbrush,
  Palette,
  Play,
  RectangleHorizontal,
  Redo2,
  RotateCcw,
  RotateCw,
  Ruler,
  Smartphone,
  Sparkles,
  Square,
  Tablet,
  Trash2,
  Type,
  Undo2,
  Unlock,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { DEFAULT_FILTERS } from '../../data/canvasCatalog';
import {
  buildArtboardBgCss,
  buildBackgroundCss,
  buildClipPathCss,
  buildFilterCss,
  buildLayerPercentBox,
  buildShadowCss,
  buildSvgPathD,
  buildTextShadowCss,
  buildTransformCss,
  computeLayerRotatedBounds,
  getAnimationClass,
  getEntranceClass,
  getHoverClass,
} from '../../lib/canvasCss';
import { exportArtboardAsPng } from '../../lib/exportPng';
import { useProjectStore } from '../../store/useProjectStore';
import type { CanvasLayer } from '../../types/schema';
import { ContextMenu, type ContextMenuItem } from '../ui/ContextMenu';
import { readMediaFileToLayer } from './MediaLibraryModal';
import type { StudioTool } from './StudioToolbar';

interface StudioCanvasProps {
  activeTool: StudioTool;
  onToolChange: (tool: StudioTool) => void;
  onOpenMedia: (tab: 'upload' | 'url' | 'stickers') => void;
  onOpenQuickTransform: (targetLayer?: CanvasLayer) => void;
  onOpenBuilder?: () => void;
  brushColor: string;
  brushWidth: number;
  externalReplayKey?: number;
}

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface InteractionState {
  kind: 'move' | 'resize' | 'rotate';
  layerId: string;
  handle?: ResizeHandle;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  origRot: number;
  centerX?: number;
  centerY?: number;
  multiIds?: string[];
  multiOrig?: Record<string, { x: number; y: number }>;
  snapshot: import('../../types/schema').ProjectSchema;
  moved: boolean;
}

const RESIZE_HANDLES: Array<{ id: ResizeHandle; cls: string; cursor: string }> = [
  { id: 'nw', cls: '-top-1.5 -left-1.5', cursor: 'nwse-resize' },
  { id: 'n', cls: '-top-1.5 left-1/2 -translate-x-1/2', cursor: 'ns-resize' },
  { id: 'ne', cls: '-top-1.5 -right-1.5', cursor: 'nesw-resize' },
  { id: 'e', cls: 'top-1/2 -right-1.5 -translate-y-1/2', cursor: 'ew-resize' },
  { id: 'se', cls: '-bottom-1.5 -right-1.5', cursor: 'nwse-resize' },
  { id: 's', cls: '-bottom-1.5 left-1/2 -translate-x-1/2', cursor: 'ns-resize' },
  { id: 'sw', cls: '-bottom-1.5 -left-1.5', cursor: 'nesw-resize' },
  { id: 'w', cls: 'top-1/2 -left-1.5 -translate-y-1/2', cursor: 'ew-resize' },
];

interface SmartGuideLine {
  axis: 'v' | 'h';
  pos: number;
  from: number;
  to: number;
  kind: 'center' | 'layer';
}

interface SnapBadge {
  x: number;
  y: number;
  text: string;
}

const SNAP_THRESHOLD = 6;

function computeSmartMoveGuides(
  rect: { x: number; y: number; w: number; h: number },
  others: CanvasLayer[],
  boardW: number,
  boardH: number,
): { snappedX: number | null; snappedY: number | null; lines: SmartGuideLine[]; labels: string[] } {
  const vTargets: Array<{ pos: number; from: number; to: number; kind: 'center' | 'layer' }> = [
    { pos: boardW / 2, from: 0, to: boardH, kind: 'center' },
    { pos: 0, from: 0, to: boardH, kind: 'center' },
    { pos: boardW, from: 0, to: boardH, kind: 'center' },
  ];
  const hTargets: Array<{ pos: number; from: number; to: number; kind: 'center' | 'layer' }> = [
    { pos: boardH / 2, from: 0, to: boardW, kind: 'center' },
    { pos: 0, from: 0, to: boardW, kind: 'center' },
    { pos: boardH, from: 0, to: boardW, kind: 'center' },
  ];

  for (const l of others) {
    const lx1 = l.x;
    const lxMid = l.x + l.width / 2;
    const lx2 = l.x + l.width;
    const ly1 = l.y;
    const lyMid = l.y + l.height / 2;
    const ly2 = l.y + l.height;
    vTargets.push(
      { pos: lx1, from: ly1, to: ly2, kind: 'layer' },
      { pos: lxMid, from: ly1, to: ly2, kind: 'layer' },
      { pos: lx2, from: ly1, to: ly2, kind: 'layer' },
    );
    hTargets.push(
      { pos: ly1, from: lx1, to: lx2, kind: 'layer' },
      { pos: lyMid, from: lx1, to: lx2, kind: 'layer' },
      { pos: ly2, from: lx1, to: lx2, kind: 'layer' },
    );
  }

  const myXs = [
    { offset: 0, val: rect.x },
    { offset: rect.w / 2, val: rect.x + rect.w / 2 },
    { offset: rect.w, val: rect.x + rect.w },
  ];
  const myYs = [
    { offset: 0, val: rect.y },
    { offset: rect.h / 2, val: rect.y + rect.h / 2 },
    { offset: rect.h, val: rect.y + rect.h },
  ];

  let bestDx = Infinity;
  let snappedX: number | null = null;
  for (const mine of myXs) {
    for (const t of vTargets) {
      const dist = t.pos - mine.val;
      if (Math.abs(dist) <= SNAP_THRESHOLD && Math.abs(dist) < Math.abs(bestDx)) {
        bestDx = dist;
        snappedX = Math.round(t.pos - mine.offset);
      }
    }
  }

  let bestDy = Infinity;
  let snappedY: number | null = null;
  for (const mine of myYs) {
    for (const t of hTargets) {
      const dist = t.pos - mine.val;
      if (Math.abs(dist) <= SNAP_THRESHOLD && Math.abs(dist) < Math.abs(bestDy)) {
        bestDy = dist;
        snappedY = Math.round(t.pos - mine.offset);
      }
    }
  }

  const finalX = snappedX ?? rect.x;
  const finalY = snappedY ?? rect.y;
  const lines: SmartGuideLine[] = [];
  const labels: string[] = [];

  if (snappedX !== null) {
    const checkXs = [finalX, finalX + rect.w / 2, finalX + rect.w];
    let hitBoardCenter = false;
    for (const t of vTargets) {
      if (checkXs.some((cx) => Math.abs(cx - t.pos) <= 0.75)) {
        if (t.kind === 'center') {
          if (Math.abs(t.pos - boardW / 2) <= 0.75) hitBoardCenter = true;
          lines.push({ axis: 'v', pos: t.pos, from: 0, to: boardH, kind: 'center' });
        } else {
          lines.push({
            axis: 'v',
            pos: t.pos,
            from: Math.min(finalY, t.from),
            to: Math.max(finalY + rect.h, t.to),
            kind: 'layer',
          });
        }
      }
    }
    if (hitBoardCenter) labels.push('กลาง ↔');
  }

  if (snappedY !== null) {
    const checkYs = [finalY, finalY + rect.h / 2, finalY + rect.h];
    let hitBoardCenter = false;
    for (const t of hTargets) {
      if (checkYs.some((cy) => Math.abs(cy - t.pos) <= 0.75)) {
        if (t.kind === 'center') {
          if (Math.abs(t.pos - boardH / 2) <= 0.75) hitBoardCenter = true;
          lines.push({ axis: 'h', pos: t.pos, from: 0, to: boardW, kind: 'center' });
        } else {
          lines.push({
            axis: 'h',
            pos: t.pos,
            from: Math.min(finalX, t.from),
            to: Math.max(finalX + rect.w, t.to),
            kind: 'layer',
          });
        }
      }
    }
    if (hitBoardCenter) labels.push('กลาง ↕');
  }

  // Deduplicate identical guide spans
  const uniqueLines = lines.filter(
    (line, idx, arr) =>
      arr.findIndex(
        (other) =>
          other.axis === line.axis &&
          Math.abs(other.pos - line.pos) < 0.5 &&
          Math.abs(other.from - line.from) < 0.5 &&
          Math.abs(other.to - line.to) < 0.5 &&
          other.kind === line.kind,
      ) === idx,
  );

  return { snappedX, snappedY, lines: uniqueLines, labels };
}

interface SpacingIndicator {
  axis: 'h' | 'v';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  distance: number;
}

function computeSpacingIndicators(
  rect: { x: number; y: number; w: number; h: number },
  others: CanvasLayer[],
): SpacingIndicator[] {
  const result: SpacingIndicator[] = [];
  let bestH: SpacingIndicator | null = null;
  let bestV: SpacingIndicator | null = null;

  for (const o of others) {
    // Horizontal gap when vertically overlapping
    const yOverlapStart = Math.max(rect.y, o.y);
    const yOverlapEnd = Math.min(rect.y + rect.h, o.y + o.height);
    if (yOverlapEnd > yOverlapStart) {
      const midY = (yOverlapStart + yOverlapEnd) / 2;
      if (o.x >= rect.x + rect.w) {
        const dist = Math.round(o.x - (rect.x + rect.w));
        if (dist > 0 && dist <= 240 && (!bestH || dist < bestH.distance)) {
          bestH = { axis: 'h', x1: rect.x + rect.w, y1: midY, x2: o.x, y2: midY, distance: dist };
        }
      } else if (rect.x >= o.x + o.width) {
        const dist = Math.round(rect.x - (o.x + o.width));
        if (dist > 0 && dist <= 240 && (!bestH || dist < bestH.distance)) {
          bestH = { axis: 'h', x1: o.x + o.width, y1: midY, x2: rect.x, y2: midY, distance: dist };
        }
      }
    }

    // Vertical gap when horizontally overlapping
    const xOverlapStart = Math.max(rect.x, o.x);
    const xOverlapEnd = Math.min(rect.x + rect.w, o.x + o.width);
    if (xOverlapEnd > xOverlapStart) {
      const midX = (xOverlapStart + xOverlapEnd) / 2;
      if (o.y >= rect.y + rect.h) {
        const dist = Math.round(o.y - (rect.y + rect.h));
        if (dist > 0 && dist <= 240 && (!bestV || dist < bestV.distance)) {
          bestV = { axis: 'v', x1: midX, y1: rect.y + rect.h, x2: midX, y2: o.y, distance: dist };
        }
      } else if (rect.y >= o.y + o.height) {
        const dist = Math.round(rect.y - (o.y + o.height));
        if (dist > 0 && dist <= 240 && (!bestV || dist < bestV.distance)) {
          bestV = { axis: 'v', x1: midX, y1: o.y + o.height, x2: midX, y2: rect.y, distance: dist };
        }
      }
    }
  }

  if (bestH) result.push(bestH);
  if (bestV) result.push(bestV);
  return result;
}

export function StudioCanvas({
  activeTool,
  onToolChange,
  onOpenMedia,
  onOpenQuickTransform,
  onOpenBuilder,
  brushColor,
  brushWidth,
  externalReplayKey = 0,
}: StudioCanvasProps) {
  const {
    project,
    selectedPage,
    selectedLayer,
    selectedLayerIds,
    copiedLayers,
    setCopiedLayers,
    canUndo,
    canRedo,
    dispatch,
  } = useProjectStore();
  const [zoom, setZoom] = useState(0.85);
  const [replayKey, setReplayKey] = useState(0);
  const [showRulers, setShowRulers] = useState(true);
  const [showCenterGuides, setShowCenterGuides] = useState(true);
  const [deviceView, setDeviceView] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [exportingPng, setExportingPng] = useState(false);
  const combinedReplayKey = replayKey + externalReplayKey;
  const isDrawingTool = activeTool === 'brush' || activeTool === 'highlighter';
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [drawingPoints, setDrawingPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [marquee, setMarquee] = useState<{
    startClientX: number;
    startClientY: number;
    curClientX: number;
    curClientY: number;
    additive: boolean;
  } | null>(null);
  const marqueeRef = useRef<{
    startClientX: number;
    startClientY: number;
    curClientX: number;
    curClientY: number;
    additive: boolean;
  } | null>(null);
  const [isDragOverFile, setIsDragOverFile] = useState(false);
  const [guides, setGuides] = useState<SmartGuideLine[]>([]);
  const [spacingGuides, setSpacingGuides] = useState<SpacingIndicator[]>([]);
  const [snapBadge, setSnapBadge] = useState<SnapBadge | null>(null);
  const [copiedStyle, setCopiedStyle] = useState<Partial<CanvasLayer> | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    items: ContextMenuItem[];
  } | null>(null);
  const artboardRef = useRef<HTMLDivElement>(null);
  const interactionRef = useRef<InteractionState | null>(null);

  // Canvas-only Zoom: intercept Ctrl+/Ctrl-/Ctrl+0 (Thai layout safe via e.code) & Ctrl+Wheel/Pinch
  useEffect(() => {
    const MIN_ZOOM = 0.25;
    const MAX_ZOOM = 3;
    const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(z * 100) / 100));

    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const isZoomIn =
        e.code === 'Equal' ||
        e.code === 'NumpadAdd' ||
        e.key === '+' ||
        e.key === '=';
      const isZoomOut =
        e.code === 'Minus' ||
        e.code === 'NumpadSubtract' ||
        e.key === '-' ||
        e.key === '_';
      const isZoomReset =
        e.code === 'Digit0' ||
        e.code === 'Numpad0' ||
        e.key === '0';

      if (isZoomIn) {
        e.preventDefault();
        setZoom((z) => clampZoom(z + 0.1));
      } else if (isZoomOut) {
        e.preventDefault();
        setZoom((z) => clampZoom(z - 0.1));
      } else if (isZoomReset) {
        e.preventDefault();
        setZoom(0.85);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom((z) => clampZoom(z + delta));
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheel);
    };
  }, []);

  const artboard = selectedPage?.canvas;

  const snap = (value: number) => {
    if (!artboard?.snapToGrid) return Math.round(value);
    const step = Math.max(4, artboard.gridSize || 20);
    return Math.round(value / step) * step;
  };

  const latestRef = useRef({ selectedPage, artboard, zoom, dispatch });
  latestRef.current = { selectedPage, artboard, zoom, dispatch };

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const state = interactionRef.current;
      const { selectedPage: curPage, artboard: curBoard, zoom: curZoom, dispatch: curDispatch } =
        latestRef.current;
      if (!state || !curPage || !curBoard) return;

      const snapVal = (v: number) => {
        if (!curBoard.snapToGrid) return Math.round(v);
        const step = Math.max(4, curBoard.gridSize || 20);
        return Math.round(v / step) * step;
      };

      const dx = (e.clientX - state.startX) / curZoom;
      const dy = (e.clientY - state.startY) / curZoom;

      if (state.kind === 'move') {
        state.moved = true;
        const bypassSnap = e.ctrlKey || e.metaKey;
        if (state.multiIds && state.multiIds.length > 1 && state.multiOrig) {
          const movingSet = new Set(state.multiIds);
          const others = curBoard.layers.filter((l) => l.visible && !movingSet.has(l.id));
          let rawDx = dx;
          let rawDy = dy;
          const groupBoxes = state.multiIds
            .map((lid) => {
              const target = curBoard.layers.find((l) => l.id === lid);
              const origPos = state.multiOrig![lid];
              if (!target || !origPos) return null;
              return { x: origPos.x + rawDx, y: origPos.y + rawDy, w: target.width, h: target.height };
            })
            .filter((b): b is { x: number; y: number; w: number; h: number } => Boolean(b));
          if (!bypassSnap && groupBoxes.length > 0) {
            const minX = Math.min(...groupBoxes.map((b) => b.x));
            const minY = Math.min(...groupBoxes.map((b) => b.y));
            const maxX = Math.max(...groupBoxes.map((b) => b.x + b.w));
            const maxY = Math.max(...groupBoxes.map((b) => b.y + b.h));
            const res = computeSmartMoveGuides(
              { x: minX, y: minY, w: maxX - minX, h: maxY - minY },
              others,
              curBoard.width,
              curBoard.height,
            );
            if (res.snappedX !== null) rawDx += res.snappedX - minX;
            if (res.snappedY !== null) rawDy += res.snappedY - minY;
            setGuides(res.lines);
            setSnapBadge(
              res.labels.length > 0
                ? { x: (minX + maxX) / 2, y: Math.max(20, minY - 10), text: res.labels.join(' • ') }
                : null,
            );
          } else {
            setGuides([]);
            setSnapBadge(null);
          }
          for (const lid of state.multiIds) {
            const origPos = state.multiOrig[lid];
            if (!origPos) continue;
            curDispatch({
              type: 'UPDATE_LAYER',
              pageId: curPage.id,
              layerId: lid,
              patch: {
                x: Math.round(origPos.x + rawDx),
                y: Math.round(origPos.y + rawDy),
              },
              recordHistory: false,
            });
          }
          return;
        }

        const rawX = state.origX + dx;
        const rawY = state.origY + dy;
        let nextX = bypassSnap ? Math.round(rawX) : snapVal(rawX);
        let nextY = bypassSnap ? Math.round(rawY) : snapVal(rawY);
        if (!bypassSnap) {
          const others = curBoard.layers.filter((l) => l.visible && l.id !== state.layerId);
          const res = computeSmartMoveGuides(
            { x: rawX, y: rawY, w: state.origW, h: state.origH },
            others,
            curBoard.width,
            curBoard.height,
          );
          if (res.snappedX !== null) nextX = res.snappedX;
          if (res.snappedY !== null) nextY = res.snappedY;
          setGuides(res.lines);
          setSpacingGuides(
            computeSpacingIndicators({ x: nextX, y: nextY, w: state.origW, h: state.origH }, others),
          );
          setSnapBadge({
            x: nextX + state.origW / 2,
            y: Math.max(20, nextY - 10),
            text:
              res.labels.length > 0
                ? res.labels.join(' • ')
                : `${nextX}, ${nextY}`,
          });
        } else {
          setGuides([]);
          setSpacingGuides([]);
          setSnapBadge({
            x: nextX + state.origW / 2,
            y: Math.max(20, nextY - 10),
            text: `${nextX}, ${nextY}`,
          });
        }

        curDispatch({
          type: 'UPDATE_LAYER',
          pageId: curPage.id,
          layerId: state.layerId,
          patch: { x: nextX, y: nextY },
          recordHistory: false,
        });
      } else if (state.kind === 'resize' && state.handle) {
        state.moved = true;
        const bypassSnap = e.ctrlKey || e.metaKey;
        let nextX = state.origX;
        let nextY = state.origY;
        let nextW = state.origW;
        let nextH = state.origH;
        const minSize = 12;

        if (state.handle.includes('e')) nextW = Math.max(minSize, state.origW + dx);
        if (state.handle.includes('s')) nextH = Math.max(minSize, state.origH + dy);
        if (state.handle.includes('w')) {
          const delta = Math.min(dx, state.origW - minSize);
          nextX = state.origX + delta;
          nextW = state.origW - delta;
        }
        if (state.handle.includes('n')) {
          const delta = Math.min(dy, state.origH - minSize);
          nextY = state.origY + delta;
          nextH = state.origH - delta;
        }

        const resizeGuides: SmartGuideLine[] = [];
        if (!bypassSnap) {
          const others = curBoard.layers.filter((l) => l.visible && l.id !== state.layerId);
          const xEdges = [curBoard.width / 2, 0, curBoard.width];
          const yEdges = [curBoard.height / 2, 0, curBoard.height];
          for (const l of others) {
            xEdges.push(l.x, l.x + l.width / 2, l.x + l.width);
            yEdges.push(l.y, l.y + l.height / 2, l.y + l.height);
          }
          if (state.handle.includes('e')) {
            const right = nextX + nextW;
            const hit = xEdges.find((tx) => Math.abs(tx - right) <= SNAP_THRESHOLD);
            if (hit !== undefined && hit - nextX >= minSize) {
              nextW = hit - nextX;
              resizeGuides.push({ axis: 'v', pos: hit, from: 0, to: curBoard.height, kind: 'layer' });
            }
          }
          if (state.handle.includes('w')) {
            const hit = xEdges.find((tx) => Math.abs(tx - nextX) <= SNAP_THRESHOLD);
            if (hit !== undefined && state.origX + state.origW - hit >= minSize) {
              nextW = state.origX + state.origW - hit;
              nextX = hit;
              resizeGuides.push({ axis: 'v', pos: hit, from: 0, to: curBoard.height, kind: 'layer' });
            }
          }
          if (state.handle.includes('s')) {
            const bottom = nextY + nextH;
            const hit = yEdges.find((ty) => Math.abs(ty - bottom) <= SNAP_THRESHOLD);
            if (hit !== undefined && hit - nextY >= minSize) {
              nextH = hit - nextY;
              resizeGuides.push({ axis: 'h', pos: hit, from: 0, to: curBoard.width, kind: 'layer' });
            }
          }
          if (state.handle.includes('n')) {
            const hit = yEdges.find((ty) => Math.abs(ty - nextY) <= SNAP_THRESHOLD);
            if (hit !== undefined && state.origY + state.origH - hit >= minSize) {
              nextH = state.origY + state.origH - hit;
              nextY = hit;
              resizeGuides.push({ axis: 'h', pos: hit, from: 0, to: curBoard.width, kind: 'layer' });
            }
          }
        }

        const finalX = Math.round(nextX);
        const finalY = Math.round(nextY);
        const finalW = Math.max(minSize, Math.round(nextW));
        const finalH = Math.max(minSize, Math.round(nextH));

        setGuides(resizeGuides);
        setSnapBadge({
          x: finalX + finalW / 2,
          y: finalY + finalH + 22,
          text: `${finalW} × ${finalH}`,
        });

        curDispatch({
          type: 'UPDATE_LAYER',
          pageId: curPage.id,
          layerId: state.layerId,
          patch: {
            x: finalX,
            y: finalY,
            width: finalW,
            height: finalH,
          },
          recordHistory: false,
        });
      } else if (state.kind === 'rotate' && state.centerX !== undefined && state.centerY !== undefined) {
        state.moved = true;
        const angleRad = Math.atan2(e.clientY - state.centerY, e.clientX - state.centerX);
        let deg = Math.round((angleRad * 180) / Math.PI + 90);
        if (e.shiftKey) deg = Math.round(deg / 15) * 15;
        curDispatch({
          type: 'UPDATE_LAYER',
          pageId: curPage.id,
          layerId: state.layerId,
          patch: { rotation: deg },
          recordHistory: false,
        });
      }
    };

    const handlePointerUp = () => {
      const state = interactionRef.current;
      if (state) {
        if (state.moved) {
          latestRef.current.dispatch({ type: 'PUSH_SNAPSHOT', snapshot: state.snapshot });
        }
        interactionRef.current = null;
        setGuides([]);
        setSpacingGuides([]);
        setSnapBadge(null);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  // Global marquee drag-select listener so dragging works smoothly across the artboard, rulers, and dark margin
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const m = marqueeRef.current;
      if (!m) return;
      const next = { ...m, curClientX: e.clientX, curClientY: e.clientY };
      marqueeRef.current = next;
      setMarquee(next);
    };
    const onUp = () => {
      const m = marqueeRef.current;
      if (!m) return;
      marqueeRef.current = null;
      setMarquee(null);
      const { artboard: curBoard, zoom: curZoom, dispatch: curDispatch } = latestRef.current;
      const rect = artboardRef.current?.getBoundingClientRect();
      if (!curBoard || !rect) return;
      const sx = (m.startClientX - rect.left) / curZoom;
      const sy = (m.startClientY - rect.top) / curZoom;
      const cx = (m.curClientX - rect.left) / curZoom;
      const cy = (m.curClientY - rect.top) / curZoom;
      const x1 = Math.min(sx, cx);
      const y1 = Math.min(sy, cy);
      const x2 = Math.max(sx, cx);
      const y2 = Math.max(sy, cy);
      if (Math.abs(m.curClientX - m.startClientX) < 4 && Math.abs(m.curClientY - m.startClientY) < 4) {
        if (!m.additive) {
          curDispatch({ type: 'SELECT_LAYER', layerId: null });
        }
        return;
      }
      const hitIds = curBoard.layers
        .filter((layer) => {
          if (!layer.visible || layer.locked) return false;
          const b = computeLayerRotatedBounds(layer);
          return b.minX < x2 && b.maxX > x1 && b.minY < y2 && b.maxY > y1;
        })
        .map((layer) => layer.id);
      curDispatch({ type: 'SELECT_LAYERS', layerIds: hitIds, additive: m.additive });
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  if (!selectedPage) return null;

  if (!artboard) {
    return (
      <main className="flex min-w-0 flex-1 flex-col items-center justify-center bg-slate-950 p-8 text-center text-slate-200">
        <div className="max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-white shadow-lg">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-white">
            สตูดิโอออกแบบอิสระ ({selectedPage.name})
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            วาง Layer ซ้อนทับ หมุนเอียง ปรับสี Gradient, Drop Shadow, Blend Mode, ฟิลเตอร์ภาพแบบ
            Photoshop และวาดเส้นพู่กันได้อิสระ — ทุกอย่างจะถูก Export เป็นโค้ด HTML + CSS ให้อัตโนมัติ!
          </p>
          <button
            type="button"
            onClick={() => dispatch({ type: 'SYNC_CANVAS_FROM_PAGE', pageId: selectedPage.id })}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:from-emerald-400 hover:to-teal-400"
          >
            <LayoutTemplate className="h-4 w-4" />
            <span>ดึงดีไซน์จากหน้าเว็บ "{selectedPage.name}" มาปรับแต่งในสตูดิโอ</span>
          </button>
          <div className="mt-4 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
            หรือเลือกเทมเพลตเริ่มต้น
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <button
              type="button"
              onClick={() =>
                dispatch({ type: 'INIT_CANVAS', pageId: selectedPage.id, template: 'poster' })
              }
              className="rounded-xl border border-indigo-500/50 bg-indigo-600/20 p-3 text-left transition hover:bg-indigo-600/35"
            >
              <div className="text-sm font-bold text-white">Hero โปสเตอร์</div>
              <div className="mt-0.5 text-xs text-indigo-200">การ์ดกระจก + Blend</div>
            </button>
            <button
              type="button"
              onClick={() =>
                dispatch({ type: 'INIT_CANVAS', pageId: selectedPage.id, template: 'promo' })
              }
              className="rounded-xl border border-cyan-500/40 bg-cyan-600/15 p-3 text-left transition hover:bg-cyan-600/30"
            >
              <div className="text-sm font-bold text-white">แบนเนอร์มืด</div>
              <div className="mt-0.5 text-xs text-cyan-200">แสงฟุ้ง Blur + Screen</div>
            </button>
            <button
              type="button"
              onClick={() =>
                dispatch({ type: 'INIT_CANVAS', pageId: selectedPage.id, template: 'bio' })
              }
              className="rounded-xl border border-pink-500/40 bg-pink-600/15 p-3 text-left transition hover:bg-pink-600/30"
            >
              <div className="text-sm font-bold text-white">Link-in-Bio</div>
              <div className="mt-0.5 text-xs text-pink-200">โปรไฟล์รวมลิงก์</div>
            </button>
            <button
              type="button"
              onClick={() =>
                dispatch({ type: 'INIT_CANVAS', pageId: selectedPage.id, template: 'product' })
              }
              className="rounded-xl border border-amber-500/40 bg-amber-600/15 p-3 text-left transition hover:bg-amber-600/30"
            >
              <div className="text-sm font-bold text-white">การ์ดสินค้า</div>
              <div className="mt-0.5 text-xs text-amber-200">รูป + ราคา + ปุ่มซื้อ</div>
            </button>
            <button
              type="button"
              onClick={() =>
                dispatch({ type: 'INIT_CANVAS', pageId: selectedPage.id, template: 'blank' })
              }
              className="rounded-xl border border-slate-700 bg-slate-800 p-3 text-left transition hover:bg-slate-700"
            >
              <div className="text-sm font-bold text-white">Artboard เปล่า</div>
              <div className="mt-0.5 text-xs text-slate-300">เริ่มสร้างเองทั้งหมด</div>
            </button>
          </div>
        </div>
      </main>
    );
  }

  const getLocalPoint = (clientX: number, clientY: number) => {
    const rect = artboardRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left) / zoom,
      y: (clientY - rect.top) / zoom,
    };
  };

  const startMarquee = (e: React.PointerEvent) => {
    if (activeTool !== 'select' || e.button !== 0) return;
    e.preventDefault();
    setEditingTextId(null);
    const next = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      curClientX: e.clientX,
      curClientY: e.clientY,
      additive: e.shiftKey,
    };
    marqueeRef.current = next;
    setMarquee(next);
  };

  const handleWorkspacePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeTool !== 'select' || e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-studio-layer]')) return;
    if (target?.closest('button, input, textarea, select')) return;
    startMarquee(e);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getLocalPoint(e.clientX, e.clientY);

    if (isDrawingTool) {
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      setDrawingPoints([pt]);
      return;
    }

    if (activeTool === 'select') {
      if (e.button !== 0) return;
      if (e.target !== e.currentTarget && !e.altKey) return;
      e.stopPropagation();
      startMarquee(e);
      return;
    }

    if (e.target !== e.currentTarget) return;
    dispatch({
      type: 'ADD_LAYER',
      pageId: selectedPage.id,
      layerType: activeTool,
      overrides: { x: snap(pt.x - 80), y: snap(pt.y - 30) },
    });
    onToolChange('select');
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDrawingTool || drawingPoints.length === 0) return;
    const pt = getLocalPoint(e.clientX, e.clientY);
    setDrawingPoints((prev) => [...prev, pt]);
  };

  const handleCanvasPointerUp = () => {
    if (!isDrawingTool || drawingPoints.length === 0) return;
    const xs = drawingPoints.map((p) => p.x);
    const ys = drawingPoints.map((p) => p.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);
    const w = Math.max(12, Math.round(maxX - minX));
    const h = Math.max(12, Math.round(maxY - minY));
    const relPoints = drawingPoints.map((p) => ({
      x: Math.round((p.x - minX) * 10) / 10,
      y: Math.round((p.y - minY) * 10) / 10,
    }));
    const isHighlight = activeTool === 'highlighter';
    dispatch({
      type: 'ADD_LAYER',
      pageId: selectedPage.id,
      layerType: 'path',
      overrides: {
        name: isHighlight ? 'เส้นไฮไลต์' : 'เส้นวาดอิสระ',
        x: Math.round(minX),
        y: Math.round(minY),
        width: w,
        height: h,
        opacity: isHighlight ? 0.42 : 1,
        blendMode: isHighlight ? 'multiply' : 'normal',
        strokeColor: brushColor,
        strokeWidth: brushWidth,
        pathPoints: relPoints,
      },
    });
    setDrawingPoints([]);
  };

  const startLayerMove = (e: React.PointerEvent, layer: CanvasLayer) => {
    if (isDrawingTool) return;
    if (activeTool === 'select' && e.altKey && e.button === 0) {
      e.stopPropagation();
      startMarquee(e);
      return;
    }
    e.stopPropagation();
    if (e.shiftKey) {
      dispatch({ type: 'SELECT_LAYER', layerId: layer.id, additive: true });
      return;
    }
    const groupMembers = layer.groupId
      ? artboard.layers.filter((l) => l.groupId === layer.groupId && !l.locked).map((l) => l.id)
      : [];
    const alreadyMulti =
      selectedLayerIds.includes(layer.id) && selectedLayerIds.length > 1;
    const activeIds = alreadyMulti
      ? selectedLayerIds
      : groupMembers.length > 1
        ? groupMembers
        : [layer.id];
    if (!alreadyMulti) {
      if (groupMembers.length > 1) {
        dispatch({ type: 'SELECT_LAYERS', layerIds: groupMembers });
      } else {
        dispatch({ type: 'SELECT_LAYER', layerId: layer.id });
      }
    }
    if (layer.locked || editingTextId === layer.id) return;
    const multiOrig: Record<string, { x: number; y: number }> = {};
    for (const lid of activeIds) {
      const target = artboard.layers.find((l) => l.id === lid);
      if (target && !target.locked) {
        multiOrig[lid] = { x: target.x, y: target.y };
      }
    }
    interactionRef.current = {
      kind: 'move',
      layerId: layer.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: layer.x,
      origY: layer.y,
      origW: layer.width,
      origH: layer.height,
      origRot: layer.rotation,
      multiIds: Object.keys(multiOrig),
      multiOrig,
      snapshot: project,
      moved: false,
    };
  };

  const startResize = (e: React.PointerEvent, layer: CanvasLayer, handle: ResizeHandle) => {
    e.stopPropagation();
    if (layer.locked) return;
    interactionRef.current = {
      kind: 'resize',
      layerId: layer.id,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      origX: layer.x,
      origY: layer.y,
      origW: layer.width,
      origH: layer.height,
      origRot: layer.rotation,
      snapshot: project,
      moved: false,
    };
  };

  const startRotate = (e: React.PointerEvent, layer: CanvasLayer) => {
    e.stopPropagation();
    if (layer.locked) return;
    const rect = artboardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const centerX = rect.left + (layer.x + layer.width / 2) * zoom;
    const centerY = rect.top + (layer.y + layer.height / 2) * zoom;
    interactionRef.current = {
      kind: 'rotate',
      layerId: layer.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: layer.x,
      origY: layer.y,
      origW: layer.width,
      origH: layer.height,
      origRot: layer.rotation,
      centerX,
      centerY,
      snapshot: project,
      moved: false,
    };
  };

  const handleFileDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOverFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    try {
      const pt = getLocalPoint(e.clientX, e.clientY);
      const result = await readMediaFileToLayer(file);
      const w = result.layerType === 'video' ? 380 : 300;
      const h = result.layerType === 'video' ? 220 : 240;
      dispatch({
        type: 'ADD_LAYER',
        pageId: selectedPage.id,
        layerType: result.layerType,
        overrides: {
          name: result.name,
          imageSrc: result.src,
          x: snap(pt.x - w / 2),
          y: snap(pt.y - h / 2),
          width: w,
          height: h,
        },
      });
      if (result.warning) {
        window.alert(result.warning);
      }
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'ไม่สามารถนำเข้าไฟล์ได้');
    }
  };

  const openLayerContextMenu = (e: React.MouseEvent, layer: CanvasLayer) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch({ type: 'SELECT_LAYER', layerId: layer.id });
    const idx = artboard.layers.findIndex((l) => l.id === layer.id);
    const maxIdx = artboard.layers.length - 1;

    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        { id: 'hdr', header: `${layer.name} (${layer.type})` },
        {
          id: 'quick-transform',
          label: 'ปรับขนาด / สัดส่วนด่วน',
          icon: <Maximize2 className="h-4 w-4" />,
          shortcut: 'Enter',
          disabled: layer.locked,
          onSelect: () => onOpenQuickTransform(layer),
        },
        { id: 'div-qt', divider: true },
        {
          id: 'bring-front',
          label: 'นำขึ้นมาหน้าสุด (Bring to Front)',
          icon: <ChevronsUp className="h-3.5 w-3.5" />,
          disabled: idx >= maxIdx,
          onSelect: () =>
            dispatch({ type: 'REORDER_LAYERS', pageId: selectedPage.id, fromIndex: idx, toIndex: maxIdx }),
        },
        {
          id: 'bring-fwd',
          label: 'เลื่อนขึ้น 1 ชั้น (Forward)',
          icon: <ArrowUp className="h-3.5 w-3.5" />,
          disabled: idx >= maxIdx,
          onSelect: () =>
            dispatch({ type: 'REORDER_LAYERS', pageId: selectedPage.id, fromIndex: idx, toIndex: idx + 1 }),
        },
        {
          id: 'send-back',
          label: 'เลื่อนลง 1 ชั้น (Backward)',
          icon: <ArrowDown className="h-3.5 w-3.5" />,
          disabled: idx <= 0,
          onSelect: () =>
            dispatch({ type: 'REORDER_LAYERS', pageId: selectedPage.id, fromIndex: idx, toIndex: idx - 1 }),
        },
        {
          id: 'send-bottom',
          label: 'ส่งไปหลังสุด (Send to Back)',
          icon: <ChevronsDown className="h-3.5 w-3.5" />,
          disabled: idx <= 0,
          onSelect: () =>
            dispatch({ type: 'REORDER_LAYERS', pageId: selectedPage.id, fromIndex: idx, toIndex: 0 }),
        },
        { id: 'div-1', divider: true },
        {
          id: 'dup',
          label: 'ทำสำเนา Layer',
          icon: <Copy className="h-3.5 w-3.5" />,
          shortcut: 'Ctrl+D',
          onSelect: () =>
            dispatch({ type: 'DUPLICATE_LAYER', pageId: selectedPage.id, layerId: layer.id }),
        },
        {
          id: 'copy-layer-cross',
          label: 'คัดลอก Layer (ข้ามหน้า/ข้ามเว็บได้)',
          icon: <Copy className="h-3.5 w-3.5" />,
          shortcut: 'Ctrl+C',
          onSelect: () => {
            const ids =
              selectedLayerIds.includes(layer.id) && selectedLayerIds.length > 1
                ? selectedLayerIds
                : layer.groupId
                  ? artboard.layers.filter((l) => l.groupId === layer.groupId).map((l) => l.id)
                  : [layer.id];
            setCopiedLayers(artboard.layers.filter((l) => ids.includes(l.id)));
          },
        },
        ...(copiedLayers.length > 0
          ? [
              {
                id: 'paste-layer-cross',
                label: `วาง Layer ที่คัดลอก (${copiedLayers.length} ชิ้น)`,
                icon: <ClipboardPaste className="h-3.5 w-3.5" />,
                shortcut: 'Ctrl+V',
                onSelect: () =>
                  dispatch({
                    type: 'PASTE_LAYERS',
                    pageId: selectedPage.id,
                    layers: copiedLayers,
                  }),
              },
            ]
          : []),
        ...(selectedLayerIds.length >= 2
          ? [
              {
                id: 'group-layers',
                label: `จัดกลุ่ม (${selectedLayerIds.length} Layers)`,
                shortcut: 'Ctrl+G',
                onSelect: () =>
                  dispatch({
                    type: 'GROUP_LAYERS',
                    pageId: selectedPage.id,
                    layerIds: selectedLayerIds,
                  }),
              },
            ]
          : []),
        ...(layer.groupId
          ? [
              {
                id: 'ungroup-layers',
                label: 'ยกเลิกกลุ่ม (Ungroup)',
                shortcut: 'Ctrl+Shift+G',
                onSelect: () =>
                  dispatch({
                    type: 'UNGROUP_LAYERS',
                    pageId: selectedPage.id,
                    layerIds: [layer.id],
                  }),
              },
            ]
          : []),
        {
          id: 'center-h',
          label: 'จัดกึ่งกลางแนวนอน',
          icon: <Minus className="h-3.5 w-3.5" />,
          onSelect: () =>
            dispatch({
              type: 'UPDATE_LAYER',
              pageId: selectedPage.id,
              layerId: layer.id,
              patch: { x: Math.round((artboard.width - layer.width) / 2) },
            }),
        },
        {
          id: 'center-v',
          label: 'จัดกึ่งกลางแนวตั้ง',
          icon: <Minus className="h-3.5 w-3.5 rotate-90" />,
          onSelect: () =>
            dispatch({
              type: 'UPDATE_LAYER',
              pageId: selectedPage.id,
              layerId: layer.id,
              patch: { y: Math.round((artboard.height - layer.height) / 2) },
            }),
        },
        { id: 'div-2', divider: true },
        {
          id: 'copy-style',
          label: 'คัดลอกสไตล์ (Copy Style)',
          icon: <Palette className="h-3.5 w-3.5" />,
          onSelect: () =>
            setCopiedStyle({
              fill: layer.fill,
              useGradient: layer.useGradient,
              gradientEnd: layer.gradientEnd,
              gradientAngle: layer.gradientAngle,
              strokeColor: layer.strokeColor,
              strokeWidth: layer.strokeWidth,
              strokeStyle: layer.strokeStyle,
              borderRadius: layer.borderRadius,
              opacity: layer.opacity,
              blendMode: layer.blendMode,
              backdropBlur: layer.backdropBlur,
              textShadow: layer.textShadow,
              perspective: layer.perspective,
              rotateX: layer.rotateX,
              rotateY: layer.rotateY,
              skewX: layer.skewX,
              skewY: layer.skewY,
              flipX: layer.flipX,
              flipY: layer.flipY,
              filters: { ...layer.filters },
              shadow: { ...layer.shadow },
              mask: layer.mask,
              animation: layer.animation,
              entrance: layer.entrance,
              animDuration: layer.animDuration,
              animDelay: layer.animDelay,
              hoverEffect: layer.hoverEffect,
            }),
        },
        {
          id: 'paste-style',
          label: 'วางสไตล์ (Paste Style)',
          icon: <ClipboardPaste className="h-3.5 w-3.5" />,
          disabled: !copiedStyle,
          onSelect: () => {
            if (!copiedStyle) return;
            dispatch({
              type: 'UPDATE_LAYER',
              pageId: selectedPage.id,
              layerId: layer.id,
              patch: copiedStyle,
            });
          },
        },
        {
          id: 'reset-fx',
          label: 'รีเซ็ตฟิลเตอร์ / หมุน / Animation',
          icon: <RotateCcw className="h-3.5 w-3.5" />,
          onSelect: () =>
            dispatch({
              type: 'UPDATE_LAYER',
              pageId: selectedPage.id,
              layerId: layer.id,
              patch: {
                rotation: 0,
                opacity: 1,
                blendMode: 'normal',
                mask: 'none',
                animation: 'none',
                filters: { ...DEFAULT_FILTERS },
              },
            }),
        },
        { id: 'div-3', divider: true },
        {
          id: 'toggle-vis',
          label: layer.visible ? 'ซ่อน Layer' : 'แสดง Layer',
          icon: layer.visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />,
          onSelect: () =>
            dispatch({
              type: 'UPDATE_LAYER',
              pageId: selectedPage.id,
              layerId: layer.id,
              patch: { visible: !layer.visible },
            }),
        },
        {
          id: 'toggle-lock',
          label: layer.locked ? 'ปลดล็อก Layer' : 'ล็อก Layer',
          icon: layer.locked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />,
          onSelect: () =>
            dispatch({
              type: 'UPDATE_LAYER',
              pageId: selectedPage.id,
              layerId: layer.id,
              patch: { locked: !layer.locked },
            }),
        },
        {
          id: 'del',
          label: 'ลบ Layer',
          icon: <Trash2 className="h-3.5 w-3.5" />,
          shortcut: 'Del',
          danger: true,
          onSelect: () =>
            dispatch({ type: 'DELETE_LAYER', pageId: selectedPage.id, layerId: layer.id }),
        },
      ],
    });
  };

  const openCanvasContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    const pt = getLocalPoint(e.clientX, e.clientY);
    const addAt = (type: CanvasLayer['type']) =>
      dispatch({
        type: 'ADD_LAYER',
        pageId: selectedPage.id,
        layerType: type,
        overrides: { x: snap(pt.x - 60), y: snap(pt.y - 30) },
      });

    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      items: [
        { id: 'hdr', header: 'เพิ่มองค์ประกอบตรงนี้' },
        ...(copiedLayers.length > 0
          ? [
              {
                id: 'paste-layers',
                label: `วาง Layer ที่คัดลอก (${copiedLayers.length} ชิ้น)`,
                icon: <ClipboardPaste className="h-3.5 w-3.5" />,
                shortcut: 'Ctrl+V',
                onSelect: () =>
                  dispatch({
                    type: 'PASTE_LAYERS',
                    pageId: selectedPage.id,
                    layers: copiedLayers,
                  }),
              },
              { id: 'div-paste', divider: true },
            ]
          : []),
        { id: 'add-text', label: 'เพิ่มข้อความ', icon: <Type className="h-3.5 w-3.5" />, shortcut: 'T', onSelect: () => addAt('text') },
        { id: 'add-rect', label: 'เพิ่มสี่เหลี่ยม', icon: <Square className="h-3.5 w-3.5" />, shortcut: 'R', onSelect: () => addAt('rect') },
        { id: 'add-circle', label: 'เพิ่มวงกลม', icon: <Circle className="h-3.5 w-3.5" />, shortcut: 'O', onSelect: () => addAt('circle') },
        { id: 'add-line', label: 'เพิ่มเส้นคั่น', icon: <Minus className="h-3.5 w-3.5" />, shortcut: 'L', onSelect: () => addAt('line') },
        { id: 'add-button', label: 'เพิ่มปุ่มลิงก์', icon: <RectangleHorizontal className="h-3.5 w-3.5" />, shortcut: 'B', onSelect: () => addAt('button') },
        { id: 'div-1', divider: true },
        { id: 'add-media', label: 'นำเข้า GIF / รูปภาพ / วิดีโอ', icon: <ImageIcon className="h-3.5 w-3.5" />, shortcut: 'I', onSelect: () => onOpenMedia('upload') },
        { id: 'add-sticker', label: 'สติกเกอร์ & ป้ายเคลื่อนไหว', icon: <Sparkles className="h-3.5 w-3.5" />, shortcut: 'S', onSelect: () => onOpenMedia('stickers') },
        { id: 'brush', label: 'เครื่องมือพู่กันวาดอิสระ', icon: <Paintbrush className="h-3.5 w-3.5" />, shortcut: 'P', onSelect: () => onToolChange('brush') },
        { id: 'div-2', divider: true },
        {
          id: 'center-guides',
          label: showCenterGuides ? 'ซ่อนเส้นกึ่งกลาง' : 'แสดงเส้นกึ่งกลาง',
          icon: <Crosshair className="h-3.5 w-3.5" />,
          onSelect: () => setShowCenterGuides((v) => !v),
        },
        {
          id: 'grid',
          label: artboard.showGrid ? 'ซ่อนตาราง Grid' : 'แสดงตาราง Grid',
          icon: <Grid3x3 className="h-3.5 w-3.5" />,
          onSelect: () =>
            dispatch({ type: 'UPDATE_CANVAS', pageId: selectedPage.id, patch: { showGrid: !artboard.showGrid } }),
        },
        {
          id: 'snap',
          label: artboard.snapToGrid ? 'ปิด Snap to Grid' : 'เปิด Snap to Grid',
          icon: <Magnet className="h-3.5 w-3.5" />,
          onSelect: () =>
            dispatch({ type: 'UPDATE_CANVAS', pageId: selectedPage.id, patch: { snapToGrid: !artboard.snapToGrid } }),
        },
        { id: 'div-3', divider: true },
        { id: 'undo', label: 'ย้อนกลับ (Undo)', icon: <Undo2 className="h-3.5 w-3.5" />, shortcut: 'Ctrl+Z', disabled: !canUndo, onSelect: () => dispatch({ type: 'UNDO' }) },
        { id: 'redo', label: 'ทำซ้ำ (Redo)', icon: <Redo2 className="h-3.5 w-3.5" />, shortcut: 'Ctrl+Y', disabled: !canRedo, onSelect: () => dispatch({ type: 'REDO' }) },
        { id: 'div-4', divider: true },
        {
          id: 'clear',
          label: 'ล้าง Layer ทั้งหมด',
          icon: <Trash2 className="h-3.5 w-3.5" />,
          danger: true,
          disabled: artboard.layers.length === 0,
          onSelect: () => {
            if (window.confirm('ต้องการล้าง Layer ทั้งหมดในหน้านี้หรือไม่?')) {
              dispatch({ type: 'CLEAR_CANVAS', pageId: selectedPage.id });
            }
          },
        },
      ],
    });
  };

  const gridBg = artboard.showGrid
    ? `linear-gradient(to right, rgba(100,116,139,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,0.14) 1px, transparent 1px)`
    : undefined;

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-slate-950 text-slate-200">
      {/* Studio Top Mini-Bar */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-slate-700/80 bg-[#1e2128] px-4 text-[13px]">
        <div className="flex items-center gap-2.5">
          <select
            value={selectedPage.id}
            onChange={(e) => dispatch({ type: 'SELECT_PAGE', pageId: e.target.value })}
            className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-[13.5px] font-bold text-white outline-none focus:border-indigo-400"
          >
            {project.pages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <span className="hidden font-mono text-xs text-slate-300 sm:inline">
            {artboard.width} × {artboard.height}px
          </span>
          <button
            type="button"
            title="เปิด/ปิดการแสดง Artboard ในหน้าเว็บและไฟล์ Export"
            onClick={() =>
              dispatch({
                type: 'UPDATE_CANVAS',
                pageId: selectedPage.id,
                patch: { enabled: !artboard.enabled },
              })
            }
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              artboard.enabled
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-slate-800 text-slate-400'
            }`}
          >
            {artboard.enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            {artboard.enabled ? 'Export เปิดอยู่' : 'ซ่อนจากเว็บ'}
          </button>
          {onOpenBuilder && (
            <button
              type="button"
              onClick={onOpenBuilder}
              title="ดู Artboard นี้ซ้อนอยู่จริงในหน้าแต่งหน้าเว็บ"
              className="flex items-center gap-1.5 rounded-lg border border-indigo-400/40 bg-indigo-500/20 px-2.5 py-1.5 text-xs font-bold text-indigo-200 transition hover:bg-indigo-600 hover:text-white"
            >
              <LayoutTemplate className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">ดูในหน้าเว็บ</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (
                artboard.layers.length === 0 ||
                window.confirm(
                  `ต้องการดึงดีไซน์และข้อความจริงจากหน้า "${selectedPage.name}" มาสร้างเป็น Layer ในสตูดิโอแทนที่ของเดิมหรือไม่?`,
                )
              ) {
                dispatch({ type: 'SYNC_CANVAS_FROM_PAGE', pageId: selectedPage.id });
              }
            }}
            title="ดึงหัวข้อ ข้อความ ปุ่ม และสีธีมจริงจากหน้าเว็บนี้มาแต่งในสตูดิโอ"
            className="flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-600 hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="whitespace-nowrap">ดึงจากหน้านี้</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          {/* Figma-style quick 6-way Align Toolbar when a layer is selected */}
          {selectedLayer && !selectedLayer.locked && (
            <div className="mr-1 hidden items-center gap-0.5 rounded-lg border border-slate-700 bg-slate-800/90 p-0.5 xl:flex">
              {(
                [
                  {
                    id: 'left',
                    title: 'ชิดซ้าย',
                    icon: AlignStartVertical,
                    patch: { x: 0 },
                  },
                  {
                    id: 'center-h',
                    title: 'กึ่งกลางแนวนอน',
                    icon: AlignCenterVertical,
                    patch: { x: Math.round((artboard.width - selectedLayer.width) / 2) },
                  },
                  {
                    id: 'right',
                    title: 'ชิดขวา',
                    icon: AlignEndVertical,
                    patch: { x: Math.round(artboard.width - selectedLayer.width) },
                  },
                  {
                    id: 'top',
                    title: 'ชิดบน',
                    icon: AlignStartHorizontal,
                    patch: { y: 0 },
                  },
                  {
                    id: 'center-v',
                    title: 'กึ่งกลางแนวตั้ง',
                    icon: AlignCenterHorizontal,
                    patch: { y: Math.round((artboard.height - selectedLayer.height) / 2) },
                  },
                  {
                    id: 'bottom',
                    title: 'ชิดล่าง',
                    icon: AlignEndHorizontal,
                    patch: { y: Math.round(artboard.height - selectedLayer.height) },
                  },
                ] as const
              ).map((al) => (
                <button
                  key={al.id}
                  type="button"
                  title={al.title}
                  onClick={() =>
                    dispatch({
                      type: 'UPDATE_LAYER',
                      pageId: selectedPage.id,
                      layerId: selectedLayer.id,
                      patch: al.patch,
                    })
                  }
                  className="rounded-md p-1.5 text-slate-300 transition hover:bg-indigo-600 hover:text-white"
                >
                  <al.icon className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          )}

          {/* Distribute H / V when 3+ layers selected */}
          {selectedLayerIds.length >= 3 && (
            <div className="mr-1 hidden items-center gap-0.5 rounded-lg border border-cyan-500/40 bg-cyan-950/50 p-0.5 lg:flex">
              <button
                type="button"
                title="กระจายแนวนอนเท่ากัน"
                onClick={() =>
                  dispatch({
                    type: 'DISTRIBUTE_LAYERS',
                    pageId: selectedPage.id,
                    layerIds: selectedLayerIds,
                    axis: 'horizontal',
                  })
                }
                className="rounded px-2 py-1 text-[11px] font-bold text-cyan-200 hover:bg-cyan-600 hover:text-white"
              >
                กระจาย ↔
              </button>
              <button
                type="button"
                title="กระจายแนวตั้งเท่ากัน"
                onClick={() =>
                  dispatch({
                    type: 'DISTRIBUTE_LAYERS',
                    pageId: selectedPage.id,
                    layerIds: selectedLayerIds,
                    axis: 'vertical',
                  })
                }
                className="rounded px-2 py-1 text-[11px] font-bold text-cyan-200 hover:bg-cyan-600 hover:text-white"
              >
                กระจาย ↕
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={exportingPng || artboard.layers.length === 0}
            title="ส่งออก Artboard เป็นรูปภาพ PNG (2x คมชัด)"
            onClick={async () => {
              setExportingPng(true);
              try {
                await exportArtboardAsPng(artboard, `${project.name}-${selectedPage.slug}`);
              } catch (err) {
                window.alert(err instanceof Error ? err.message : 'Export PNG ไม่สำเร็จ');
              } finally {
                setExportingPng(false);
              }
            }}
            className="flex items-center gap-1 rounded-lg bg-cyan-600/25 px-2.5 py-1.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-600 hover:text-white disabled:opacity-35"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{exportingPng ? 'กำลังส่งออก...' : 'PNG'}</span>
          </button>

          <button
            type="button"
            aria-label="แสดงหรือซ่อนไม้บรรทัด"
            title="แสดง/ซ่อนไม้บรรทัด (Rulers)"
            onClick={() => setShowRulers((v) => !v)}
            className={`rounded-md p-1.5 ${
              showRulers ? 'bg-indigo-600/30 text-indigo-300' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Ruler className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            aria-label="แสดงหรือซ่อนเส้นกึ่งกลางกระดาน"
            title="แสดง/ซ่อนเส้นกึ่งกลางกระดาน (Center Guides)"
            onClick={() => setShowCenterGuides((v) => !v)}
            className={`rounded-md p-1.5 ${
              showCenterGuides
                ? 'bg-fuchsia-600/30 text-fuchsia-300'
                : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            title="เล่น Entrance Animation ทั้งหมดอีกครั้ง"
            onClick={() => setReplayKey((k) => k + 1)}
            className="flex items-center gap-1 rounded-lg bg-emerald-600/25 px-2.5 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-600 hover:text-white"
          >
            <Play className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">เล่นซ้ำ</span>
          </button>

          <button
            type="button"
            disabled={!selectedLayer || selectedLayer.locked}
            title="ปรับขนาดด่วน (Enter)"
            onClick={() => onOpenQuickTransform()}
            className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">ปรับขนาด (Enter)</span>
          </button>

          <button
            type="button"
            aria-label="แสดงหรือซ่อนตาราง Grid"
            title="แสดง/ซ่อนตาราง Grid"
            onClick={() =>
              dispatch({
                type: 'UPDATE_CANVAS',
                pageId: selectedPage.id,
                patch: { showGrid: !artboard.showGrid },
              })
            }
            className={`rounded-md p-1.5 ${
              artboard.showGrid ? 'bg-indigo-600/30 text-indigo-300' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Grid3x3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="เปิดหรือปิด Snap to Grid"
            title="เปิด/ปิด Snap to Grid"
            onClick={() =>
              dispatch({
                type: 'UPDATE_CANVAS',
                pageId: selectedPage.id,
                patch: { snapToGrid: !artboard.snapToGrid },
              })
            }
            className={`rounded-md p-1.5 ${
              artboard.snapToGrid ? 'bg-indigo-600/30 text-indigo-300' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            <Magnet className="h-3.5 w-3.5" />
          </button>

          <span className="mx-1 h-4 w-px bg-slate-700" />

          {/* Responsive Mode Toggle (Desktop / Tablet / Mobile) */}
          <div
            className="flex items-center gap-0.5 rounded-lg border border-slate-700 bg-slate-800/90 p-0.5"
            title="สลับดูขนาดหน้าจอแบบ Responsive"
          >
            {(
              [
                { id: 'desktop', icon: Monitor, label: 'Desktop (แก้ไขเต็ม)' },
                { id: 'tablet', icon: Tablet, label: 'Tablet (768px)' },
                { id: 'mobile', icon: Smartphone, label: 'Mobile (390px)' },
              ] as const
            ).map((vp) => (
              <button
                key={vp.id}
                type="button"
                aria-label={vp.label}
                title={vp.label}
                onClick={() => setDeviceView(vp.id)}
                className={`rounded-md p-1.5 transition ${
                  deviceView === vp.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <vp.icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>

          <span className="mx-1 h-4 w-px bg-slate-700" />

          <button
            type="button"
            aria-label="ซูมออก"
            title="ซูมออก (Ctrl + - หรือ Ctrl + ล้อเมาส์ลง)"
            onClick={() => setZoom((z) => Math.max(0.25, Math.round((z - 0.1) * 100) / 100))}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="รีเซ็ตซูม 85% (Ctrl + 0)"
            onClick={() => setZoom(0.85)}
            className="w-12 rounded-md py-1 text-center font-mono text-[11px] text-slate-300 hover:bg-slate-800"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            aria-label="ซูมเข้า"
            title="ซูมเข้า (Ctrl + + หรือ Ctrl + ล้อเมาส์ขึ้น)"
            onClick={() => setZoom((z) => Math.min(3, Math.round((z + 0.1) * 100) / 100))}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>

          <span className="mx-1 h-4 w-px bg-slate-700" />

          <button
            type="button"
            aria-label="ล้าง Layer ทั้งหมด"
            title="ล้าง Layer ทั้งหมด"
            onClick={() => {
              if (window.confirm('ต้องการล้าง Layer ทั้งหมดในหน้านี้หรือไม่?')) {
                dispatch({ type: 'CLEAR_CANVAS', pageId: selectedPage.id });
              }
            }}
            className="rounded-md p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Workspace Area */}
      <div
        onPointerDown={deviceView === 'desktop' ? handleWorkspacePointerDown : undefined}
        className="studio-scroll relative flex flex-1 items-start justify-center overflow-auto bg-[#0b1120] p-10 select-none"
      >
        {deviceView !== 'desktop' ? (
          <div className="flex flex-col items-center gap-4">
            {/* Responsive Preview Header Controls */}
            <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/95 px-3.5 py-2 text-xs shadow-lg">
              <span className="inline-flex items-center gap-1.5 font-bold text-indigo-300">
                {deviceView === 'tablet' ? (
                  <>
                    <Tablet className="h-3.5 w-3.5" /> Tablet • 768px
                  </>
                ) : (
                  <>
                    <Smartphone className="h-3.5 w-3.5" /> Mobile • 390px
                  </>
                )}
              </span>
              {deviceView === 'mobile' && (
                <>
                  <span className="h-4 w-px bg-slate-700" />
                  <div className="flex items-center gap-1 rounded-lg bg-slate-800 p-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({
                          type: 'UPDATE_CANVAS',
                          pageId: selectedPage.id,
                          patch: { mobileScale: 'fit' },
                        })
                      }
                      className={`rounded-md px-2 py-1 text-[11px] font-bold transition ${
                        artboard.mobileScale !== 'tall'
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      ย่อตามสัดส่วน (Fit)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({
                          type: 'UPDATE_CANVAS',
                          pageId: selectedPage.id,
                          patch: { mobileScale: 'tall' },
                        })
                      }
                      className={`rounded-md px-2 py-1 text-[11px] font-bold transition ${
                        artboard.mobileScale === 'tall'
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      สูงอ่านง่าย (4:5 Tall)
                    </button>
                  </div>
                </>
              )}
              <span className="h-4 w-px bg-slate-700" />
              <button
                type="button"
                onClick={() => setDeviceView('desktop')}
                className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-indigo-600 hover:text-white"
              >
                กลับโหมดแก้ไข (Desktop)
              </button>
            </div>

            {/* Responsive Device Frame (synced 1:1 with exported % & cqw CSS) */}
            <div
              style={{ width: deviceView === 'tablet' ? 768 : 390 }}
              className="overflow-hidden rounded-[28px] border-[8px] border-slate-800 bg-slate-900 shadow-2xl ring-1 ring-slate-600/60"
            >
              {deviceView === 'mobile' && (
                <div className="flex h-6 items-center justify-center bg-slate-900">
                  <div className="h-3 w-20 rounded-full bg-slate-800" />
                </div>
              )}
              <div
                style={{
                  aspectRatio:
                    deviceView === 'mobile' && artboard.mobileScale === 'tall'
                      ? '4 / 5'
                      : `${artboard.width} / ${artboard.height}`,
                  background: buildArtboardBgCss(artboard),
                  containerType: 'inline-size',
                }}
                className="relative w-full overflow-hidden"
              >
                {artboard.layers
                  .filter((l) => l.visible)
                  .map((layer) => {
                    const box = buildLayerPercentBox(layer, artboard);
                    const isSelected = selectedLayer?.id === layer.id;
                    const bg = buildBackgroundCss(
                      layer.fill,
                      layer.useGradient,
                      layer.gradientEnd,
                      layer.gradientAngle,
                    );
                    const filter = buildFilterCss(layer.filters);
                    const shadow = buildShadowCss(layer.shadow);
                    const clipPath = buildClipPathCss(layer.mask);
                    const animClass = getAnimationClass(layer.animation);
                    const enterClass = getEntranceClass(layer.entrance);
                    const hoverClass = getHoverClass(layer.hoverEffect);
                    const textShadow = buildTextShadowCss(layer.textShadow, layer.fill);
                    const radius =
                      layer.type === 'circle'
                        ? 9999
                        : layer.type === 'path'
                          ? 0
                          : layer.borderRadius;
                    const cqwFont = ((layer.fontSize / artboard.width) * 100).toFixed(2);
                    const motionCls = [enterClass, enterClass ? '' : animClass, hoverClass]
                      .filter(Boolean)
                      .join(' ');

                    return (
                      <div
                        key={`${layer.id}-${enterClass ? combinedReplayKey : 0}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          dispatch({ type: 'SELECT_LAYER', layerId: layer.id });
                        }}
                        style={{
                          position: 'absolute',
                          left: box.left,
                          top: box.top,
                          width: box.width,
                          height: box.height,
                          transform: buildTransformCss(layer),
                          opacity: layer.opacity,
                          mixBlendMode: layer.blendMode,
                          filter,
                          clipPath: clipPath !== 'none' ? clipPath : undefined,
                          backdropFilter:
                            layer.backdropBlur && layer.backdropBlur > 0
                              ? `blur(${layer.backdropBlur}px)`
                              : undefined,
                          borderRadius: radius,
                          boxShadow: layer.type !== 'path' ? shadow : 'none',
                          border:
                            layer.type !== 'path' && layer.strokeWidth > 0
                              ? `${layer.strokeWidth}px ${layer.strokeStyle} ${layer.strokeColor}`
                              : 'none',
                          background: layer.type !== 'path' ? bg : 'transparent',
                          animationDuration: enterClass ? `${layer.animDuration ?? 0.7}s` : undefined,
                          animationDelay:
                            enterClass && layer.animDelay ? `${layer.animDelay}ms` : undefined,
                          cursor: 'pointer',
                        }}
                        className={`${motionCls} ${isSelected ? 'ring-2 ring-indigo-500' : 'hover:ring-1 hover:ring-indigo-400/70'}`}
                      >
                        {layer.type === 'text' && (
                          <div
                            style={{
                              width: '100%',
                              height: '100%',
                              color: layer.color,
                              fontFamily: layer.fontFamily,
                              fontSize: `clamp(12px, ${cqwFont}cqw, ${layer.fontSize}px)`,
                              fontWeight: layer.fontWeight,
                              lineHeight: layer.lineHeight,
                              letterSpacing: layer.letterSpacing,
                              textAlign: layer.textAlign,
                              textShadow: textShadow !== 'none' ? textShadow : undefined,
                              whiteSpace: 'pre-wrap',
                              wordBreak: 'break-word',
                            }}
                          >
                            {layer.text}
                          </div>
                        )}
                        {layer.type === 'button' && (
                          <div
                            style={{
                              width: '100%',
                              height: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: layer.color,
                              fontFamily: layer.fontFamily,
                              fontSize: `clamp(12px, ${cqwFont}cqw, ${layer.fontSize}px)`,
                              fontWeight: layer.fontWeight,
                              letterSpacing: layer.letterSpacing,
                              textAlign: layer.textAlign,
                              textShadow: textShadow !== 'none' ? textShadow : undefined,
                            }}
                          >
                            {layer.text || 'ปุ่มกด'}
                          </div>
                        )}
                        {layer.type === 'sticker' && (
                          <div
                            style={{
                              width: '100%',
                              height: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: `clamp(24px, ${cqwFont}cqw, ${layer.fontSize}px)`,
                              lineHeight: 1,
                            }}
                          >
                            {layer.text || '✨'}
                          </div>
                        )}
                        {layer.type === 'image' &&
                          (layer.imageSrc ? (
                            <img
                              src={layer.imageSrc}
                              alt={layer.name}
                              style={{ width: '100%', height: '100%', objectFit: layer.imageFit }}
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center text-xs font-semibold text-slate-500">
                              <ImageIcon className="h-5 w-5 opacity-70" />
                              <span className="truncate">{layer.name}</span>
                            </div>
                          ))}
                        {layer.type === 'video' &&
                          (layer.imageSrc ? (
                            <video
                              src={layer.imageSrc}
                              autoPlay
                              loop
                              muted
                              playsInline
                              style={{ width: '100%', height: '100%', objectFit: layer.imageFit }}
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-2 text-center text-xs font-semibold text-slate-300">
                              <Play className="h-5 w-5 opacity-75" />
                              <span className="truncate">{layer.name}</span>
                            </div>
                          ))}
                        {layer.type === 'path' && layer.pathPoints.length > 0 && (
                          <svg
                            viewBox={`0 0 ${Math.max(1, layer.width)} ${Math.max(1, layer.height)}`}
                            style={{ width: '100%', height: '100%', overflow: 'visible' }}
                            preserveAspectRatio="none"
                          >
                            <path
                              d={buildSvgPathD(layer.pathPoints)}
                              fill="none"
                              stroke={layer.strokeColor}
                              strokeWidth={Math.max(1, layer.strokeWidth || 4)}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
            <p className="text-xs text-slate-400">
              คลิกเลือก Layer บนหน้าจอจำลองเพื่อปรับแต่งค่าด้านขวาแบบสดได้ทันที • แสดงผลตรงกับโค้ด HTML ที่ Export
            </p>
          </div>
        ) : (
        <div
          style={{
            width: artboard.width * zoom + (showRulers ? 24 : 0),
            height: artboard.height * zoom + (showRulers ? 24 : 0),
            position: 'relative',
            flexShrink: 0,
            paddingLeft: showRulers ? 24 : 0,
            paddingTop: showRulers ? 24 : 0,
          }}
        >
          {/* Photoshop-style Pixel Rulers */}
          {showRulers && (
            <>
              <div className="pointer-events-none absolute top-0 left-0 z-30 h-6 w-6 border-r border-b border-slate-700 bg-slate-900 text-center font-mono text-[9px] leading-6 text-slate-500">
                px
              </div>
              <div
                style={{ width: artboard.width * zoom }}
                className="pointer-events-none absolute top-0 left-6 z-20 h-6 overflow-hidden border-b border-slate-700 bg-slate-900/95"
              >
                {Array.from({ length: Math.floor(artboard.width / 100) + 1 }).map((_, idx) => (
                  <div
                    key={idx}
                    style={{ left: idx * 100 * zoom }}
                    className="absolute top-0 h-full border-l border-slate-600 pl-1 font-mono text-[9px] text-slate-400"
                  >
                    {idx * 100}
                  </div>
                ))}
              </div>
              <div
                style={{ height: artboard.height * zoom }}
                className="pointer-events-none absolute top-6 left-0 z-20 w-6 overflow-hidden border-r border-slate-700 bg-slate-900/95"
              >
                {Array.from({ length: Math.floor(artboard.height / 100) + 1 }).map((_, idx) => (
                  <div
                    key={idx}
                    style={{ top: idx * 100 * zoom }}
                    className="absolute left-0 w-full border-t border-slate-600 pl-0.5 font-mono text-[8px] text-slate-400"
                  >
                    {idx * 100}
                  </div>
                ))}
              </div>
            </>
          )}
          <div
            ref={artboardRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onDragStart={(e) => e.preventDefault()}
            onPointerCancel={() => {
              marqueeRef.current = null;
              setMarquee(null);
              setDrawingPoints([]);
            }}
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes('Files')) {
                e.preventDefault();
                setIsDragOverFile(true);
              }
            }}
            onDragLeave={() => setIsDragOverFile(false)}
            onDrop={(e) => void handleFileDrop(e)}
            onContextMenu={openCanvasContextMenu}
            style={{
              width: artboard.width,
              height: artboard.height,
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
              background: buildArtboardBgCss(artboard),
              cursor:
                isDrawingTool
                  ? 'crosshair'
                  : activeTool === 'select'
                    ? 'default'
                    : 'crosshair',
            }}
            className={`relative overflow-hidden rounded-lg shadow-2xl ${
              isDragOverFile ? 'ring-4 ring-cyan-400' : 'ring-1 ring-white/10'
            }`}
          >
            {isDragOverFile && (
              <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-indigo-950/65 text-2xl font-bold text-white backdrop-blur-xs">
                วาง GIF / รูปภาพ / วิดีโอ ลงตรงนี้ได้เลย!
              </div>
            )}
            {/* Optional Grid Overlay */}
            {gridBg && (
              <div
                style={{
                  backgroundImage: gridBg,
                  backgroundSize: `${artboard.gridSize}px ${artboard.gridSize}px`,
                }}
                className="pointer-events-none absolute inset-0"
              />
            )}

            {/* Helpful Empty Artboard State when Layers = 0 */}
            {artboard.layers.length === 0 && (
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-8">
                <div className="pointer-events-auto max-w-md rounded-2xl border border-slate-200 bg-white/95 p-6 text-center shadow-xl backdrop-blur-sm">
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    กระดานหน้า "{selectedPage.name}" ยังไม่มี Layer
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    ดึงหัวข้อ ข้อความ ปุ่ม และสีธีมจริงจากหน้าเว็บมาเริ่มปรับแต่งได้ทันที หรือเลือกเพิ่มองค์ประกอบเอง
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      dispatch({ type: 'SYNC_CANVAS_FROM_PAGE', pageId: selectedPage.id })
                    }
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:from-emerald-400 hover:to-teal-400"
                  >
                    <LayoutTemplate className="h-4 w-4" />
                    <span>ดึงดีไซน์จากหน้า "{selectedPage.name}" มาปรับแต่ง</span>
                  </button>
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({ type: 'ADD_LAYER', pageId: selectedPage.id, layerType: 'text' })
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50"
                    >
                      + ข้อความ
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({ type: 'ADD_LAYER', pageId: selectedPage.id, layerType: 'rect' })
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50"
                    >
                      + กล่อง
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({ type: 'ADD_LAYER', pageId: selectedPage.id, layerType: 'button' })
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50"
                    >
                      + ปุ่มลิงก์
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Subtle Permanent Center Crosshair (helps feel exact alignment at a glance) */}
            {showCenterGuides && (
              <>
                <div
                  style={{ left: artboard.width / 2 }}
                  className="pointer-events-none absolute inset-y-0 z-10 w-0 -translate-x-1/2 border-l border-dashed border-fuchsia-500/35"
                />
                <div
                  style={{ top: artboard.height / 2 }}
                  className="pointer-events-none absolute inset-x-0 z-10 h-0 -translate-y-1/2 border-t border-dashed border-fuchsia-500/35"
                />
                <span
                  style={{ left: artboard.width / 2 }}
                  className="pointer-events-none absolute top-1 z-10 -translate-x-1/2 rounded bg-fuchsia-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold text-fuchsia-700/80"
                >
                  กลาง
                </span>
              </>
            )}

            {/* Figma-style Smart Alignment Guides (artboard center + layer edges/centers) */}
            {guides.map((g, idx) =>
              g.axis === 'v' ? (
                <div
                  key={`gv-${idx}`}
                  style={{
                    left: g.pos,
                    top: Math.max(0, g.from),
                    height: Math.max(2, Math.min(artboard.height, g.to) - Math.max(0, g.from)),
                  }}
                  className={`pointer-events-none absolute z-50 w-[1.5px] -translate-x-1/2 ${
                    g.kind === 'center'
                      ? 'bg-fuchsia-500 shadow-[0_0_8px_rgba(217,70,239,0.85)]'
                      : 'bg-pink-500 shadow-[0_0_6px_rgba(236,72,153,0.8)]'
                  }`}
                />
              ) : (
                <div
                  key={`gh-${idx}`}
                  style={{
                    top: g.pos,
                    left: Math.max(0, g.from),
                    width: Math.max(2, Math.min(artboard.width, g.to) - Math.max(0, g.from)),
                  }}
                  className={`pointer-events-none absolute z-50 h-[1.5px] -translate-y-1/2 ${
                    g.kind === 'center'
                      ? 'bg-fuchsia-500 shadow-[0_0_8px_rgba(217,70,239,0.85)]'
                      : 'bg-pink-500 shadow-[0_0_6px_rgba(236,72,153,0.8)]'
                  }`}
                />
              ),
            )}

            {/* Live Spacing px Indicators between aligned siblings */}
            {spacingGuides.map((sg, idx) =>
              sg.axis === 'h' ? (
                <div
                  key={`sg-h-${idx}`}
                  style={{ left: sg.x1, top: sg.y1, width: Math.max(1, sg.x2 - sg.x1) }}
                  className="pointer-events-none absolute z-[64] h-px bg-cyan-500 shadow-[0_0_4px_rgba(6,182,212,0.8)]"
                >
                  <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded bg-cyan-600 px-1 py-0.5 font-mono text-[9px] font-bold whitespace-nowrap text-white shadow">
                    {sg.distance}px
                  </span>
                </div>
              ) : (
                <div
                  key={`sg-v-${idx}`}
                  style={{ left: sg.x1, top: sg.y1, height: Math.max(1, sg.y2 - sg.y1) }}
                  className="pointer-events-none absolute z-[64] w-px bg-cyan-500 shadow-[0_0_4px_rgba(6,182,212,0.8)]"
                >
                  <span className="absolute top-1/2 left-1.5 -translate-y-1/2 rounded bg-cyan-600 px-1 py-0.5 font-mono text-[9px] font-bold whitespace-nowrap text-white shadow">
                    {sg.distance}px
                  </span>
                </div>
              ),
            )}

            {/* Live Snap / Dimension Pill while moving or resizing */}
            {snapBadge && (
              <div
                style={{ left: snapBadge.x, top: snapBadge.y }}
                className="pointer-events-none absolute z-[65] -translate-x-1/2 -translate-y-full rounded-full bg-fuchsia-600 px-2.5 py-0.5 font-mono text-[11px] font-bold whitespace-nowrap text-white shadow-lg"
              >
                {snapBadge.text}
              </div>
            )}

            {/* Render Layers */}
            {artboard.layers.map((layer) => {
              if (!layer.visible) return null;
              const isSelected = selectedLayerIds.includes(layer.id) || selectedLayer?.id === layer.id;
              const isEditing = editingTextId === layer.id;
              const bg = buildBackgroundCss(
                layer.fill,
                layer.useGradient,
                layer.gradientEnd,
                layer.gradientAngle,
              );
              const filter = buildFilterCss(layer.filters);
              const shadow = buildShadowCss(layer.shadow);
              const clipPath = buildClipPathCss(layer.mask);
              const animClass = getAnimationClass(layer.animation);
              const enterClass = getEntranceClass(layer.entrance);
              const hoverClass = getHoverClass(layer.hoverEffect);
              const textShadow = buildTextShadowCss(layer.textShadow, layer.fill);
              const activeMotion = [enterClass, enterClass ? '' : animClass, hoverClass]
                .filter(Boolean)
                .join(' ');
              const radius =
                layer.type === 'circle'
                  ? 9999
                  : layer.type === 'path'
                    ? 0
                    : layer.borderRadius;

              return (
                <div
                  key={`${layer.id}-${enterClass ? combinedReplayKey : 0}`}
                  data-studio-layer={layer.id}
                  onPointerDown={(e) => startLayerMove(e, layer)}
                  onContextMenu={(e) => openLayerContextMenu(e, layer)}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (
                      (layer.type === 'text' || layer.type === 'button' || layer.type === 'sticker') &&
                      !layer.locked
                    ) {
                      setEditingTextId(layer.id);
                    }
                  }}
                  style={{
                    position: 'absolute',
                    left: layer.x,
                    top: layer.y,
                    width: layer.width,
                    height: layer.height,
                    transform: buildTransformCss(layer),
                    opacity: layer.opacity,
                    mixBlendMode: layer.blendMode,
                    animationDuration: enterClass ? `${layer.animDuration ?? 0.7}s` : undefined,
                    animationDelay: enterClass && layer.animDelay ? `${layer.animDelay}ms` : undefined,
                    cursor: layer.locked ? 'not-allowed' : isDrawingTool ? 'crosshair' : 'move',
                    userSelect: isEditing ? 'text' : 'none',
                  }}
                  className={`${activeMotion} ${isSelected ? 'ring-2 ring-indigo-500' : 'hover:ring-1 hover:ring-indigo-400/70'}`}
                >
                  {/* Inner visual surface so clip-path/filter never clip selection handles */}
                  <div
                    style={{
                      width: '100%',
                      height: '100%',
                      filter,
                      clipPath: clipPath !== 'none' ? clipPath : undefined,
                      backdropFilter:
                        layer.backdropBlur && layer.backdropBlur > 0
                          ? `blur(${layer.backdropBlur}px)`
                          : undefined,
                      borderRadius: radius,
                      boxShadow: layer.type !== 'path' ? shadow : 'none',
                      border:
                        layer.type !== 'path' && layer.strokeWidth > 0
                          ? `${layer.strokeWidth}px ${layer.strokeStyle} ${layer.strokeColor}`
                          : 'none',
                      background: layer.type !== 'path' ? bg : 'transparent',
                    }}
                  >
                  {/* Layer Body */}
                  {layer.type === 'text' &&
                    (isEditing ? (
                      <textarea
                        autoFocus
                        value={layer.text}
                        onChange={(e) =>
                          dispatch({
                            type: 'UPDATE_LAYER',
                            pageId: selectedPage.id,
                            layerId: layer.id,
                            patch: { text: e.target.value },
                          })
                        }
                        onBlur={() => setEditingTextId(null)}
                        style={{
                          color: layer.color,
                          fontFamily: layer.fontFamily,
                          fontSize: layer.fontSize,
                          fontWeight: layer.fontWeight,
                          lineHeight: layer.lineHeight,
                          letterSpacing: layer.letterSpacing,
                          textAlign: layer.textAlign,
                        }}
                        className="h-full w-full resize-none bg-transparent p-0 outline-none"
                      />
                    ) : (
                      <div
                        style={{
                          color: layer.color,
                          fontFamily: layer.fontFamily,
                          fontSize: layer.fontSize,
                          fontWeight: layer.fontWeight,
                          lineHeight: layer.lineHeight,
                          letterSpacing: layer.letterSpacing,
                          textAlign: layer.textAlign,
                          textShadow: textShadow !== 'none' ? textShadow : undefined,
                          whiteSpace: 'pre-wrap',
                          wordBreak: 'break-word',
                        }}
                        className="h-full w-full"
                      >
                        {layer.text}
                      </div>
                    ))}

                  {layer.type === 'button' &&
                    (isEditing ? (
                      <input
                        autoFocus
                        value={layer.text}
                        onChange={(e) =>
                          dispatch({
                            type: 'UPDATE_LAYER',
                            pageId: selectedPage.id,
                            layerId: layer.id,
                            patch: { text: e.target.value },
                          })
                        }
                        onBlur={() => setEditingTextId(null)}
                        onKeyDown={(e) => e.key === 'Enter' && setEditingTextId(null)}
                        style={{ color: layer.color, fontSize: layer.fontSize, fontWeight: layer.fontWeight }}
                        className="h-full w-full bg-transparent text-center outline-none"
                      />
                    ) : (
                      <div
                        style={{
                          color: layer.color,
                          fontFamily: layer.fontFamily,
                          fontSize: layer.fontSize,
                          fontWeight: layer.fontWeight,
                          letterSpacing: layer.letterSpacing,
                          textShadow: textShadow !== 'none' ? textShadow : undefined,
                        }}
                        className="flex h-full w-full items-center justify-center"
                      >
                        {layer.text || 'ปุ่มกด'}
                      </div>
                    ))}

                  {layer.type === 'image' && (
                    <div
                      style={{ borderRadius: radius }}
                      className="h-full w-full overflow-hidden"
                    >
                      {layer.imageSrc ? (
                        <img
                          src={layer.imageSrc}
                          alt={layer.name}
                          draggable={false}
                          style={{ objectFit: layer.imageFit }}
                          className="h-full w-full"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">
                          {layer.name}
                        </div>
                      )}
                    </div>
                  )}

                  {layer.type === 'video' && (
                    <div
                      style={{ borderRadius: radius }}
                      className="h-full w-full overflow-hidden"
                    >
                      {layer.imageSrc ? (
                        <video
                          src={layer.imageSrc}
                          autoPlay
                          loop
                          muted
                          playsInline
                          style={{ objectFit: layer.imageFit }}
                          className="pointer-events-none h-full w-full"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
                          {layer.name}
                        </div>
                      )}
                    </div>
                  )}

                  {layer.type === 'sticker' &&
                    (isEditing ? (
                      <input
                        autoFocus
                        value={layer.text}
                        onChange={(e) =>
                          dispatch({
                            type: 'UPDATE_LAYER',
                            pageId: selectedPage.id,
                            layerId: layer.id,
                            patch: { text: e.target.value },
                          })
                        }
                        onBlur={() => setEditingTextId(null)}
                        onKeyDown={(e) => e.key === 'Enter' && setEditingTextId(null)}
                        style={{ fontSize: Math.min(layer.fontSize, 64) }}
                        className="h-full w-full bg-transparent text-center outline-none"
                      />
                    ) : (
                      <div
                        style={{ fontSize: layer.fontSize, lineHeight: 1 }}
                        className="flex h-full w-full items-center justify-center select-none"
                      >
                        {layer.text || '✨'}
                      </div>
                    ))}

                  {layer.type === 'path' && (
                    <svg
                      viewBox={`0 0 ${Math.max(1, layer.width)} ${Math.max(1, layer.height)}`}
                      className="h-full w-full overflow-visible"
                      preserveAspectRatio="none"
                    >
                      <path
                        d={buildSvgPathD(layer.pathPoints)}
                        fill="none"
                        stroke={layer.strokeColor}
                        strokeWidth={Math.max(1, layer.strokeWidth || 4)}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  </div>

                  {/* Linked Badge (unclipped) */}
                  {layer.targetPageId && (
                    <span className="pointer-events-none absolute -bottom-5 left-0 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-white shadow">
                      → {project.pages.find((p) => p.id === layer.targetPageId)?.name ?? 'ลิงก์'}
                    </span>
                  )}

                  {/* Resize & Rotate Handles */}
                  {isSelected && !layer.locked && !isEditing && (
                    <>
                      <button
                        type="button"
                        onPointerDown={(e) => startRotate(e, layer)}
                        title="ลากเพื่อหมุน (กด Shift เพื่อล็อกทีละ 15°)"
                        className="absolute -top-8 left-1/2 flex h-5 w-5 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border border-indigo-500 bg-white text-indigo-600 shadow"
                      >
                        <RotateCw className="h-3 w-3" />
                      </button>
                      <span className="pointer-events-none absolute -top-3.5 left-1/2 h-3.5 w-px -translate-x-1/2 bg-indigo-500" />
                      {RESIZE_HANDLES.map((h) => (
                        <div
                          key={h.id}
                          onPointerDown={(e) => startResize(e, layer, h.id)}
                          style={{ cursor: h.cursor }}
                          className={`absolute h-3 w-3 rounded-sm border-2 border-indigo-600 bg-white shadow-xs ${h.cls}`}
                        />
                      ))}
                    </>
                  )}
                </div>
              );
            })}

            {/* Live Freehand Drawing Preview */}
            {drawingPoints.length > 0 && (
              <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
                <path
                  d={buildSvgPathD(drawingPoints)}
                  fill="none"
                  stroke={brushColor}
                  strokeWidth={brushWidth}
                  opacity={activeTool === 'highlighter' ? 0.42 : 1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </div>
        </div>
        )}
      </div>

      {/* Live Marquee Drag-Selection Rectangle (works across dark margin, rulers, and artboard) */}
      {marquee &&
        (Math.abs(marquee.curClientX - marquee.startClientX) >= 2 ||
          Math.abs(marquee.curClientY - marquee.startClientY) >= 2) && (
          <div
            style={{
              left: Math.min(marquee.startClientX, marquee.curClientX),
              top: Math.min(marquee.startClientY, marquee.curClientY),
              width: Math.abs(marquee.curClientX - marquee.startClientX),
              height: Math.abs(marquee.curClientY - marquee.startClientY),
            }}
            className="pointer-events-none fixed z-[90] rounded-[2px] border-2 border-indigo-400 bg-indigo-500/20 shadow-[0_0_0_1px_rgba(255,255,255,0.25)]"
          />
        )}

      {/* Bottom status bar */}
      <div className="flex h-8 shrink-0 items-center justify-between border-t border-slate-700/80 bg-[#1e2128] px-4 text-xs text-slate-300">
        <span>
          {selectedLayerIds.length > 1
            ? `เลือกอยู่ ${selectedLayerIds.length} Layers • ลากย้ายหรือกด Delete ลบพร้อมกันได้ (3+ ชิ้นกดกระจาย ↔/↕ ด้านบน)`
            : isDrawingTool
              ? `โหมด${activeTool === 'highlighter' ? 'ไฮไลต์' : 'พู่กัน'}: ลากวาดบนกระดานได้เลย • กด V เพื่อกลับโหมดเลือก`
              : activeTool === 'select'
                ? 'ลากคลุมหรือ Shift+คลิก เลือกหลายอัน • Enter ปรับขนาดด่วน • คลิกขวาเปิดเมนู • Delete ลบ'
                : `คลิกบนกระดานเพื่อวาง "${activeTool}"`}
        </span>
        <span className="font-mono font-semibold text-indigo-300">{artboard.layers.length} layers</span>
      </div>

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={contextMenu.items}
          variant="dark"
          onClose={() => setContextMenu(null)}
        />
      )}
    </main>
  );
}
