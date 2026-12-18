import { useEffect, useRef, useState } from 'react';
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
  usage: string;
  shortcut?: string;
  icon: typeof MousePointer2;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

interface TooltipState {
  tool: ToolButtonDef;
  left: number;
  top: number;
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
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const hoverTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const showTooltip = (e: React.MouseEvent<HTMLButtonElement>, tool: ToolButtonDef) => {
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    const rect = e.currentTarget.getBoundingClientRect();
    const clampedTop = Math.min(Math.max(12, rect.top - 4), window.innerHeight - 130);
    hoverTimerRef.current = window.setTimeout(() => {
      setTooltip({ tool, left: rect.right + 12, top: clampedTop });
    }, 180);
  };

  const hideTooltip = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setTooltip(null);
  };

  const groups: Array<{ title: string; items: ToolButtonDef[] }> = [
    {
      title: 'แก้ไข',
      items: [
        {
          id: 'select',
          label: 'เลือก / ย้าย (Move)',
          usage: 'คลิกเลือก Layer ลากเพื่อย้ายตำแหน่ง ลากจุด 8 มุมเพื่อย่อขยาย หรือลากจุดบนสุดเพื่อหมุน',
          shortcut: 'V',
          icon: MousePointer2,
          active: activeTool === 'select',
          onClick: () => onSelectTool('select'),
        },
        {
          id: 'transform',
          label: 'ปรับขนาดด่วน (Transform)',
          usage: 'เลือก Layer ก่อนแล้วกดปุ่มนี้ (หรือกด Enter) เพื่อพิมพ์กว้าง/สูง, ปรับ Scale % และล็อกสัดส่วน',
          shortcut: 'Enter',
          icon: Maximize2,
          disabled: !canTransform,
          onClick: onOpenTransform,
        },
        {
          id: 'eyedropper',
          label: 'ดูดสีหน้าจอ (Eyedropper)',
          usage: 'เลือก Layer ก่อนแล้วคลิก เพื่อดูดสีจากจุดใดก็ได้บนหน้าจอมาใส่ทันที (Chrome/Edge)',
          shortcut: 'E',
          icon: Pipette,
          disabled: !canTransform,
          onClick: onEyedropper,
        },
        {
          id: 'grid',
          label: 'ตาราง Grid',
          usage: 'กดสลับแสดงหรือซ่อนเส้นตารางบน Artboard เพื่อช่วยกะระยะและจัดวางให้ตรงแนว',
          icon: Grid3x3,
          active: gridVisible,
          onClick: onToggleGrid,
        },
      ],
    },
    {
      title: 'ข้อความ',
      items: [
        {
          id: 'heading',
          label: 'ข้อความหัวข้อ (Heading)',
          usage: 'เลือกแล้วคลิกบนกระดานเพื่อวางหัวข้อตัวใหญ่ จากนั้นดับเบิลคลิกที่ข้อความเพื่อแก้ไข',
          shortcut: 'T',
          icon: Type,
          active: activeTool === 'text',
          onClick: () => onSelectTool('text'),
        },
        {
          id: 'body',
          label: 'ย่อหน้าเนื้อหา (Paragraph)',
          usage: 'กดคลิกเดียวเพื่อวางกล่องข้อความขนาดปกติสำหรับคำบรรยาย แล้วดับเบิลคลิกเพื่อพิมพ์แก้ไข',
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
          label: 'ปุ่มลิงก์ (Button)',
          usage: 'คลิกวางปุ่มกดบนกระดาน สามารถผูกให้กดแล้วเปลี่ยนไปหน้าอื่นในผัง Flow ได้ทางแผงขวา',
          shortcut: 'B',
          icon: RectangleHorizontal,
          active: activeTool === 'button',
          onClick: () => onSelectTool('button'),
        },
        {
          id: 'badge',
          label: 'ป้าย Tag (Badge)',
          usage: 'วางป้ายโปรโมชัน NEW ✨ พร้อมอนิเมชันเต้นเบา ๆ แก้ไขข้อความและสีได้ทางแผงขวา',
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
      title: 'รูปทรง',
      items: [
        {
          id: 'rect',
          label: 'สี่เหลี่ยม (Rectangle)',
          usage: 'คลิกวางกล่องสี่เหลี่ยมบนกระดาน ใช้ทำพื้นหลังการ์ดหรือกรอบตกแต่ง ปรับโค้งมุม/สี/3D ได้',
          shortcut: 'R',
          icon: Square,
          active: activeTool === 'rect',
          onClick: () => onSelectTool('rect'),
        },
        {
          id: 'glass',
          label: 'การ์ดกระจกฝ้า (Glass)',
          usage: 'วางการ์ด Glassmorphism โปร่งแสงแบบเบลอพื้นหลัง เหมาะวางซ้อนบน Gradient หรือรูปภาพ',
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
          label: 'วงกลม (Circle)',
          usage: 'คลิกวางรูปวงกลม เหมาะทำจุดแสงฟุ้ง, รูปโปรไฟล์, หรือรูปทรง Blend Mode ซ้อนทับกัน',
          shortcut: 'O',
          icon: Circle,
          active: activeTool === 'circle',
          onClick: () => onSelectTool('circle'),
        },
        {
          id: 'triangle',
          label: 'สามเหลี่ยม (Triangle)',
          usage: 'วางรูปสามเหลี่ยมด้วย CSS clip-path สามารถปรับสี ไล่เฉด หมุน และใส่เอฟเฟกต์ 3D ได้',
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
          label: 'ดาว 5 แฉก (Star)',
          usage: 'วางรูปดาวสีสด 5 แฉก เหมาะทำไฮไลต์หรือตกแต่งร่วมกับอนิเมชัน Spin / Pulse',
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
          label: 'หัวใจ (Heart)',
          usage: 'วางรูปทรงหัวใจ สามารถปรับ Gradient เงา และ Animation ลอยขึ้นลงได้',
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
          label: 'ข้าวหลามตัด (Diamond)',
          usage: 'วางรูปสี่เหลี่ยมข้าวหลามตัด เหมาะทำแบ็กกราวด์กราฟิกหรือเน้นหัวข้อสำคัญ',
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
          label: 'หกเหลี่ยม (Hexagon)',
          usage: 'วางรูปหกเหลี่ยมสไตล์โมเดิร์น เหมาะทำกรอบไอคอนหรือดีไซน์สาย Tech',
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
          label: 'เส้นคั่น (Line)',
          usage: 'คลิกวางเส้นตกแต่งหรือเส้นคั่นหัวข้อ ปรับความยาว ความหนา และองศาการหมุนได้',
          shortcut: 'L',
          icon: Minus,
          active: activeTool === 'line',
          onClick: () => onSelectTool('line'),
        },
        {
          id: 'arrow',
          label: 'ลูกศรชี้ (Arrow)',
          usage: 'วางสติกเกอร์ลูกศรเด้งนำสายตาไปยังปุ่มหรือส่วนสำคัญของหน้าเว็บ',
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
      title: 'สื่อ/วาด',
      items: [
        {
          id: 'image',
          label: 'นำเข้า GIF / รูป / วิดีโอ',
          usage: 'อัปโหลดไฟล์หรือวางลิงก์ GIF, PNG, JPG, WebP, MP4/WebM (หรือลากไฟล์มาวางบนกระดานตรง ๆ)',
          shortcut: 'I',
          icon: ImageIcon,
          onClick: () => onOpenMedia('upload'),
        },
        {
          id: 'stickers',
          label: 'สติกเกอร์ & ของตกแต่ง',
          usage: 'เปิดคลัง Emoji Stickers และป้ายโปรโมชันที่มี Animation สำเร็จรูปพร้อมวางบนกระดาน',
          shortcut: 'S',
          icon: Sparkles,
          onClick: () => onOpenMedia('stickers'),
        },
        {
          id: 'brush',
          label: 'พู่กันวาดอิสระ (Brush)',
          usage: 'คลิกค้างแล้วลากบนกระดานเพื่อวาดเส้นอิสระ (Export เป็น SVG) เลือกสีและความหนาได้ด้านล่าง',
          shortcut: 'P',
          icon: Paintbrush,
          active: activeTool === 'brush',
          onClick: () => onSelectTool('brush'),
        },
        {
          id: 'highlighter',
          label: 'ปากกาไฮไลต์ (Highlighter)',
          usage: 'ลากขีดเน้นข้อความด้วยเส้นหนาโปร่งแสงแบบ Multiply เหมือนใช้ปากกาเน้นข้อความจริง',
          shortcut: 'H',
          icon: Highlighter,
          active: activeTool === 'highlighter',
          onClick: () => onSelectTool('highlighter'),
        },
      ],
    },
  ];

  const isDrawing = activeTool === 'brush' || activeTool === 'highlighter';
  const replayDef: ToolButtonDef = {
    id: 'replay',
    label: 'เล่นอนิเมชันซ้ำ (Replay)',
    usage: 'กดเพื่อเล่นอนิเมชันตอนเปิดตัว (Entrance) ของทุก Layer บนกระดานใหม่อีกครั้ง',
    icon: Play,
    onClick: onReplay,
  };

  return (
    <aside className="studio-scroll flex h-full w-[86px] shrink-0 flex-col gap-2.5 overflow-y-auto border-r border-slate-700/80 bg-[#1e2128] px-1.5 py-2.5 text-slate-200">
      {groups.map((group) => (
        <div key={group.title}>
          <div className="mb-1 text-center text-[9.5px] font-bold tracking-wider text-slate-500 uppercase">
            {group.title}
          </div>
          <div className="grid grid-cols-2 gap-1">
            {group.items.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  type="button"
                  disabled={tool.disabled}
                  onMouseEnter={(e) => showTooltip(e, tool)}
                  onMouseLeave={hideTooltip}
                  onFocus={(e) => showTooltip(e as unknown as React.MouseEvent<HTMLButtonElement>, tool)}
                  onBlur={hideTooltip}
                  onClick={() => {
                    hideTooltip();
                    tool.onClick();
                  }}
                  aria-label={tool.label}
                  className={`flex h-9 w-full items-center justify-center rounded-lg border transition ${
                    tool.disabled
                      ? 'cursor-not-allowed border-transparent bg-slate-800/30 text-slate-600'
                      : tool.active
                        ? 'border-indigo-400 bg-indigo-600 text-white shadow-sm'
                        : 'border-slate-700/50 bg-[#252932] text-slate-300 hover:border-indigo-400/70 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Replay Animations compact button */}
      <button
        type="button"
        onMouseEnter={(e) => showTooltip(e, replayDef)}
        onMouseLeave={hideTooltip}
        onClick={onReplay}
        aria-label={replayDef.label}
        className="flex h-9 w-full items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-600/20 text-emerald-300 transition hover:bg-emerald-600 hover:text-white"
      >
        <Play className="h-4 w-4" />
      </button>

      {/* Compact Brush / Highlighter Controls */}
      {isDrawing && (
        <div className="flex flex-col items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-[#252932] p-1.5">
          <input
            type="color"
            title="เลือกสีเส้น"
            value={brushColor}
            onChange={(e) => onBrushColorChange(e.target.value)}
            className="h-7 w-7 cursor-pointer rounded border border-slate-500 bg-transparent p-0"
          />
          <span className="font-mono text-[10px] font-bold text-indigo-200">{brushWidth}px</span>
          <input
            type="range"
            min={activeTool === 'highlighter' ? 10 : 1}
            max={activeTool === 'highlighter' ? 42 : 24}
            value={brushWidth}
            onChange={(e) => onBrushWidthChange(Number(e.target.value))}
            className="w-full accent-indigo-400"
          />
          <div className="grid grid-cols-3 gap-1">
            {['#4f46e5', '#f43f5e', '#facc15', '#10b981', '#06b6d4', '#0f172a'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onBrushColorChange(c)}
                style={{ backgroundColor: c }}
                className={`h-3.5 w-3.5 rounded-full border border-white/40 ${
                  brushColor === c ? 'ring-2 ring-white' : ''
                }`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Rich Floating Hover Tooltip (outside scroll container via fixed position) */}
      {tooltip && (
        <div
          style={{ left: tooltip.left, top: tooltip.top }}
          className="pointer-events-none fixed z-[150] w-64 rounded-xl border border-slate-600 bg-slate-900/98 p-3 text-left shadow-2xl shadow-black/70 backdrop-blur-md"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[13.5px] font-bold text-white">{tooltip.tool.label}</span>
            {tooltip.tool.shortcut && (
              <kbd className="shrink-0 rounded bg-indigo-600/35 px-1.5 py-0.5 font-mono text-[11px] font-bold text-indigo-200 ring-1 ring-indigo-400/40">
                {tooltip.tool.shortcut}
              </kbd>
            )}
          </div>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-300">
            <span className="font-semibold text-amber-300">วิธีใช้: </span>
            {tooltip.tool.usage}
          </p>
        </div>
      )}
    </aside>
  );
}
