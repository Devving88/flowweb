import {
  AlignLeft,
  ArrowRight,
  Circle,
  Diamond,
  Grid3x3,
  Heart,
  Hexagon,
  Highlighter,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Minus,
  MousePointer2,
  Paintbrush,
  Pipette,
  Play,
  RectangleHorizontal,
  Sparkles,
  Square,
  Star,
  Tag,
  Triangle,
  Type,
} from 'lucide-react';
import type { CanvasLayer, CanvasLayerType } from '../../types/schema';

export type StudioTool =
  | 'select'
  | 'text'
  | 'rect'
  | 'circle'
  | 'line'
  | 'button'
  | 'brush'
  | 'highlighter';

interface StudioToolbarProps {
  activeTool: StudioTool;
  onSelectTool: (tool: StudioTool) => void;
  onQuickAdd: (layerType: CanvasLayerType, overrides?: Partial<CanvasLayer>) => void;
  onOpenMedia: (tab: 'upload' | 'url' | 'stickers') => void;
  onOpenTransform: () => void;
  onEyedropper: () => void;
  onToggleGrid: () => void;
  onReplay: () => void;
  gridVisible: boolean;
  canTransform: boolean;
  brushColor: string;
  brushWidth: number;
  onBrushColorChange: (color: string) => void;
  onBrushWidthChange: (width: number) => void;
}

interface ToolButtonDef {
  id: string;
  label: string;
  title: string;
  shortcut?: string;
  icon: typeof MousePointer2;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

export function StudioToolbar({
  activeTool,
  onSelectTool,
  onQuickAdd,
  onOpenMedia,
  onOpenTransform,
  onEyedropper,
  onToggleGrid,
  onReplay,
  gridVisible,
  canTransform,
  brushColor,
  brushWidth,
  onBrushColorChange,
  onBrushWidthChange,
}: StudioToolbarProps) {
  const groups: Array<{ title: string; items: ToolButtonDef[] }> = [
    {
      title: 'เลือก & แก้ไข',
      items: [
        {
          id: 'select',
          label: 'เลือก',
          title: 'เลือก / ย้าย / ขยาย Layer (V)',
          shortcut: 'V',
          icon: MousePointer2,
          active: activeTool === 'select',
          onClick: () => onSelectTool('select'),
        },
        {
          id: 'transform',
          label: 'ปรับขนาด',
          title: 'เปิดปรับขนาดด่วน (Enter)',
          shortcut: '↵',
          icon: Maximize2,
          disabled: !canTransform,
          onClick: onOpenTransform,
        },
        {
          id: 'eyedropper',
          label: 'ดูดสี',
          title: 'ดูดสีจากหน้าจอใส่ Layer ที่เลือก (E)',
          shortcut: 'E',
          icon: Pipette,
          disabled: !canTransform,
          onClick: onEyedropper,
        },
        {
          id: 'grid',
          label: 'Grid',
          title: 'แสดง/ซ่อนตาราง Grid',
          icon: Grid3x3,
          active: gridVisible,
          onClick: onToggleGrid,
        },
      ],
    },
    {
      title: 'ข้อความ & ปุ่ม',
      items: [
        {
          id: 'heading',
          label: 'หัวข้อ',
          title: 'เพิ่มข้อความหัวข้อใหญ่ (T)',
          shortcut: 'T',
          icon: Type,
          active: activeTool === 'text',
          onClick: () => onSelectTool('text'),
        },
        {
          id: 'body',
          label: 'ย่อหน้า',
          title: 'เพิ่มข้อความย่อหน้าเนื้อหา',
          icon: AlignLeft,
          onClick: () =>
            onQuickAdd('text', {
              name: 'ย่อหน้า',
              text: 'พิมพ์รายละเอียดหรือคำอธิบายเนื้อหาที่นี่...',
              fontSize: 18,
              fontWeight: 400,
              lineHeight: 1.6,
              width: 380,
              height: 86,
              color: '#334155',
            }),
        },
        {
          id: 'button',
          label: 'ปุ่มลิงก์',
          title: 'เพิ่มปุ่มลิงก์ข้ามหน้า (B)',
          shortcut: 'B',
          icon: RectangleHorizontal,
          active: activeTool === 'button',
          onClick: () => onSelectTool('button'),
        },
        {
          id: 'badge',
          label: 'ป้าย Tag',
          title: 'เพิ่มป้าย Badge สำเร็จรูป',
          icon: Tag,
          onClick: () =>
            onQuickAdd('button', {
              name: 'ป้าย NEW',
              text: 'NEW ✨',
              width: 118,
              height: 36,
              fill: '#f43f5e',
              color: '#ffffff',
              fontSize: 14,
              fontWeight: 800,
              borderRadius: 99,
              animation: 'pulse',
            }),
        },
      ],
    },
    {
      title: 'รูปทรง & 3D',
      items: [
        {
          id: 'rect',
          label: 'กล่อง',
          title: 'เพิ่มสี่เหลี่ยม (R)',
          shortcut: 'R',
          icon: Square,
          active: activeTool === 'rect',
          onClick: () => onSelectTool('rect'),
        },
        {
          id: 'glass',
          label: 'กระจกฝ้า',
          title: 'เพิ่มการ์ด Glassmorphism (G)',
          shortcut: 'G',
          icon: Layers,
          onClick: () =>
            onQuickAdd('rect', {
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
            }),
        },
        {
          id: 'circle',
          label: 'วงกลม',
          title: 'เพิ่มวงกลม (O)',
          shortcut: 'O',
          icon: Circle,
          active: activeTool === 'circle',
          onClick: () => onSelectTool('circle'),
        },
        {
          id: 'triangle',
          label: 'สามเหลี่ยม',
          title: 'เพิ่มรูปสามเหลี่ยม',
          icon: Triangle,
          onClick: () =>
            onQuickAdd('rect', {
              name: 'สามเหลี่ยม',
              width: 170,
              height: 150,
              fill: '#f59e0b',
              useGradient: true,
              gradientEnd: '#f97316',
              borderRadius: 0,
              mask: 'triangle',
            }),
        },
        {
          id: 'star',
          label: 'ดาว',
          title: 'เพิ่มรูปดาว 5 แฉก',
          icon: Star,
          onClick: () =>
            onQuickAdd('rect', {
              name: 'ดาว',
              width: 160,
              height: 160,
              fill: '#eab308',
              useGradient: true,
              gradientEnd: '#f97316',
              borderRadius: 0,
              mask: 'star',
            }),
        },
        {
          id: 'heart',
          label: 'หัวใจ',
          title: 'เพิ่มรูปหัวใจ',
          icon: Heart,
          onClick: () =>
            onQuickAdd('rect', {
              name: 'หัวใจ',
              width: 150,
              height: 140,
              fill: '#f43f5e',
              useGradient: true,
              gradientEnd: '#ec4899',
              borderRadius: 0,
              mask: 'heart',
            }),
        },
        {
          id: 'diamond',
          label: 'เพชร',
          title: 'เพิ่มรูปข้าวหลามตัด',
          icon: Diamond,
          onClick: () =>
            onQuickAdd('rect', {
              name: 'ข้าวหลามตัด',
              width: 150,
              height: 150,
              fill: '#06b6d4',
              useGradient: true,
              gradientEnd: '#3b82f6',
              borderRadius: 0,
              mask: 'diamond',
            }),
        },
        {
          id: 'hexagon',
          label: 'หกเหลี่ยม',
          title: 'เพิ่มรูปหกเหลี่ยม',
          icon: Hexagon,
          onClick: () =>
            onQuickAdd('rect', {
              name: 'หกเหลี่ยม',
              width: 160,
              height: 145,
              fill: '#8b5cf6',
              useGradient: true,
              gradientEnd: '#6366f1',
              borderRadius: 0,
              mask: 'hexagon',
            }),
        },
        {
          id: 'line',
          label: 'เส้นคั่น',
          title: 'เพิ่มเส้นคั่น (L)',
          shortcut: 'L',
          icon: Minus,
          active: activeTool === 'line',
          onClick: () => onSelectTool('line'),
        },
        {
          id: 'arrow',
          label: 'ลูกศร',
          title: 'เพิ่มสติกเกอร์ลูกศรชี้',
          icon: ArrowRight,
          onClick: () =>
            onQuickAdd('sticker', {
              name: 'ลูกศรชี้',
              text: '➡️',
              width: 96,
              height: 96,
              fontSize: 72,
              animation: 'bounce',
            }),
        },
      ],
    },
    {
      title: 'สื่อ & วาดรูป',
      items: [
        {
          id: 'image',
          label: 'GIF/รูป',
          title: 'นำเข้า GIF / รูป / วิดีโอ (I)',
          shortcut: 'I',
          icon: ImageIcon,
          onClick: () => onOpenMedia('upload'),
        },
        {
          id: 'stickers',
          label: 'สติกเกอร์',
          title: 'คลังสติกเกอร์ & ป้ายเคลื่อนไหว (S)',
          shortcut: 'S',
          icon: Sparkles,
          onClick: () => onOpenMedia('stickers'),
        },
        {
          id: 'brush',
          label: 'พู่กัน',
          title: 'พู่กันวาดอิสระ SVG (P)',
          shortcut: 'P',
          icon: Paintbrush,
          active: activeTool === 'brush',
          onClick: () => onSelectTool('brush'),
        },
        {
          id: 'highlighter',
          label: 'ไฮไลต์',
          title: 'ปากกาไฮไลต์เส้นโปร่งแสง (H)',
          shortcut: 'H',
          icon: Highlighter,
          active: activeTool === 'highlighter',
          onClick: () => onSelectTool('highlighter'),
        },
      ],
    },
  ];

  const isDrawing = activeTool === 'brush' || activeTool === 'highlighter';

  return (
    <aside className="studio-scroll flex h-full w-[144px] shrink-0 flex-col gap-3 overflow-y-auto border-r border-slate-700/80 bg-[#1e2128] p-2 text-slate-200">
      {groups.map((group) => (
        <div key={group.title}>
          <div className="mb-1.5 px-1 text-[10.5px] font-bold tracking-wide text-slate-400 uppercase">
            {group.title}
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {group.items.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  type="button"
                  disabled={tool.disabled}
                  title={tool.title}
                  onClick={tool.onClick}
                  className={`group relative flex flex-col items-center justify-center rounded-xl border px-1 py-2 text-center transition ${
                    tool.disabled
                      ? 'cursor-not-allowed border-transparent bg-slate-800/30 text-slate-600'
                      : tool.active
                        ? 'border-indigo-400 bg-indigo-600 text-white shadow-md shadow-indigo-950/60'
                        : 'border-slate-700/60 bg-[#252932] text-slate-200 hover:border-indigo-400/70 hover:bg-slate-700/90 hover:text-white'
                  }`}
                >
                  <Icon className="h-4.5 w-4.5" />
                  <span className="mt-1 text-[11px] font-semibold leading-tight">{tool.label}</span>
                  {tool.shortcut && !tool.disabled && (
                    <span
                      className={`absolute top-0.5 right-1 font-mono text-[9px] font-bold ${
                        tool.active ? 'text-indigo-100' : 'text-slate-500 group-hover:text-slate-300'
                      }`}
                    >
                      {tool.shortcut}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Replay Animations Action */}
      <button
        type="button"
        onClick={onReplay}
        title="เล่นอนิเมชันทั้งกระดานซ้ำ"
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-600/20 py-2 text-xs font-bold text-emerald-200 transition hover:bg-emerald-600 hover:text-white"
      >
        <Play className="h-3.5 w-3.5" />
        <span>เล่นอนิเมชัน</span>
      </button>

      {/* Brush / Highlighter Controls */}
      {isDrawing && (
        <div className="flex flex-col gap-2 rounded-xl border border-indigo-500/40 bg-[#252932] p-2.5">
          <span className="text-center text-xs font-bold text-indigo-200">
            {activeTool === 'highlighter' ? 'ตั้งค่าไฮไลต์' : 'ตั้งค่าพู่กัน'}
          </span>
          <div className="flex items-center justify-between gap-2">
            <input
              type="color"
              title="เลือกสี"
              value={brushColor}
              onChange={(e) => onBrushColorChange(e.target.value)}
              className="h-8 w-8 cursor-pointer rounded-lg border border-slate-500 bg-transparent p-0"
            />
            <span className="font-mono text-xs font-bold text-white">{brushWidth}px</span>
          </div>
          <input
            type="range"
            min={activeTool === 'highlighter' ? 10 : 1}
            max={activeTool === 'highlighter' ? 42 : 24}
            value={brushWidth}
            onChange={(e) => onBrushWidthChange(Number(e.target.value))}
            className="w-full accent-indigo-400"
          />
          <div className="flex justify-center gap-1">
            {['#4f46e5', '#f43f5e', '#facc15', '#10b981', '#06b6d4', '#0f172a'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onBrushColorChange(c)}
                style={{ backgroundColor: c }}
                className={`h-4 w-4 rounded-full border border-white/40 ${
                  brushColor === c ? 'ring-2 ring-white' : ''
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
