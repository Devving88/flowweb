import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Sparkles, Wand2, X } from 'lucide-react';
import {
  buildAiSitePrompt,
  generateProjectFromPrompt,
  parseAiSiteJson,
} from '../../lib/siteGenerator';
import type { ProjectSchema } from '../../types/schema';

type AiTab = 'bridge' | 'offline';

interface AiSiteModalProps {
  onGenerate: (project: ProjectSchema) => void;
  onClose: () => void;
}

const SAMPLE_PROMPTS = [
  'เว็บคลินิกทำฟัน 4 หน้า โทนสีเขียวสะอาด มีหน้าบริการ รีวิว และนัดหมาย',
  'ร้านคาเฟ่กาแฟคั่วสด 4 หน้า โทนอบอุ่น มีหน้าเมนูและที่ตั้งร้าน',
  'พอร์ตโฟลิโอฟรีแลนซ์ออกแบบเว็บ 3 หน้า โทนมืดทันสมัย',
  'เว็บขายรองเท้าผ้าใบมือสองสไตล์ญี่ปุ่น 4 หน้า มีหน้ารีวิวและสั่งซื้อ',
];

const AI_SITES = [
  { name: 'Gemini ฟรี', url: 'https://gemini.google.com/' },
  { name: 'ChatGPT ฟรี', url: 'https://chatgpt.com/' },
  { name: 'Claude ฟรี', url: 'https://claude.ai/' },
];

export function AiSiteModal({ onGenerate, onClose }: AiSiteModalProps) {
  const [tab, setTab] = useState<AiTab>('bridge');
  const [prompt, setPrompt] = useState(SAMPLE_PROMPTS[0]);
  const [pageCount, setPageCount] = useState(4);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [pastedJson, setPastedJson] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleCopyPrompt = async () => {
    if (!prompt.trim()) {
      setErrorMsg('กรุณาพิมพ์โจทย์เว็บไซต์ก่อนคัดลอก Prompt');
      return;
    }
    setErrorMsg(null);
    const fullPrompt = buildAiSitePrompt(prompt, pageCount);
    try {
      await navigator.clipboard.writeText(fullPrompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2200);
    } catch {
      setErrorMsg('คัดลอกอัตโนมัติไม่สำเร็จ กรุณาลองกดอีกครั้ง');
    }
  };

  const handleImportJson = () => {
    setErrorMsg(null);
    if (!pastedJson.trim()) {
      setErrorMsg('กรุณาวาง JSON ที่คัดลอกมาจาก Gemini / ChatGPT / Claude ก่อนครับ');
      return;
    }
    try {
      const generated = parseAiSiteJson(pastedJson);
      onGenerate(generated);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถอ่าน JSON ได้');
    }
  };

  const handleOfflineGenerate = () => {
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
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between bg-gradient-to-r from-indigo-600 to-cyan-600 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5" />
            <div>
              <h2 className="text-base font-bold">สร้างเว็บไซต์ด้วย AI (ฟรี ไม่ต้องใช้ API Key)</h2>
              <p className="text-xs text-indigo-100">
                ใช้ Prompt Bridge กับเว็บ AI ฟรีที่คุณใช้อยู่ หรือสร้างทันทีแบบออฟไลน์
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

        {/* Mode Tabs */}
        <div className="grid shrink-0 grid-cols-2 gap-1.5 border-b border-slate-200 bg-slate-100 p-2">
          <button
            type="button"
            onClick={() => {
              setTab('bridge');
              setErrorMsg(null);
            }}
            className={`rounded-xl py-2 text-[13.5px] font-bold transition ${
              tab === 'bridge'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1. Prompt Bridge (AI จริง ฟรี 100%)
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('offline');
              setErrorMsg(null);
            }}
            className={`rounded-xl py-2 text-[13.5px] font-bold transition ${
              tab === 'offline'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2. สร้างด่วนออฟไลน์ (1 คลิก)
          </button>
        </div>

        <div className="studio-scroll flex-1 space-y-4 overflow-y-auto p-5">
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* Prompt input shared across both modes */}
          <div>
            <label className="mb-1.5 block text-sm font-bold text-slate-800">
              {tab === 'bridge' ? 'ขั้นตอนที่ 1: อธิบายเว็บไซต์ที่อยากได้' : 'อธิบายเว็บไซต์ที่อยากได้'}
            </label>
            <textarea
              ref={inputRef}
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="เช่น เว็บขายรองเท้าผ้าใบมือสอง 4 หน้า มีหน้ารีวิวและสั่งซื้อ..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-[14.5px] text-slate-900 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setPrompt(sample)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-sm font-bold text-slate-800">
              <span>จำนวนหน้า</span>
              <span className="font-mono text-indigo-600">{pageCount} หน้า</span>
            </div>
            <input
              type="range"
              min={2}
              max={6}
              value={pageCount}
              onChange={(e) => setPageCount(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          {tab === 'bridge' ? (
            <>
              {/* Copy Prompt + Open Free AI links */}
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/60 p-3">
                <button
                  type="button"
                  onClick={() => void handleCopyPrompt()}
                  className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-500"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-200" />
                      คัดลอก Prompt แล้ว!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      คัดลอก Prompt ไปวางใน AI
                    </>
                  )}
                </button>
                <span className="text-xs font-medium text-slate-500">เปิดเว็บ AI ฟรี:</span>
                {AI_SITES.map((site) => (
                  <a
                    key={site.name}
                    href={site.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
                  >
                    {site.name}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>

              {/* Step 2: Paste JSON back */}
              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-800">
                  ขั้นตอนที่ 2: วาง JSON ที่ AI ตอบกลับมา (วางทั้งข้อความได้เลย)
                </label>
                <textarea
                  rows={6}
                  value={pastedJson}
                  onChange={(e) => setPastedJson(e.target.value)}
                  placeholder='วางคำตอบจาก Gemini / ChatGPT / Claude ที่นี่ เช่น { "name": "...", "pages": [ ... ] }'
                  className="w-full rounded-xl border border-slate-300 bg-slate-950 px-3.5 py-2.5 font-mono text-xs text-emerald-200 outline-none placeholder:text-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={handleImportJson}
                  className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-bold text-white shadow hover:bg-emerald-500"
                >
                  <Wand2 className="h-4 w-4" />
                  สร้างเว็บไซต์จาก JSON
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs leading-relaxed text-slate-600">
                สร้างผังเว็บและเนื้อหาตัวอย่างทันทีจากคีย์เวิร์ดในข้อความ (ไม่ต่อเน็ต ไม่ต้องรอ AI)
              </p>
              <button
                type="button"
                onClick={handleOfflineGenerate}
                className="flex shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white shadow hover:bg-indigo-500"
              >
                <Wand2 className="h-4 w-4" />
                สร้างทันที
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
