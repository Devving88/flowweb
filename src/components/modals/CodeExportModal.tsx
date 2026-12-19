import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderArchive, X } from 'lucide-react';
import { downloadProjectZip, downloadSingleFile, extractBase64Assets } from '../../lib/exportZip';
import { generateProjectFiles, type ExportFormat } from '../../lib/generator';
import { useProjectStore } from '../../store/useProjectStore';

interface CodeExportModalProps {
  onClose: () => void;
}

export function CodeExportModal({ onClose }: CodeExportModalProps) {
  const { project } = useProjectStore();
  const [format, setFormat] = useState<ExportFormat>('css');
  const rawFiles = useMemo(() => generateProjectFiles(project, format), [project, format]);
  const extracted = useMemo(() => extractBase64Assets(rawFiles), [rawFiles]);
  const [embedSingleAssets, setEmbedSingleAssets] = useState(true);
  const files = extracted.files;
  const assetCount = extracted.assets.length;
  const [selectedFile, setSelectedFile] = useState<string>(files[0]?.filename ?? 'index.html');
  const [copied, setCopied] = useState(false);
  const [zipping, setZipping] = useState(false);

  const activeFile = files.find((f) => f.filename === selectedFile) ?? files[0];
  const activeRawFile = rawFiles.find((f) => f.filename === activeFile?.filename) ?? activeFile;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleCopy = async () => {
    const source = embedSingleAssets ? activeRawFile : activeFile;
    if (!source) return;
    try {
      await navigator.clipboard.writeText(source.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.alert('ไม่สามารถคัดลอกได้ กรุณาเลือกข้อความและกด Ctrl+C');
    }
  };

  const handleDownloadZip = async () => {
    setZipping(true);
    try {
      await downloadProjectZip(project, format);
    } finally {
      setZipping(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
      onClick={onClose}
    >
      <div
        className="flex h-[84vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-950 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <FileCode2 className="h-5 w-5 text-indigo-400" />
              โค้ด HTML5 + CSS3 พร้อมใช้งาน
            </h2>
            <p className="mt-0.5 text-[13px] text-slate-300">
              สร้างทั้งหมด {files.length} ไฟล์ ({files.filter((f) => f.language === 'html').length} หน้า HTML{format === 'css' ? ' + styles.css' : ' • Tailwind CDN'}
              {assetCount > 0 ? ` • แยกรูป/วิดีโอ ${assetCount} ไฟล์ใน assets/` : ''})
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Dual Export Format Switch */}
            <div className="hidden items-center gap-0.5 rounded-lg border border-slate-700 bg-slate-900 p-0.5 sm:flex">
              <button
                type="button"
                onClick={() => setFormat('css')}
                className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition ${
                  format === 'css'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                HTML + CSS
              </button>
              <button
                type="button"
                onClick={() => setFormat('tailwind')}
                className={`rounded-md px-2.5 py-1.5 text-xs font-bold transition ${
                  format === 'tailwind'
                    ? 'bg-cyan-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Tailwind CDN
              </button>
            </div>

            <button
              type="button"
              disabled={zipping}
              onClick={handleDownloadZip}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
            >
              <FolderArchive className="h-4 w-4" />
              {zipping ? 'กำลังแพ็กไฟล์...' : 'ดาวน์โหลด ZIP ทั้งเว็บ'}
            </button>
            <button
              type="button"
              aria-label="ปิดหน้าต่างโค้ด"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* File Tabs + Toolbar */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2">
          <div className="studio-scroll flex items-center gap-1 overflow-x-auto">
            {files.map((file) => {
              const active = file.filename === activeFile?.filename;
              return (
                <button
                  key={file.filename}
                  type="button"
                  onClick={() => {
                    setSelectedFile(file.filename);
                    setCopied(false);
                  }}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-medium transition ${
                    active
                      ? 'bg-slate-800 text-indigo-300 ring-1 ring-indigo-500/50'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      file.language === 'css'
                        ? 'bg-cyan-400'
                        : file.language === 'mermaid'
                          ? 'bg-fuchsia-400'
                          : 'bg-amber-400'
                    }`}
                  />
                  {file.filename}
                </button>
              );
            })}
          </div>

          {activeFile && (
            <div className="flex shrink-0 items-center gap-1.5">
              {assetCount > 0 && (
                <button
                  type="button"
                  onClick={() => setEmbedSingleAssets((v) => !v)}
                  title="เปิด: โหลด/คัดลอกไฟล์เดี่ยวพร้อมรูป base64 ในตัว (เปิดไฟล์เดียวรูปไม่แตก)"
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    embedSingleAssets
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-slate-800 text-slate-300'
                  }`}
                >
                  {embedSingleAssets ? 'โหลดเดี่ยว: ฝังรูปในตัว' : 'โหลดเดี่ยว: อ้าง assets/'}
                </button>
              )}
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">คัดลอกแล้ว</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>คัดลอก</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  const source = embedSingleAssets ? activeRawFile : activeFile;
                  if (!source) return;
                  downloadSingleFile(
                    source.filename,
                    source.content,
                    source.language === 'css'
                      ? 'text/css;charset=utf-8'
                      : source.language === 'mermaid'
                        ? 'text/plain;charset=utf-8'
                        : 'text/html;charset=utf-8',
                  );
                }}
                className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                <span>โหลดไฟล์นี้</span>
              </button>
            </div>
          )}
        </div>

        {/* Code Content */}
        <div className="studio-scroll flex-1 overflow-auto bg-[#0b1120] p-5">
          <pre className="font-mono text-[14px] leading-relaxed text-slate-100">
            <code>{activeFile?.content ?? ''}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
