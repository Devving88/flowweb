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

const TOOLS: Array<{
  id: StudioTool | 'stickers';
  label: string;
  short: string;
  shortcut: string;
  icon: typeof MousePointer2;
}> = [
  { id: 'select', label: 'เลือก / ย้าย Layer', short: 'เลือก', shortcut: 'V', icon: MousePointer2 },
  { id: 'text', label: 'เพิ่มข้อความ', short: 'ข้อความ', shortcut: 'T', icon: Type },
  { id: 'rect', label: 'เพิ่มสี่เหลี่ยม', short: 'กล่อง', shortcut: 'R', icon: Square },
  { id: 'circle', label: 'เพิ่มวงกลม', short: 'วงกลม', shortcut: 'O', icon: Circle },
  { id: 'line', label: 'เพิ่มเส้นคั่น', short: 'เส้น', shortcut: 'L', icon: Minus },
  { id: 'button', label: 'เพิ่มปุ่มลิงก์', short: 'ปุ่ม', shortcut: 'B', icon: RectangleHorizontal },
  { id: 'image', label: 'นำเข้า GIF / รูป / วิดีโอ', short: 'GIF/รูป', shortcut: 'I', icon: ImageIcon },
  { id: 'stickers', label: 'สติกเกอร์ & ของตกแต่ง', short: 'สติกเกอร์', shortcut: 'S', icon: Sparkles },
  { id: 'brush', label: 'พู่กันวาดอิสระ', short: 'พู่กัน', shortcut: 'P', icon: Paintbrush },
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
    <aside className="studio-scroll flex h-full w-[88px] shrink-0 flex-col items-center justify-between overflow-y-auto border-r border-slate-700/80 bg-[#1e2128] px-1.5 py-3 text-slate-200">
      <div className="flex w-full flex-col items-center gap-1.5">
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
              className={`group relative flex w-full flex-col items-center justify-center rounded-xl py-2.5 transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-950/60'
                  : 'text-slate-300 hover:bg-slate-700/70 hover:text-white'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="mt-1 text-[11px] font-semibold leading-tight">{tool.short}</span>
              <span
                className={`absolute top-1 right-1 rounded px-1 font-mono text-[9px] font-bold ${
                  active ? 'bg-white/20 text-white' : 'text-slate-500 group-hover:text-slate-300'
                }`}
              >
                {tool.shortcut}
              </span>
            </button>
          );
        })}
      </div>

      {/* Brush quick controls */}
      {activeTool === 'brush' && (
        <div className="mt-3 flex w-full flex-col items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 p-2.5">
          <span className="text-[11px] font-bold text-slate-200">พู่กัน</span>
          <input
            type="color"
            title="สีพู่กัน"
            value={brushColor}
            onChange={(e) => onBrushColorChange(e.target.value)}
            className="h-9 w-9 cursor-pointer rounded-lg border border-slate-500 bg-transparent p-0"
          />
          <div className="flex w-full flex-col items-center gap-1">
            <span className="font-mono text-xs font-semibold text-slate-200">{brushWidth}px</span>
            <input
              type="range"
              min={1}
              max={24}
              value={brushWidth}
              onChange={(e) => onBrushWidthChange(Number(e.target.value))}
              className="w-full accent-indigo-400"
            />
          </div>
        </div>
      )}
    </aside>
  );
}
