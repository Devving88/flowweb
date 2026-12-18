import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  SelectionMode,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type NodeChange,
} from '@xyflow/react';
import {
  BoxSelect,
  Code2,
  Copy,
  Eye,
  FilePlus2,
  Hand,
  Home,
  Info,
  LayoutGrid,
  LayoutTemplate,
  Link2Off,
  Paintbrush,
  Plus,
  Redo2,
  Sparkles,
  StickyNote,
  Trash2,
  Undo2,
  Unlink,
  X,
} from 'lucide-react';
import { PAGE_TEMPLATES, type PageTemplateKey } from '../../data/blockCatalog';
import { getPageFilename } from '../../lib/slug';
import { useProjectStore } from '../../store/useProjectStore';
import { extractPageLinkAnchors, type StickyNoteColor } from '../../types/schema';
import { ContextMenu, type ContextMenuItem } from '../ui/ContextMenu';
import { FlowLinkEdge, type FlowEdgeStyle, type FlowLinkEdgeType } from './FlowLinkEdge';
import { PageNodeCard, type FlowPageNode } from './PageNodeCard';
import { StickyNoteCard, type FlowStickyNoteNode } from './StickyNoteCard';

type FlowAnyNode = FlowPageNode | FlowStickyNoteNode;

const nodeTypes = {
  pageNode: PageNodeCard,
  stickyNote: StickyNoteCard,
};

const edgeTypes = {
  flowLink: FlowLinkEdge,
};

interface FlowCanvasProps {
  onOpenBuilder: (pageId: string) => void;
  onOpenStudio: (pageId: string) => void;
  onOpenPreview: (pageId: string) => void;
  onOpenCode: () => void;
}

type FlowMenuState = {
  x: number;
  y: number;
  items: ContextMenuItem[];
};

function FlowCanvasInner({
  onOpenBuilder,
  onOpenStudio,
  onOpenPreview,
  onOpenCode,
}: FlowCanvasProps) {
  const { project, selectedPage, canUndo, canRedo, dispatch } = useProjectStore();
  const { screenToFlowPosition, fitView } = useReactFlow();
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const [edgeStyle, setEdgeStyle] = useState<FlowEdgeStyle>('smoothstep');
  const [edgeFilter, setEdgeFilter] = useState<'clean' | 'cta' | 'all'>('clean');
  const [interactionMode, setInteractionMode] = useState<'select' | 'pan'>('select');
  const [contextMenu, setContextMenu] = useState<FlowMenuState | null>(null);

  const targetNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const p of project.pages) {
      map[p.id] = p.name;
    }
    return map;
  }, [project.pages]);

  const handleDeletePage = useCallback(
    (pageId: string) => {
      const target = project.pages.find((p) => p.id === pageId);
      if (!target) return;
      if (window.confirm(`ต้องการลบหน้า "${target.name}" หรือไม่? เส้นเชื่อมที่ชี้มายังหน้านี้จะถูกยกเลิก`)) {
        dispatch({ type: 'DELETE_PAGE', pageId });
      }
    },
    [dispatch, project.pages],
  );

  const handleNoteText = useCallback(
    (noteId: string, text: string) => {
      dispatch({ type: 'UPDATE_NOTE', noteId, patch: { text }, recordHistory: false });
    },
    [dispatch],
  );

  const handleNoteColor = useCallback(
    (noteId: string, color: StickyNoteColor) => {
      dispatch({ type: 'UPDATE_NOTE', noteId, patch: { color } });
    },
    [dispatch],
  );

  const handleNoteVote = useCallback(
    (noteId: string) => {
      const target = (project.notes ?? []).find((n) => n.id === noteId);
      if (!target) return;
      dispatch({ type: 'UPDATE_NOTE', noteId, patch: { votes: (target.votes ?? 0) + 1 } });
    },
    [dispatch, project.notes],
  );

  const handleDeleteNote = useCallback(
    (noteId: string) => {
      dispatch({ type: 'DELETE_NOTE', noteId });
    },
    [dispatch],
  );

  const derivedNodes = useMemo<FlowAnyNode[]>(() => {
    const pageNodes: FlowPageNode[] = project.pages.map((page) => ({
      id: page.id,
      type: 'pageNode',
      position: page.position,
      data: {
        page,
        isSelected: selectedPage?.id === page.id,
        canDelete: project.pages.length > 1,
        targetNameMap,
        onEditPage: onOpenBuilder,
        onDeletePage: handleDeletePage,
      },
    }));
    const noteNodes: FlowStickyNoteNode[] = (project.notes ?? []).map((note) => ({
      id: note.id,
      type: 'stickyNote',
      position: note.position,
      data: {
        note,
        onChangeText: handleNoteText,
        onChangeColor: handleNoteColor,
        onVote: handleNoteVote,
        onDelete: handleDeleteNote,
      },
    }));
    return [...pageNodes, ...noteNodes];
  }, [
    project.pages,
    project.notes,
    selectedPage?.id,
    targetNameMap,
    onOpenBuilder,
    handleDeletePage,
    handleNoteText,
    handleNoteColor,
    handleNoteVote,
    handleDeleteNote,
  ]);

  const [nodes, setNodes, onNodesChange] = useNodesState<FlowAnyNode>(derivedNodes);

  useEffect(() => {
    setNodes((prev) => {
      const selectedIds = new Set(prev.filter((n) => n.selected).map((n) => n.id));
      return derivedNodes.map((n) => (selectedIds.has(n.id) ? { ...n, selected: true } : n));
    });
  }, [derivedNodes, setNodes]);

  const handleDisconnectLink = useCallback(
    (sourcePageId: string, handleIds: string[]) => {
      for (const handleId of handleIds) {
        if (handleId === 'page-out') continue;
        dispatch({ type: 'DISCONNECT_LINK', sourcePageId, handleId });
      }
    },
    [dispatch],
  );

  const handleChangeLinkTarget = useCallback(
    (sourcePageId: string, handleIds: string[], nextTargetPageId: string) => {
      for (const handleId of handleIds) {
        if (handleId === 'page-out') continue;
        dispatch({
          type: 'CONNECT_LINK',
          sourcePageId,
          handleId,
          targetPageId: nextTargetPageId,
        });
      }
    },
    [dispatch],
  );

  const pageSummaries = useMemo(
    () => project.pages.map((p) => ({ id: p.id, name: p.name })),
    [project.pages],
  );

  const edges = useMemo<FlowLinkEdgeType[]>(() => {
    const list: FlowLinkEdgeType[] = [];

    if (edgeFilter === 'clean') {
      // Bundle multiple CTA/Form links between the same pair of pages into 1 clean line!
      const bundles = new Map<
        string,
        {
          sourcePageId: string;
          targetPageId: string;
          handles: string[];
          labels: string[];
          kind: 'cta' | 'form';
        }
      >();
      for (const page of project.pages) {
        const anchors = extractPageLinkAnchors(page);
        for (const anchor of anchors) {
          if (!anchor.targetPageId || anchor.targetPageId === page.id) continue;
          if (anchor.kind === 'link') continue; // Skip repetitive Navbar/Footer links
          const targetExists = project.pages.some((p) => p.id === anchor.targetPageId);
          if (!targetExists) continue;
          const key = `${page.id}-->${anchor.targetPageId}`;
          const existing = bundles.get(key);
          if (existing) {
            existing.handles.push(anchor.handleId);
            existing.labels.push(anchor.label);
            if (anchor.kind === 'form') existing.kind = 'form';
          } else {
            bundles.set(key, {
              sourcePageId: page.id,
              targetPageId: anchor.targetPageId,
              handles: [anchor.handleId],
              labels: [anchor.label],
              kind: anchor.kind === 'form' ? 'form' : 'cta',
            });
          }
        }
      }
      for (const [key, b] of bundles.entries()) {
        const strokeColor = b.kind === 'form' ? '#e11d48' : '#4f46e5';
        const targetName = targetNameMap[b.targetPageId] ?? '';
        list.push({
          id: `bundle::${key}`,
          type: 'flowLink',
          source: b.sourcePageId,
          sourceHandle: 'page-out',
          target: b.targetPageId,
          targetHandle: 'page-in',
          animated: b.kind === 'form',
          interactionWidth: 28,
          reconnectable: true,
          style: {
            stroke: strokeColor,
            strokeWidth: 2.6,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: strokeColor,
            width: 20,
            height: 20,
          },
          data: {
            sourcePageId: b.sourcePageId,
            sourceHandle: 'page-out',
            bundledHandles: b.handles,
            targetPageId: b.targetPageId,
            label:
              b.handles.length > 1
                ? `→ ${targetName} (${b.handles.length} จุด)`
                : b.labels[0],
            kind: b.kind,
            strokeColor,
            edgeStyle,
            count: b.handles.length,
            pages: pageSummaries,
            onDelete: handleDisconnectLink,
            onChangeTarget: handleChangeLinkTarget,
          },
        });
      }
      return list;
    }

    for (const page of project.pages) {
      const anchors = extractPageLinkAnchors(page);
      for (const anchor of anchors) {
        if (!anchor.targetPageId) continue;
        if (anchor.targetPageId === page.id) continue;
        if (edgeFilter === 'cta' && anchor.kind === 'link') continue;
        const targetExists = project.pages.some((p) => p.id === anchor.targetPageId);
        if (!targetExists) continue;

        const strokeColor =
          anchor.kind === 'form' ? '#e11d48' : anchor.kind === 'cta' ? '#4f46e5' : '#64748b';

        list.push({
          id: `${page.id}::${anchor.handleId}::${anchor.targetPageId}`,
          type: 'flowLink',
          source: page.id,
          sourceHandle: anchor.handleId,
          target: anchor.targetPageId,
          targetHandle: 'page-in',
          animated: anchor.kind === 'form',
          interactionWidth: 28,
          reconnectable: true,
          style: {
            stroke: strokeColor,
            strokeWidth: anchor.kind === 'link' ? 1.5 : 2.5,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: strokeColor,
            width: 18,
            height: 18,
          },
          data: {
            sourcePageId: page.id,
            sourceHandle: anchor.handleId,
            targetPageId: anchor.targetPageId,
            label: anchor.label,
            kind: anchor.kind,
            strokeColor,
            edgeStyle,
            pages: pageSummaries,
            onDelete: handleDisconnectLink,
            onChangeTarget: handleChangeLinkTarget,
          },
        });
      }
    }
    return list;
  }, [
    project.pages,
    pageSummaries,
    edgeStyle,
    edgeFilter,
    targetNameMap,
    handleDisconnectLink,
    handleChangeLinkTarget,
  ]);

  const lastDragPosRef = useRef<Record<string, { x: number; y: number }>>({});

  const handleNodesChange = useCallback(
    (changes: NodeChange<FlowAnyNode>[]) => {
      onNodesChange(changes);
      const pageMoves: Array<{ pageId: string; position: { x: number; y: number } }> = [];
      const noteMoves: Array<{ noteId: string; position: { x: number; y: number } }> = [];

      for (const change of changes) {
        if (change.type === 'position') {
          if (change.position) {
            lastDragPosRef.current[change.id] = {
              x: Math.round(change.position.x),
              y: Math.round(change.position.y),
            };
          }
          if (change.dragging === false) {
            const finalPos = lastDragPosRef.current[change.id];
            if (finalPos) {
              const isNote = (project.notes ?? []).some((n) => n.id === change.id);
              if (isNote) {
                noteMoves.push({ noteId: change.id, position: finalPos });
              } else {
                pageMoves.push({ pageId: change.id, position: finalPos });
              }
              delete lastDragPosRef.current[change.id];
            }
          }
        }
      }

      if (pageMoves.length > 0 || noteMoves.length > 0) {
        dispatch({ type: 'MOVE_FLOW_ITEMS', pageMoves, noteMoves });
      }
    },
    [dispatch, onNodesChange, project.notes],
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || !connection.sourceHandle) return;
      if (connection.sourceHandle === 'page-out') return;
      dispatch({
        type: 'CONNECT_LINK',
        sourcePageId: connection.source,
        handleId: connection.sourceHandle,
        targetPageId: connection.target,
      });
    },
    [dispatch],
  );

  const handleReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      const bundled = (oldEdge.data as { bundledHandles?: string[] } | undefined)?.bundledHandles;
      if (bundled && bundled.length > 0 && newConnection.target) {
        for (const handleId of bundled) {
          dispatch({
            type: 'CONNECT_LINK',
            sourcePageId: oldEdge.source,
            handleId,
            targetPageId: newConnection.target,
          });
        }
        return;
      }
      if (oldEdge.source && oldEdge.sourceHandle && oldEdge.sourceHandle !== 'page-out') {
        if (
          newConnection.source === oldEdge.source &&
          newConnection.sourceHandle === oldEdge.sourceHandle &&
          newConnection.target
        ) {
          dispatch({
            type: 'CONNECT_LINK',
            sourcePageId: oldEdge.source,
            handleId: oldEdge.sourceHandle,
            targetPageId: newConnection.target,
          });
          return;
        }
        dispatch({
          type: 'DISCONNECT_LINK',
          sourcePageId: oldEdge.source,
          handleId: oldEdge.sourceHandle,
        });
      }
      if (
        newConnection.source &&
        newConnection.sourceHandle &&
        newConnection.sourceHandle !== 'page-out' &&
        newConnection.target
      ) {
        dispatch({
          type: 'CONNECT_LINK',
          sourcePageId: newConnection.source,
          handleId: newConnection.sourceHandle,
          targetPageId: newConnection.target,
        });
      }
    },
    [dispatch],
  );

  const handleNodesDelete = useCallback(
    (deletedNodes: FlowAnyNode[]) => {
      const noteIds = deletedNodes
        .filter((n) => n.type === 'stickyNote')
        .map((n) => n.id);
      const pageIds = deletedNodes
        .filter((n) => n.type === 'pageNode')
        .map((n) => n.id);

      if (noteIds.length > 0) {
        dispatch({ type: 'DELETE_NOTES', noteIds });
      }

      if (pageIds.length > 0) {
        const remainingCount = project.pages.length - pageIds.length;
        const allowedPageIds = remainingCount >= 1 ? pageIds : pageIds.slice(0, project.pages.length - 1);
        for (const pid of allowedPageIds) {
          dispatch({ type: 'DELETE_PAGE', pageId: pid });
        }
        // Re-sync nodes immediately if React Flow hid the last remaining page
        if (remainingCount < 1) {
          setNodes((prev) => {
            const selectedIds = new Set(prev.filter((n) => n.selected).map((n) => n.id));
            return derivedNodes.map((n) => (selectedIds.has(n.id) ? { ...n, selected: true } : n));
          });
        }
      }
    },
    [derivedNodes, dispatch, project.pages.length, setNodes],
  );

  const handleEdgesDelete = useCallback(
    (deletedEdges: Edge[]) => {
      for (const edge of deletedEdges) {
        const bundled = (edge.data as { bundledHandles?: string[] } | undefined)?.bundledHandles;
        if (bundled && bundled.length > 0) {
          for (const handleId of bundled) {
            dispatch({
              type: 'DISCONNECT_LINK',
              sourcePageId: edge.source,
              handleId,
            });
          }
          continue;
        }
        if (edge.source && edge.sourceHandle && edge.sourceHandle !== 'page-out') {
          dispatch({
            type: 'DISCONNECT_LINK',
            sourcePageId: edge.source,
            handleId: edge.sourceHandle,
          });
        }
      }
    },
    [dispatch],
  );

  const handleAddPage = useCallback(
    (template: PageTemplateKey, pos?: { x: number; y: number }) => {
      const count = project.pages.length;
      dispatch({
        type: 'ADD_PAGE',
        template,
        position: pos ?? {
          x: 100 + (count % 3) * 380,
          y: 80 + Math.floor(count / 3) * 360,
        },
      });
      setShowTemplateMenu(false);
    },
    [dispatch, project.pages.length],
  );

  const handleNodeContextMenu = useCallback(
    (e: React.MouseEvent, node: FlowAnyNode) => {
      if (node.type === 'stickyNote') {
        e.preventDefault();
        e.stopPropagation();
        setContextMenu({
          x: e.clientX,
          y: e.clientY,
          items: [
            { id: 'hdr', header: 'Sticky Note' },
            {
              id: 'del-note',
              label: 'ลบโน้ตนี้',
              icon: <Trash2 className="h-4 w-4" />,
              danger: true,
              onSelect: () => dispatch({ type: 'DELETE_NOTE', noteId: node.id }),
            },
          ],
        });
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      const page = project.pages.find((p) => p.id === node.id);
      if (!page) return;
      dispatch({ type: 'SELECT_PAGE', pageId: page.id });
      const filename = getPageFilename(page);
      const outCount = extractPageLinkAnchors(page).filter((a) => Boolean(a.targetPageId)).length;

      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        items: [
          { id: 'hdr', header: `${page.name} (${filename})` },
          {
            id: 'edit-builder',
            label: 'แต่งหน้าเว็บ (Section Builder)',
            icon: <LayoutTemplate className="h-3.5 w-3.5" />,
            onSelect: () => onOpenBuilder(page.id),
          },
          {
            id: 'edit-studio',
            label: 'เปิดในสตูดิโออิสระ (Photoshop)',
            icon: <Paintbrush className="h-3.5 w-3.5" />,
            onSelect: () => onOpenStudio(page.id),
          },
          {
            id: 'preview-page',
            label: 'ดูตัวอย่างหน้านี้ (Preview)',
            icon: <Eye className="h-3.5 w-3.5" />,
            onSelect: () => onOpenPreview(page.id),
          },
          { id: 'div-1', divider: true },
          {
            id: 'dup-page',
            label: 'ทำสำเนาหน้านี้ (Duplicate)',
            icon: <Copy className="h-3.5 w-3.5" />,
            onSelect: () => dispatch({ type: 'DUPLICATE_PAGE', pageId: page.id }),
          },
          {
            id: 'copy-filename',
            label: `คัดลอกชื่อไฟล์ (${filename})`,
            icon: <Code2 className="h-3.5 w-3.5" />,
            onSelect: () => {
              void navigator.clipboard?.writeText(filename);
            },
          },
          {
            id: 'set-home',
            label: 'ตั้งเป็นหน้าแรก (index.html)',
            icon: <Home className="h-3.5 w-3.5" />,
            disabled: page.isHome,
            onSelect: () => dispatch({ type: 'SET_HOME_PAGE', pageId: page.id }),
          },
          { id: 'div-2', divider: true },
          {
            id: 'clear-links',
            label: `ยกเลิกเส้นเชื่อมขาออก (${outCount})`,
            icon: <Link2Off className="h-3.5 w-3.5" />,
            disabled: outCount === 0,
            onSelect: () => dispatch({ type: 'CLEAR_PAGE_OUTGOING_LINKS', pageId: page.id }),
          },
          {
            id: 'delete-page',
            label: 'ลบหน้านี้',
            icon: <Trash2 className="h-3.5 w-3.5" />,
            shortcut: 'Del',
            danger: true,
            disabled: project.pages.length <= 1,
            onSelect: () => handleDeletePage(page.id),
          },
        ],
      });
    },
    [
      dispatch,
      handleDeletePage,
      onOpenBuilder,
      onOpenPreview,
      onOpenStudio,
      project.pages,
    ],
  );

  const handleEdgeContextMenu = useCallback(
    (e: React.MouseEvent, edge: Edge) => {
      e.preventDefault();
      e.stopPropagation();
      const sourceName = targetNameMap[edge.source] ?? 'หน้าต้นทาง';
      const targetName = targetNameMap[edge.target] ?? 'หน้าปลายทาง';
      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        items: [
          { id: 'hdr', header: `เส้นเชื่อม: ${sourceName} → ${targetName}` },
          {
            id: 'open-source',
            label: `เปิดหน้าต้นทาง (${sourceName})`,
            icon: <LayoutTemplate className="h-3.5 w-3.5" />,
            onSelect: () => onOpenBuilder(edge.source),
          },
          {
            id: 'open-target',
            label: `เปิดหน้าปลายทาง (${targetName})`,
            icon: <LayoutTemplate className="h-3.5 w-3.5" />,
            onSelect: () => onOpenBuilder(edge.target),
          },
          { id: 'div-1', divider: true },
          {
            id: 'del-edge',
            label: 'ลบเส้นเชื่อมนี้',
            icon: <Unlink className="h-3.5 w-3.5" />,
            shortcut: 'Del',
            danger: true,
            onSelect: () => {
              const bundled = (edge.data as { bundledHandles?: string[] } | undefined)?.bundledHandles;
              if (bundled && bundled.length > 0) {
                for (const handleId of bundled) {
                  dispatch({
                    type: 'DISCONNECT_LINK',
                    sourcePageId: edge.source,
                    handleId,
                  });
                }
                return;
              }
              if (edge.source && edge.sourceHandle && edge.sourceHandle !== 'page-out') {
                dispatch({
                  type: 'DISCONNECT_LINK',
                  sourcePageId: edge.source,
                  handleId: edge.sourceHandle,
                });
              }
            },
          },
        ],
      });
    },
    [dispatch, onOpenBuilder, targetNameMap],
  );

  const handlePaneContextMenu = useCallback(
    (e: MouseEvent | React.MouseEvent) => {
      e.preventDefault();
      const flowPos = screenToFlowPosition({ x: e.clientX, y: e.clientY });
      const roundedPos = { x: Math.round(flowPos.x), y: Math.round(flowPos.y) };

      setContextMenu({
        x: e.clientX,
        y: e.clientY,
        items: [
          { id: 'hdr-add', header: 'เพิ่มหน้าเว็บใหม่ตรงนี้' },
          ...PAGE_TEMPLATES.map((tpl) => ({
            id: `add-${tpl.key}`,
            label: `เพิ่ม ${tpl.label}`,
            icon: <FilePlus2 className="h-3.5 w-3.5" />,
            onSelect: () => handleAddPage(tpl.key, roundedPos),
          })),
          {
            id: 'add-note',
            label: 'เพิ่มโน้ตแปะไอเดีย (Sticky Note)',
            icon: <StickyNote className="h-3.5 w-3.5" />,
            onSelect: () => dispatch({ type: 'ADD_NOTE', position: roundedPos }),
          },
          { id: 'div-1', divider: true },
          {
            id: 'auto-layout',
            label: 'จัดเรียงหน้าอัตโนมัติ (Auto Layout)',
            icon: <LayoutGrid className="h-3.5 w-3.5" />,
            onSelect: () => {
              dispatch({ type: 'AUTO_LAYOUT_PAGES' });
              window.setTimeout(() => void fitView({ padding: 0.2 }), 60);
            },
          },
          {
            id: 'fit-view',
            label: 'จัดมุมมองให้พอดีหน้าจอ (Fit View)',
            icon: <Sparkles className="h-3.5 w-3.5" />,
            onSelect: () => void fitView({ padding: 0.2 }),
          },
          { id: 'div-2', divider: true },
          {
            id: 'undo',
            label: 'ย้อนกลับ (Undo)',
            icon: <Undo2 className="h-3.5 w-3.5" />,
            shortcut: 'Ctrl+Z',
            disabled: !canUndo,
            onSelect: () => dispatch({ type: 'UNDO' }),
          },
          {
            id: 'redo',
            label: 'ทำซ้ำ (Redo)',
            icon: <Redo2 className="h-3.5 w-3.5" />,
            shortcut: 'Ctrl+Y',
            disabled: !canRedo,
            onSelect: () => dispatch({ type: 'REDO' }),
          },
          { id: 'div-3', divider: true },
          {
            id: 'preview',
            label: 'เปิด Preview ทั้งเว็บ',
            icon: <Eye className="h-3.5 w-3.5" />,
            onSelect: () => {
              if (selectedPage) onOpenPreview(selectedPage.id);
            },
          },
          {
            id: 'export-code',
            label: 'ดูโค้ด HTML/CSS & Export ZIP',
            icon: <Code2 className="h-3.5 w-3.5" />,
            onSelect: onOpenCode,
          },
        ],
      });
    },
    [
      canRedo,
      canUndo,
      dispatch,
      fitView,
      handleAddPage,
      onOpenCode,
      onOpenPreview,
      screenToFlowPosition,
      selectedPage,
    ],
  );

  return (
    <div
      className="relative h-full w-full"
      style={{
        background:
          'radial-gradient(circle at 20% 15%, rgba(99,102,241,0.08), transparent 45%), radial-gradient(circle at 80% 85%, rgba(6,182,212,0.07), transparent 45%), #f4f6fb',
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={handleNodesChange}
        onConnect={handleConnect}
        onReconnect={handleReconnect}
        edgesReconnectable
        onNodesDelete={handleNodesDelete}
        onEdgesDelete={handleEdgesDelete}
        onNodeClick={(_, node) => dispatch({ type: 'SELECT_PAGE', pageId: node.id })}
        onNodeDoubleClick={(_, node) => onOpenBuilder(node.id)}
        onNodeContextMenu={handleNodeContextMenu}
        onEdgeContextMenu={handleEdgeContextMenu}
        onPaneContextMenu={handlePaneContextMenu}
        onPaneClick={() => setContextMenu(null)}
        selectionOnDrag={interactionMode === 'select'}
        selectionMode={SelectionMode.Partial}
        panOnDrag={interactionMode === 'pan' ? true : [1]}
        panActivationKeyCode="Space"
        multiSelectionKeyCode={['Shift', 'Meta', 'Control']}
        fitView
        fitViewOptions={{ padding: 0.16, minZoom: 0.72 }}
        minZoom={0.25}
        maxZoom={1.75}
        deleteKeyCode={['Backspace', 'Delete']}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={1.4} color="#cbd5e1" />
        <Controls position="bottom-left" />
        <MiniMap
          position="bottom-right"
          nodeColor={(node) => (node.data?.isSelected ? '#4f46e5' : '#94a3b8')}
          maskColor="rgba(241, 245, 249, 0.72)"
        />
      </ReactFlow>

      {/* Add Page & Sticky Note Floating Toolbar */}
      <div className="absolute left-4 top-4 z-20 flex items-start gap-2">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowTemplateMenu((v) => !v)}
            className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-indigo-600"
          >
            <Plus className="h-4 w-4" />
            <span>เพิ่มหน้าเว็บ</span>
          </button>

          {showTemplateMenu && (
            <div className="mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
              <div className="flex items-center justify-between px-2.5 py-1.5">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                  เลือก Template หน้าใหม่
                </span>
                <button
                  type="button"
                  onClick={() => setShowTemplateMenu(false)}
                  className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-1 space-y-1">
                {PAGE_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => handleAddPage(tpl.key)}
                    className="w-full rounded-xl px-3 py-2 text-left transition hover:bg-indigo-50"
                  >
                    <div className="text-xs font-bold text-slate-900">{tpl.label}</div>
                    <div className="text-[11px] text-slate-500">{tpl.description}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            dispatch({
              type: 'ADD_NOTE',
              position: { x: 120 + (project.notes?.length ?? 0) * 30, y: 500 },
            })
          }
          className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-100 px-3.5 py-2.5 text-sm font-bold text-amber-950 shadow-md transition hover:bg-amber-200"
        >
          <StickyNote className="h-4 w-4" />
          <span>เพิ่มโน้ต</span>
        </button>

        {/* Drag-Select vs Pan Mode Switcher */}
        <div className="flex items-center gap-0.5 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-md">
          <button
            type="button"
            title="ลากคลุมเลือกหลายการ์ดพร้อมกัน (กด Space ค้างเพื่อเลื่อนผัง)"
            onClick={() => setInteractionMode('select')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              interactionMode === 'select'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <BoxSelect className="h-3.5 w-3.5" />
            <span className="hidden md:inline">ลากคลุม</span>
          </button>
          <button
            type="button"
            title="ลากพื้นที่ว่างเพื่อเลื่อนผัง"
            onClick={() => setInteractionMode('pan')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
              interactionMode === 'pan'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Hand className="h-3.5 w-3.5" />
            <span className="hidden md:inline">เลื่อนผัง</span>
          </button>
        </div>

        {/* Clean Flow Edge Filter Toggle */}
        <div className="flex items-center gap-0.5 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-md">
          {(
            [
              { id: 'clean', label: 'สะอาด' },
              { id: 'cta', label: 'ปุ่ม/ฟอร์ม' },
              { id: 'all', label: 'ทั้งหมด' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setEdgeFilter(f.id)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                edgeFilter === f.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* draw.io-style Edge Line Style Switcher */}
        <div className="hidden items-center gap-0.5 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-md sm:flex">
          {(
            [
              { id: 'smoothstep', label: 'ฉากโค้ง' },
              { id: 'bezier', label: 'โค้งมน' },
              { id: 'straight', label: 'เส้นตรง' },
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setEdgeStyle(st.id)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                edgeStyle === st.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Helpful usage tip */}
      {showHint && (
        <div className="absolute right-4 top-4 z-10 flex max-w-md items-start gap-2.5 rounded-2xl border border-indigo-200 bg-white px-4 py-3 text-[13.5px] text-slate-800 shadow-lg">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
          <div className="leading-relaxed">
            <strong className="text-slate-950">วิธีใช้:</strong> ลากคลุมพื้นที่ว่างเลือกหลายการ์ด (กด <strong>Space</strong> ค้างเพื่อเลื่อนผัง) • ชี้หรือคลิกเส้นเพื่อแก้ไข/ลบ
          </div>
          <button
            type="button"
            onClick={() => setShowHint(false)}
            className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={contextMenu.items}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
}

export function FlowCanvas(props: FlowCanvasProps) {
  return (
    <ReactFlowProvider>
      <FlowCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
