import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  generateProjectWithDirectAi,
  loadSavedGeminiKey,
  saveGeminiKey,
  type DirectAiProvider,
} from '../../lib/aiClient';
import {
  buildAiSitePrompt,
  generateProjectFromPrompt,
  parseAiSiteJson,
} from '../../lib/siteGenerator';
import type { ProjectSchema } from '../../types/schema';

type AiTab = 'direct' | 'bridge' | 'offline';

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
  const [tab, setTab] = useState<AiTab>(() => (loadSavedGeminiKey() ? 'direct' : 'bridge'));
  const [provider, setProvider] = useState<DirectAiProvider>('gemini');
  const [geminiKey, setGeminiKey] = useState<string>(() => loadSavedGeminiKey());
  const [showKey, setShowKey] = useState(false);
  const [prompt, setPrompt] = useState(SAMPLE_PROMPTS[0]);
  const [pageCount, setPageCount] = useState(4);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [pastedJson, setPastedJson] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        abortRef.current?.abort();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      abortRef.current?.abort();
    };
  }, [onClose]);

  const handleClose = () => {
    abortRef.current?.abort();
    onClose();
  };

  const handleGeminiKeyChange = (value: string) => {
    setGeminiKey(value);
    saveGeminiKey(value);
  };

  const handleDirectGenerate = async () => {
    if (isGenerating) return;
    setErrorMsg(null);
    const controller = new AbortController();
    abortRef.current = controller;
    setIsGenerating(true);

    try {
      const generated = await generateProjectWithDirectAi({
        provider,
        prompt,
        pageCount,
        geminiApiKey: geminiKey,
        signal: controller.signal,
      });
      onGenerate(generated);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'ไม่สามารถสร้างเว็บไซต์จาก AI ได้ในขณะนี้',
      );
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsGenerating(false);
    }
  };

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
    if (!prompt.trim()) {
      setErrorMsg('กรุณาพิมพ์รายละเอียดเว็บไซต์ที่ต้องการก่อนกดสร้างครับ');
      return;
    }
    setErrorMsg(null);
    const generated = generateProjectFromPrompt(prompt, pageCount);
    onGenerate(generated);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 p-4"
      onClick={handleClose}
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
              <h2 className="text-base font-bold">สร้างเว็บไซต์ด้วย AI (ไม่ต้อง Copy ไปมา)</h2>
              <p className="text-xs text-indigo-100">
                พิมพ์สิ่งที่อยากได้แล้วกดสร้างทันที หรือเลือก Prompt Bridge / ออฟไลน์
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-white/80 hover:bg-white/20 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-slate-200 bg-slate-100 p-2">
          <button
            type="button"
            onClick={() => {
              setTab('direct');
              setErrorMsg(null);
            }}
            className={`rounded-xl py-2 text-[13px] font-bold transition ${
              tab === 'direct'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1. พิมพ์แล้วสร้างเลย
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('bridge');
              setErrorMsg(null);
            }}
            className={`rounded-xl py-2 text-[13px] font-bold transition ${
              tab === 'bridge'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2. Prompt Bridge
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('offline');
              setErrorMsg(null);
            }}
            className={`rounded-xl py-2 text-[13px] font-bold transition ${
              tab === 'offline'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            3. ออฟไลน์ 1 คลิก
          </button>
        </div>

        <div className="studio-scroll flex-1 space-y-4 overflow-y-auto p-5">
          {errorMsg && (
            <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
              <p>{errorMsg}</p>
              {tab === 'direct' && (
                <div className="flex flex-wrap gap-2">
                  {provider === 'pollinations' && (
                    <button
                      type="button"
                      onClick={() => {
                        setProvider('gemini');
                        setErrorMsg(null);
                      }}
                      className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-indigo-700"
                    >
                      สลับไปใส่ Gemini Key ฟรี
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setTab('bridge');
                      setErrorMsg(null);
                    }}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50"
                  >
                    สลับไป Prompt Bridge
                  </button>
                  <button
                    type="button"
                    onClick={handleOfflineGenerate}
                    className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                  >
                    สร้างแบบออฟไลน์ทันที
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Prompt input shared across all modes */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-sm font-bold text-slate-800">
                อธิบายเว็บไซต์ที่อยากได้
              </label>
              {tab === 'direct' && (
                <span className="text-[11px] font-medium text-slate-400">
                  กด Ctrl+Enter เพื่อสร้างทันที
                </span>
              )}
            </div>
            <textarea
              ref={inputRef}
              rows={2}
              value={prompt}
              disabled={isGenerating}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (tab === 'direct' && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void handleDirectGenerate();
                }
              }}
              placeholder="เช่น เว็บขายรองเท้าผ้าใบมือสอง 4 หน้า มีหน้ารีวิวและสั่งซื้อ..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-[14.5px] text-slate-900 outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setPrompt(sample)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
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
              disabled={isGenerating}
              value={pageCount}
              onChange={(e) => setPageCount(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          {tab === 'direct' && (
            <>
              {/* Provider selector */}
              <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/55 p-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">เลือก AI:</span>
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => {
                      setProvider('pollinations');
                      setErrorMsg(null);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      provider === 'pollinations'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    Pollinations ฟรี (อาจติด 403)
                  </button>
                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => {
                      setProvider('gemini');
                      setErrorMsg(null);
                    }}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      provider === 'gemini'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Gemini Key ฟรี (เร็วและแม่นกว่า)
                  </button>
                </div>

                {provider === 'pollinations' ? (
                  <p className="text-xs leading-relaxed text-slate-600">
                    เชื่อมต่อ <span className="font-semibold text-indigo-700">Pollinations AI</span>{' '}
                    โดยตรงจากเบราว์เซอร์ ฟรี ไม่ต้องสมัครหรือ copy ไปมา (หากคนใช้งานหนาแน่นอาจรอช้าลง)
                  </p>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-700">
                        Gemini API Key (เก็บไว้เฉพาะในเบราว์เซอร์ของคุณเท่านั้น)
                      </span>
                      <a
                        href="https://aistudio.google.com/apikey"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 font-bold text-indigo-600 hover:text-indigo-800"
                      >
                        รับ Key ฟรี
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <input
                        type={showKey ? 'text' : 'password'}
                        value={geminiKey}
                        disabled={isGenerating}
                        onChange={(e) => handleGeminiKeyChange(e.target.value)}
                        placeholder="วาง AIza... ครั้งเดียว ระบบจำไว้ให้ใช้ได้ตลอด"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                      />
                      <button
                        type="button"
                        onClick={() => setShowKey((v) => !v)}
                        title={showKey ? 'ซ่อน Key' : 'แสดง Key'}
                        className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:text-slate-800"
                      >
                        {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      {geminiKey && (
                        <button
                          type="button"
                          onClick={() => handleGeminiKeyChange('')}
                          title="ลบ Key ที่จำไว้"
                          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (isGenerating) {
                      abortRef.current?.abort();
                    } else {
                      handleClose();
                    }
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {isGenerating ? 'หยุดการสร้าง' : 'ยกเลิก'}
                </button>
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => void handleDirectGenerate()}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-5 py-2.5 text-sm font-bold text-white shadow transition hover:from-indigo-500 hover:to-cyan-500 disabled:cursor-wait disabled:opacity-80"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      AI กำลังออกแบบเว็บไซต์...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      สร้างเว็บด้วย AI ทันที
                    </>
                  )}
                </button>
              </div>
            </>
          )}

          {tab === 'bridge' && (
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
                  วาง JSON ที่ AI ตอบกลับมา (วางทั้งข้อความได้เลย)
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
                  onClick={handleClose}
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
          )}

          {tab === 'offline' && (
            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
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
