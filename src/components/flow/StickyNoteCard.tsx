import { type Node, type NodeProps } from '@xyflow/react';
import { Trash2 } from 'lucide-react';
import type { FlowStickyNote, StickyNoteColor } from '../../types/schema';

export interface StickyNoteNodeData extends Record<string, unknown> {
  note: FlowStickyNote;
  onChangeText: (noteId: string, text: string) => void;
  onChangeColor: (noteId: string, color: StickyNoteColor) => void;
  onVote: (noteId: string) => void;
  onDelete: (noteId: string) => void;
}

export type FlowStickyNoteNode = Node<StickyNoteNodeData, 'stickyNote'>;

const NOTE_STYLES: Record<StickyNoteColor, { bg: string; border: string; text: string; dot: string }> = {
  yellow: { bg: 'bg-amber-100', border: 'border-amber-300', text: 'text-amber-950', dot: 'bg-amber-400' },
  pink: { bg: 'bg-pink-100', border: 'border-pink-300', text: 'text-pink-950', dot: 'bg-pink-400' },
  blue: { bg: 'bg-sky-100', border: 'border-sky-300', text: 'text-sky-950', dot: 'bg-sky-400' },
  green: { bg: 'bg-emerald-100', border: 'border-emerald-300', text: 'text-emerald-950', dot: 'bg-emerald-400' },
  purple: { bg: 'bg-violet-100', border: 'border-violet-300', text: 'text-violet-950', dot: 'bg-violet-400' },
};

const COLORS: StickyNoteColor[] = ['yellow', 'pink', 'blue', 'green', 'purple'];

export function StickyNoteCard({ data, selected }: NodeProps<FlowStickyNoteNode>) {
  const { note, onChangeText, onChangeColor, onVote, onDelete } = data;
  const theme = NOTE_STYLES[note.color] ?? NOTE_STYLES.yellow;

  return (
    <div
      className={`flex w-60 flex-col rounded-2xl border-2 shadow-md transition hover:shadow-lg ${theme.bg} ${theme.border} ${
        selected ? 'ring-4 ring-indigo-500/35 border-indigo-500 shadow-xl' : ''
      }`}
    >
      {/* Drag bar + color dots + delete */}
      <div className="flex items-center justify-between border-b border-black/10 px-3 py-2">
        <div className="flex items-center gap-1.5">
          {COLORS.map((color) => (
            <button
              key={color}
              type="button"
              title={`เปลี่ยนสีเป็น ${color}`}
              onClick={(e) => {
                e.stopPropagation();
                onChangeColor(note.id, color);
              }}
              className={`nodrag h-4 w-4 rounded-full border border-black/15 transition hover:scale-110 ${NOTE_STYLES[color].dot} ${
                note.color === color ? 'ring-2 ring-slate-900/50 ring-offset-1' : ''
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          title="ลบโน้ต"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(note.id);
          }}
          className="nodrag rounded-md p-1 text-black/45 hover:bg-black/10 hover:text-rose-700"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Editable text */}
      <textarea
        value={note.text}
        onChange={(e) => onChangeText(note.id, e.target.value)}
        rows={3}
        placeholder="พิมพ์โน้ตที่นี่..."
        className={`nodrag nopan w-full resize-none bg-transparent p-3 text-[14px] leading-relaxed font-medium outline-none placeholder:text-black/35 ${theme.text}`}
      />

      {/* Miro/FigJam-style Vote / Reaction bar */}
      <div className="flex items-center justify-end border-t border-black/10 px-2.5 py-1.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onVote(note.id);
          }}
          className="nodrag inline-flex items-center gap-1 rounded-full bg-white/70 px-2.5 py-0.5 text-xs font-bold text-slate-900 shadow-xs transition hover:scale-105 hover:bg-white"
        >
          <span>👍</span>
          <span>{note.votes ?? 0}</span>
        </button>
      </div>
    </div>
  );
}
