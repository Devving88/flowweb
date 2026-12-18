import {
  Circle,
  Image as ImageIcon,
  Minus,
  MousePointer2,
  Paintbrush,
  RectangleHorizontal,
  Sparkles,
  Square,
  Type,
} from 'lucide-react';

export type StudioTool = 'select' | 'text' | 'rect' | 'circle' | 'line' | 'button' | 'image' | 'brush';

interface StudioToolbarProps {
  activeTool: StudioTool;
  onSelectTool: (tool: StudioTool) => void;
  onOpenMedia: (tab: 'upload' | 'url' | 'stickers') => void;
  brushColor: string;
  brushWidth: number;
  onBrushColorChange: (color: string) => void;
  onBrushWidthChange: (width: number) => void;
}

const TOOLS: Array<{ id: StudioTool | 'stickers'; label: string; shortcut: string; icon: typeof MousePointer2 }> = [
  { id: 'select', label: 'เลือก / ย้าย', shortcut: 'V', icon: MousePointer2 },
  { id: 'text', label: 'ข้อความ', shortcut: 'T', icon: Type },
  { id: 'rect', label: 'สี่เหลี่ยม', shortcut: 'R', icon: Square },
  { id: 'circle', label: 'วงกลม', shortcut: 'O', icon: Circle },
  { id: 'line', label: 'เส้นคั่น', shortcut: 'L', icon: Minus },
  { id: 'button', label: 'ปุ่มลิงก์', shortcut: 'B', icon: RectangleHorizontal },
  { id: 'image', label: 'นำเข้า GIF / รูป / วิดีโอ', shortcut: 'I', icon: ImageIcon },
  { id: 'stickers', label: 'สติกเกอร์ & ของตกแต่ง', shortcut: 'S', icon: Sparkles },
  { id: 'brush', label: 'พู่กันวาดอิสระ', shortcut: 'P', icon: Paintbrush },
];

export function StudioToolbar({
  activeTool,
  onSelectTool,
  onOpenMedia,
  brushColor,
  brushWidth,
  onBrushColorChange,
  onBrushWidthChange,
}: StudioToolbarProps) {
  return (
    <aside className="flex h-full w-16 shrink-0 flex-col items-center justify-between border-r border-slate-800 bg-slate-900 py-3 text-slate-300">
      <div className="flex flex-col items-center gap-1.5">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const active = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              title={`${tool.label} (${tool.shortcut})`}
              onClick={() => {
                if (tool.id === 'image') {
                  onOpenMedia('upload');
                } else if (tool.id === 'stickers') {
                  onOpenMedia('stickers');
                } else {
                  onSelectTool(tool.id);
                }
              }}
              className={`group relative flex h-11 w-11 flex-col items-center justify-center rounded-xl transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/50'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="h-4.5 w-4.5" />
              <span className="mt-0.5 text-[9px] font-bold tracking-wide opacity-75">
                {tool.shortcut}
              </span>
            </button>
          );
        })}
      </div>

      {/* Brush quick controls */}
      {activeTool === 'brush' && (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/90 p-2">
          <input
            type="color"
            title="สีพู่กัน"
            value={brushColor}
            onChange={(e) => onBrushColorChange(e.target.value)}
            className="h-7 w-7 cursor-pointer rounded border border-slate-600 bg-transparent p-0"
          />
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[9px] font-semibold text-slate-400">{brushWidth}px</span>
            <input
              type="range"
              min={1}
              max={24}
              value={brushWidth}
              onChange={(e) => onBrushWidthChange(Number(e.target.value))}
              className="w-10 accent-indigo-500"
            />
          </div>
        </div>
      )}
    </aside>
  );
}
