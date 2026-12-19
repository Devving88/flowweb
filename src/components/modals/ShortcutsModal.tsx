import { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  onClose: () => void;
}

const GROUPS = [
  {
    title: 'คีย์ลัดทั่วไป (ใช้ได้ทุกโหมด)',
    items: [
      { key: 'Ctrl + K', desc: 'เปิด Command Palette ค้นหา/สั่งงานทุกอย่าง' },
      { key: 'Ctrl + Z', desc: 'ย้อนกลับ (Undo) — ใช้ได้แม้คีย์บอร์ดเป็นภาษาไทย' },
      { key: 'Ctrl + Y / Shift+Z', desc: 'ทำซ้ำ (Redo)' },
      { key: '?', desc: 'เปิด/ปิดหน้าต่างรวมคีย์ลัดนี้' },
      { key: 'คลิกขวา', desc: 'เปิดเมนูคำสั่งด่วนในทุกโหมด' },
    ],
  },
  {
    title: 'ผัง Flow',
    items: [
      { key: 'ดับเบิลคลิกหน้า', desc: 'เปิดแต่ง Section ของหน้านั้น' },
      { key: 'คลิกปุ่ม × กลางเส้น', desc: 'เปลี่ยนหน้าปลายทางหรือลบเส้นเชื่อม' },
      { key: 'ลากหัวลูกศรเส้น', desc: 'ย้ายปลายเส้นไปเชื่อมหน้าอื่น' },
      { key: 'Delete / Backspace', desc: 'ลบเส้นเชื่อมที่เลือก' },
    ],
  },
  {
    title: 'แต่งหน้าเว็บ (Builder)',
    items: [
      { key: 'Ctrl + คลิก', desc: 'กดลิงก์/ปุ่มข้ามหน้าหรือเปิด URL ภายนอกได้ทันที' },
      { key: 'Alt + คลิก', desc: 'ข้ามหน้าตามลิงก์ที่เชื่อมไว้' },
      { key: 'คลิกขวาบนหน้าเว็บ', desc: 'จัดการ Section, แทรกบล็อก, ไปหน้าลิงก์, เปิด Studio' },
      { key: 'คลิก Layer บน Artboard', desc: 'เปิดสตูดิโออิสระพร้อมเลือก Layer นั้นทันที' },
    ],
  },
  {
    title: 'สตูดิโออิสระ (Photoshop)',
    items: [
      { key: 'V', desc: 'เครื่องมือเลือก / ย้าย Layer' },
      { key: 'Ctrl + +/-/0 หรือ Ctrl+ล้อเมาส์', desc: 'ซูมเข้า/ออกเฉพาะผลงาน (25% – 300%)' },
      { key: 'Alt + ลาก', desc: 'ลากคลุมเลือกหลาย Layer แม้เริ่มทับบน Layer' },
      { key: 'Ctrl ค้างขณะลาก', desc: 'ปิดแรงดูด Smart Guides ชั่วคราว' },
      { key: 'Ctrl + C / Ctrl + V', desc: 'คัดลอก/วาง Layer ข้ามหน้าและข้ามเว็บได้' },
      { key: 'Ctrl + G / Shift+G', desc: 'จัดกลุ่ม / ยกเลิกกลุ่ม Layer' },
      { key: 'T', desc: 'เพิ่มข้อความ' },
      { key: 'R / O / L / G', desc: 'สี่เหลี่ยม / วงกลม / เส้นคั่น / การ์ดกระจก 3D' },
      { key: 'B', desc: 'เพิ่มปุ่มลิงก์ข้ามหน้า' },
      { key: 'I', desc: 'นำเข้า GIF / รูปภาพ / วิดีโอ' },
      { key: 'S', desc: 'เปิดคลังสติกเกอร์ & ป้ายเคลื่อนไหว' },
      { key: 'P / H', desc: 'พู่กันวาดอิสระ / ปากกาไฮไลต์' },
      { key: 'E', desc: 'ดูดสีจากหน้าจอ (Eyedropper)' },
      { key: 'Enter', desc: 'เปิดโหมดปรับขนาดด่วน (Quick Transform)' },
      { key: 'Ctrl + D', desc: 'ทำสำเนา Layer ที่เลือก' },
      { key: 'ลูกศร / Shift+ลูกศร', desc: 'ขยับ Layer ทีละ 1px / 10px' },
      { key: 'Shift + หมุน', desc: 'ล็อกองศาหมุนทีละ 15°' },
      { key: 'Delete', desc: 'ลบ Layer ที่เลือก' },
    ],
  },
];

export function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="flex items-center gap-2 text-base font-bold text-white">
            <Keyboard className="h-5 w-5 text-indigo-400" />
            รวมคีย์ลัดทั้งหมด (Keyboard Shortcuts)
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="studio-scroll flex-1 space-y-5 overflow-y-auto p-5">
          {GROUPS.map((group) => (
            <section key={group.title}>
              <h3 className="mb-2.5 text-xs font-bold tracking-wider text-indigo-300 uppercase">
                {group.title}
              </h3>
              <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/60">
                {group.items.map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-4 px-4 py-2.5">
                    <span className="text-[13.5px] text-slate-200">{item.desc}</span>
                    <kbd className="shrink-0 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 font-mono text-xs font-bold text-indigo-200">
                      {item.key}
                    </kbd>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
