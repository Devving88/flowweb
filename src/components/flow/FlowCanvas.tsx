import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  type Connection,
  type Edge,
  type NodeChange,
} from '@xyflow/react';
import { Info, Plus, Sparkles, X } from 'lucide-react';
import { PAGE_TEMPLATES, type PageTemplateKey } from '../../data/blockCatalog';
import { useProjectStore } from '../../store/useProjectStore';
import { extractPageLinkAnchors } from '../../types/schema';
import { PageNodeCard, type FlowPageNode } from './PageNodeCard';

const nodeTypes = {
  pageNode: PageNodeCard,
};

interface FlowCanvasProps {
  onOpenBuilder: (pageId: string) => void;
}

function FlowCanvasInner({ onOpenBuilder }: FlowCanvasProps) {
  const { project, selectedPage, dispatch } = useProjectStore();
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const [showHint, setShowHint] = useState(true);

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

  const derivedNodes = useMemo<FlowPageNode[]>(
    () =>
      project.pages.map((page) => ({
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
      })),
    [project.pages, selectedPage?.id, targetNameMap, onOpenBuilder, handleDeletePage],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState<FlowPageNode>(derivedNodes);

  useEffect(() => {
    setNodes(derivedNodes);
  }, [derivedNodes, setNodes]);

  const edges = useMemo<Edge[]>(() => {
    const list: Edge[] = [];
    for (const page of project.pages) {
      const anchors = extractPageLinkAnchors(page);
      for (const anchor of anchors) {
        if (!anchor.targetPageId) continue;
        // Skip self-loops to navbar active links for visual clarity only if user wants? Keep subtle self-loops hidden on canvas so the flow stays readable
        if (anchor.targetPageId === page.id) continue;
        const targetExists = project.pages.some((p) => p.id === anchor.targetPageId);
        if (!targetExists) continue;

        const strokeColor =
          anchor.kind === 'form' ? '#e11d48' : anchor.kind === 'cta' ? '#4f46e5' : '#64748b';

        list.push({
          id: `${page.id}::${anchor.handleId}::${anchor.targetPageId}`,
          source: page.id,
          sourceHandle: anchor.handleId,
          target: anchor.targetPageId,
          targetHandle: 'page-in',
          type: 'smoothstep',
          animated: anchor.kind === 'form',
          style: {
            stroke: strokeColor,
            strokeWidth: anchor.kind === 'link' ? 1.5 : 2.25,
            opacity: anchor.kind === 'link' ? 0.6 : 0.95,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: strokeColor,
            width: 18,
            height: 18,
          },
        });
      }
    }
    return list;
  }, [project.pages]);

  const lastDragPosRef = useRef<Record<string, { x: number; y: number }>>({});

  const handleNodesChange = useCallback(
    (changes: NodeChange<FlowPageNode>[]) => {
      onNodesChange(changes);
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
              dispatch({
                type: 'MOVE_PAGE',
                pageId: change.id,
                position: finalPos,
                recordHistory: true,
              });
              delete lastDragPosRef.current[change.id];
            }
          }
        }
      }
    },
    [dispatch, onNodesChange],
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || !connection.sourceHandle) return;
      dispatch({
        type: 'CONNECT_LINK',
        sourcePageId: connection.source,
        handleId: connection.sourceHandle,
        targetPageId: connection.target,
      });
    },
    [dispatch],
  );

  const handleEdgesDelete = useCallback(
    (deletedEdges: Edge[]) => {
      for (const edge of deletedEdges) {
        if (edge.source && edge.sourceHandle) {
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

  const handleAddPage = (template: PageTemplateKey) => {
    const count = project.pages.length;
    dispatch({
      type: 'ADD_PAGE',
      template,
      position: {
        x: 100 + (count % 3) * 380,
        y: 80 + Math.floor(count / 3) * 360,
      },
    });
    setShowTemplateMenu(false);
  };

  return (
    <div className="relative h-full w-full bg-slate-100">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={handleNodesChange}
        onConnect={handleConnect}
        onEdgesDelete={handleEdgesDelete}
        onNodeClick={(_, node) => dispatch({ type: 'SELECT_PAGE', pageId: node.id })}
        onNodeDoubleClick={(_, node) => onOpenBuilder(node.id)}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.25}
        maxZoom={1.75}
        deleteKeyCode={['Backspace', 'Delete']}
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} gap={22} size={1.25} color="#cbd5e1" />
        <Controls position="bottom-left" />
        <MiniMap
          position="bottom-right"
          nodeColor={(node) => (node.data?.isSelected ? '#4f46e5' : '#94a3b8')}
          maskColor="rgba(241, 245, 249, 0.72)"
        />
      </ReactFlow>

      {/* Add Page Floating Toolbar */}
      <div className="absolute left-4 top-4 z-20">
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
      </div>

      {/* Helpful usage tip */}
      {showHint && (
        <div className="absolute right-4 top-4 z-10 flex max-w-sm items-start gap-2.5 rounded-2xl border border-indigo-100 bg-white/95 px-3.5 py-2.5 text-xs text-slate-600 shadow-md backdrop-blur">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
          <div className="leading-relaxed">
            <strong className="text-slate-800">เคล็ดลับ:</strong> ลากจุดกลมด้านขวาของปุ่ม/ฟอร์ม ไปเชื่อมกับจุดซ้ายของหน้าปลายทางเพื่อสร้างลิงก์ HTML อัตโนมัติ (ดับเบิลคลิกที่หน้าเพื่อแต่ง Section, คลิกเส้นแล้วกด Delete เพื่อลบ)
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
    </div>
  );
}

export function FlowCanvas({ onOpenBuilder }: FlowCanvasProps) {
  return (
    <ReactFlowProvider>
      <FlowCanvasInner onOpenBuilder={onOpenBuilder} />
    </ReactFlowProvider>
  );
}
