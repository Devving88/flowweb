import { useState } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  getSmoothStepPath,
  getStraightPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import { ArrowRightLeft, Trash2 } from 'lucide-react';

export type FlowEdgeStyle = 'smoothstep' | 'bezier' | 'straight';

export interface FlowLinkEdgeData extends Record<string, unknown> {
  sourcePageId: string;
  sourceHandle: string;
  bundledHandles?: string[];
  targetPageId: string;
  label: string;
  kind: 'link' | 'cta' | 'form';
  strokeColor: string;
  edgeStyle?: FlowEdgeStyle;
  count?: number;
  pages: Array<{ id: string; name: string }>;
  onDelete: (sourcePageId: string, handleIds: string[]) => void;
  onChangeTarget: (sourcePageId: string, handleIds: string[], nextTargetPageId: string) => void;
}

export type FlowLinkEdgeType = Edge<FlowLinkEdgeData, 'flowLink'>;

export function FlowLinkEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  style,
  selected,
  data,
}: EdgeProps<FlowLinkEdgeType>) {
  const [hovered, setHovered] = useState(false);
  const [editing, setEditing] = useState(false);

  const edgeStyle = data?.edgeStyle ?? 'smoothstep';
  const [edgePath, labelX, labelY] =
    edgeStyle === 'bezier'
      ? getBezierPath({ sourceX, sourceY, sourcePosition, targetX, targetY, targetPosition })
      : edgeStyle === 'straight'
        ? getStraightPath({ sourceX, sourceY, targetX, targetY })
        : getSmoothStepPath({
            sourceX,
            sourceY,
            sourcePosition,
            targetX,
            targetY,
            targetPosition,
            borderRadius: 14,
          });

  if (!data) {
    return <BaseEdge id={id} path={edgePath} markerEnd={markerEnd} style={style} />;
  }

  const active = selected || hovered || editing;
  const handles =
    data.bundledHandles && data.bundledHandles.length > 0
      ? data.bundledHandles
      : [data.sourceHandle];
  const strokeColor = active ? '#4338ca' : data.strokeColor;
  const strokeWidth = active ? 3.5 : data.kind === 'link' ? 1.75 : 2.5;

  return (
    <g
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Thick invisible hit area so clicking / right-clicking the line is effortless */}
      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={28}
        className="react-flow__edge-interaction cursor-pointer"
      />
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        interactionWidth={28}
        style={{
          ...style,
          stroke: strokeColor,
          strokeWidth,
          opacity: active ? 1 : data.kind === 'link' ? 0.78 : 0.95,
          filter: active ? 'drop-shadow(0 0 6px rgba(79,70,229,0.45))' : undefined,
        }}
      />

      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'all',
            zIndex: active ? 40 : 10,
          }}
          className="nodrag nopan flex items-center gap-1"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          {editing ? (
            <div className="flex items-center gap-1.5 rounded-xl border-2 border-indigo-500 bg-white px-2.5 py-1.5 shadow-xl">
              <span className="text-xs font-bold text-slate-700">ไปหน้า:</span>
              <select
                autoFocus
                value={data.targetPageId}
                onChange={(e) => {
                  data.onChangeTarget(data.sourcePageId, handles, e.target.value);
                  setEditing(false);
                }}
                onBlur={() => setEditing(false)}
                className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500"
              >
                {data.pages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                title="ลบเส้นนี้"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  data.onDelete(data.sourcePageId, handles);
                  setEditing(false);
                }}
                className="rounded-lg bg-rose-50 p-1 text-rose-600 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : active ? (
            <div className="flex items-center gap-1 rounded-full border-2 border-indigo-500 bg-white px-2.5 py-1 shadow-lg shadow-slate-900/15">
              <span className="max-w-44 truncate px-1 text-xs font-bold text-slate-900">
                {data.label}
              </span>
              <button
                type="button"
                title="เปลี่ยนหน้าปลายทาง"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditing(true);
                }}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 transition hover:bg-indigo-600 hover:text-white"
              >
                <ArrowRightLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                title="ลบเส้นเชื่อมนี้"
                onClick={(e) => {
                  e.stopPropagation();
                  data.onDelete(data.sourcePageId, handles);
                }}
                className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-50 text-rose-600 transition hover:bg-rose-600 hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : data.count && data.count > 1 ? (
            <button
              type="button"
              title="ชี้หรือคลิกเพื่อแก้ไข/ลบเส้นเชื่อม"
              onClick={(e) => {
                e.stopPropagation();
                setEditing(true);
              }}
              className="rounded-full border border-indigo-200 bg-white/95 px-2 py-0.5 text-[11px] font-bold text-indigo-700 shadow-xs transition hover:border-indigo-500 hover:bg-indigo-50"
            >
              {data.count} จุด
            </button>
          ) : (
            <button
              type="button"
              title="คลิกเพื่อแก้ไขหรือลบเส้นเชื่อม"
              onClick={(e) => {
                e.stopPropagation();
                setEditing(true);
              }}
              className="h-5 w-5 rounded-full border border-transparent bg-transparent text-transparent transition hover:border-indigo-500 hover:bg-white hover:text-indigo-700"
            >
              ×
            </button>
          )}
        </div>
      </EdgeLabelRenderer>
    </g>
  );
}
