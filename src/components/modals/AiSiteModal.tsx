import { useEffect, useRef, useState } from 'react';
import { Sparkles, Wand2, X } from 'lucide-react';
import { generateProjectFromPrompt } from '../../lib/siteGenerator';
import type { ProjectSchema } from '../../types/schema';

interface AiSiteModalProps {
  onGenerate: (project: ProjectSchema) => void;
  onClose: () => void;
}

const SAMPLE_PROMPTS = [
  'เว็บคลินิกทำฟัน 4 หน้า โทนสีเขียวสะอาด',
  'ร้านคาเฟ่กาแฟคั่วสด 4 หน้า โทนอบอุ่น',
  'พอร์ตโฟลิโอฟรีแลนซ์ออกแบบเว็บ 3 หน้า โทนมืด',
  'ร้านค้าออนไลน์ขายหูฟัง 4 หน้า โทนโมเดิร์น',
];

export function AiSiteModal({ onGenerate, onClose }: AiSiteModalProps) {
  const [prompt, setPrompt] = useState(SAMPLE_PROMPTS[0]);
  const [pageCount, setPageCount] = useState(4);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = () => {
    if (!prompt.trim()) return;
    const generated = generateProjectFromPrompt(prompt, pageCount);
    onGenerate(generated);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-indigo-600 to-cyan-600 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5" />
            <div>
              <h2 className="text-base font-bold">สร้างเว็บไซต์ทั้งระบบจากข้อความ</h2>
              <p className="text-xs text-indigo-100">
                สร้างผัง Flow + Section + Theme + Artboard ให้ครบในคลิกเดียว (ทำงานออฟไลน์)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/20 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <label className="mb-1.5 block text-sm font-bold text-slate-800">
              อธิบายเว็บไซต์ที่คุณอยากได้
            </label>
            <textarea
              ref={inputRef}
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="เช่น เว็บคลินิกทำฟัน 4 หน้า โทนเขียวสะอาด..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-[15px] text-slate-900 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-sm font-bold text-slate-800">
              <span>จำนวนหน้า</span>
              <span className="font-mono text-indigo-600">{pageCount} หน้า</span>
            </div>
            <input
              type="range"
              min={2}
              max={5}
              value={pageCount}
              onChange={(e) => setPageCount(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          <div>
            <div className="mb-2 text-xs font-bold tracking-wide text-slate-500 uppercase">
              ตัวอย่างไอเดีย (คลิกเพื่อลอง)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setPrompt(sample)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white shadow hover:bg-indigo-500"
            >
              <Wand2 className="h-4 w-4" />
              สร้างเว็บไซต์ทันที
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
