import { useEffect, useRef, useState } from 'react';
import { Film, Globe, Image as ImageIcon, Sparkles, UploadCloud, X } from 'lucide-react';
import { DECORATIVE_BADGES, STICKER_PACKS } from '../../data/canvasCatalog';
import type { CanvasLayer, CanvasLayerType } from '../../types/schema';

type MediaTab = 'upload' | 'url' | 'stickers';

interface MediaLibraryModalProps {
  initialTab?: MediaTab;
  onAddLayer: (layerType: CanvasLayerType, overrides?: Partial<CanvasLayer>) => void;
  onClose: () => void;
}

const ACCEPTED_MEDIA =
  'image/png,image/jpeg,image/webp,image/gif,image/avif,image/apng,video/mp4,video/webm';

export function readMediaFileToLayer(
  file: File,
): Promise<{ layerType: 'image' | 'video'; src: string; name: string; warning?: string }> {
  return new Promise((resolve, reject) => {
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      reject(new Error('รองรับเฉพาะไฟล์รูปภาพ (PNG/JPG/GIF/WebP/AVIF) และวิดีโอ (MP4/WebM)'));
      return;
    }
    if (file.type === 'image/svg+xml') {
      reject(new Error('ไม่รองรับไฟล์ SVG เพื่อความปลอดภัย กรุณาใช้ PNG/GIF/WebP หรือวาดด้วยพู่กัน'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('ไม่สามารถอ่านไฟล์ได้'));
        return;
      }
      const warning =
        file.size > 3 * 1024 * 1024
          ? 'ไฟล์มีขนาดเกิน 3MB อาจทำให้ระบบ Auto-save ในเบราว์เซอร์เก็บไม่พอ แนะนำให้ใช้ลิงก์ URL แทนหากรีเฟรชแล้วไฟล์หาย'
          : undefined;
      resolve({
        layerType: isVideo ? 'video' : 'image',
        src: reader.result,
        name: file.name.slice(0, 28),
        warning,
      });
    };
    reader.onerror = () => reject(new Error('เกิดข้อผิดพลาดในการอ่านไฟล์'));
    reader.readAsDataURL(file);
  });
}

export function MediaLibraryModal({
  initialTab = 'stickers',
  onAddLayer,
  onClose,
}: MediaLibraryModalProps) {
  const [tab, setTab] = useState<MediaTab>(initialTab);
  const [dragging, setDragging] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlKind, setUrlKind] = useState<'image' | 'video'>('image');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setStatusMsg(null);
    const file = files[0];
    try {
      const result = await readMediaFileToLayer(file);
      onAddLayer(result.layerType, {
        name: result.name,
        imageSrc: result.src,
        x: 180,
        y: 120,
        width: result.layerType === 'video' ? 380 : 300,
        height: result.layerType === 'video' ? 220 : 240,
      });
      if (result.warning) {
        window.alert(result.warning);
      }
      onClose();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'ไม่สามารถนำเข้าไฟล์ได้');
    }
  };

  const handleInsertUrl = () => {
    const trimmed = urlInput.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      setStatusMsg('กรุณาใส่ลิงก์ที่ขึ้นต้นด้วย https:// หรือ http://');
      return;
    }
    const isVideo = urlKind === 'video' || /\.(mp4|webm)(\?.*)?$/i.test(trimmed);
    onAddLayer(isVideo ? 'video' : 'image', {
      name: isVideo ? 'วิดีโอ URL' : /\.gif(\?.*)?$/i.test(trimmed) ? 'GIF เคลื่อนไหว' : 'รูปภาพ URL',
      imageSrc: trimmed,
      x: 180,
      y: 120,
      width: isVideo ? 380 : 300,
      height: isVideo ? 220 : 240,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Sparkles className="h-5 w-5 text-amber-400" />
              นำเข้า GIF / รูปภาพ / วิดีโอ และของตกแต่ง
            </h2>
            <p className="mt-0.5 text-[13px] text-slate-300">
              วางบน Artboard แล้วใส่ Mask รูปทรง, ฟิลเตอร์, Blend Mode และ Animation ต่อได้เลย
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-slate-800 bg-slate-950/50 p-2">
          {(
            [
              { id: 'upload', icon: UploadCloud, label: 'อัปโหลดไฟล์ / GIF' },
              { id: 'url', icon: Globe, label: 'วางลิงก์ URL' },
              { id: 'stickers', icon: Sparkles, label: 'สติกเกอร์ & ป้าย' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setStatusMsg(null);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-[13.5px] font-bold transition ${
                tab === item.id
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="studio-scroll flex-1 overflow-y-auto p-5">
          {statusMsg && (
            <div className="mb-3 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {statusMsg}
            </div>
          )}

          {tab === 'upload' && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void handleFiles(e.dataTransfer.files);
              }}
              onClick={() => fileRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition ${
                dragging
                  ? 'border-indigo-400 bg-indigo-500/15'
                  : 'border-slate-700 bg-slate-950/50 hover:border-indigo-500/70 hover:bg-slate-800/40'
              }`}
            >
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600/20 text-indigo-300">
                <UploadCloud className="h-6 w-6" />
              </div>
              <p className="text-sm font-bold text-white">
                คลิกเพื่อเลือกไฟล์ หรือลากมาวางที่นี่ได้เลย
              </p>
              <p className="mt-1.5 text-xs text-slate-400">
                รองรับ <span className="font-semibold text-indigo-300">GIF เคลื่อนไหว</span>, PNG, JPG, WebP, AVIF, APNG และวิดีโอ MP4 / WebM
              </p>
              <p className="mt-3 rounded-lg bg-slate-800/80 px-3 py-1.5 text-[10px] text-slate-400">
                เคล็ดลับ: สามารถลากไฟล์จากเครื่องไปวางลงบน Artboard โดยตรงได้เช่นกัน!
              </p>
              <input
                ref={fileRef}
                type="file"
                accept={ACCEPTED_MEDIA}
                onChange={(e) => void handleFiles(e.target.files)}
                className="hidden"
              />
            </div>
          )}

          {tab === 'url' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setUrlKind('image')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                    urlKind === 'image'
                      ? 'border-indigo-500 bg-indigo-600/20 text-white'
                      : 'border-slate-700 bg-slate-800 text-slate-400'
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  รูปภาพ / GIF URL
                </button>
                <button
                  type="button"
                  onClick={() => setUrlKind('video')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition ${
                    urlKind === 'video'
                      ? 'border-indigo-500 bg-indigo-600/20 text-white'
                      : 'border-slate-700 bg-slate-800 text-slate-400'
                  }`}
                >
                  <Film className="h-3.5 w-3.5" />
                  วิดีโอ MP4 / WebM URL
                </button>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  วางลิงก์ไฟล์โดยตรง (เช่นจาก Giphy / Tenor / Unsplash)
                </label>
                <input
                  autoFocus
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleInsertUrl()}
                  placeholder={
                    urlKind === 'video'
                      ? 'https://example.com/loop.mp4'
                      : 'https://media.giphy.com/media/.../giphy.gif'
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-white outline-none focus:border-indigo-500"
                />
              </div>

              {/^https?:\/\//i.test(urlInput.trim()) && (
                <div className="overflow-hidden rounded-xl border border-slate-700 bg-slate-950 p-3">
                  <div className="mb-2 text-[10px] font-semibold text-slate-400">ตัวอย่าง:</div>
                  {urlKind === 'video' || /\.(mp4|webm)(\?.*)?$/i.test(urlInput.trim()) ? (
                    <video
                      src={urlInput.trim()}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="mx-auto max-h-48 rounded-lg"
                    />
                  ) : (
                    <img
                      src={urlInput.trim()}
                      alt="Preview"
                      className="mx-auto max-h-48 rounded-lg object-contain"
                    />
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleInsertUrl}
                className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-500"
              >
                วางลงบน Artboard
              </button>
            </div>
          )}

          {tab === 'stickers' && (
            <div className="space-y-5">
              {/* Decorative Animated Badges */}
              <div>
                <h3 className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  ป้าย & รูปทรงตกแต่งมี Motion
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {DECORATIVE_BADGES.map((badge) => (
                    <button
                      key={badge.id}
                      type="button"
                      onClick={() => {
                        onAddLayer(badge.layerType, {
                          ...badge.overrides,
                          x: 200,
                          y: 140,
                        });
                        onClose();
                      }}
                      className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2.5 text-center text-xs font-bold text-white transition hover:border-indigo-500 hover:bg-indigo-600/20"
                    >
                      {badge.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Emoji Stickers */}
              {STICKER_PACKS.map((pack) => (
                <div key={pack.category}>
                  <h3 className="mb-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    {pack.category}
                  </h3>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                    {pack.items.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        title={item.name}
                        onClick={() => {
                          onAddLayer('sticker', {
                            name: item.name,
                            text: item.emoji,
                            x: 220,
                            y: 140,
                          });
                          onClose();
                        }}
                        className="flex aspect-square items-center justify-center rounded-xl border border-slate-800 bg-slate-800/50 text-3xl transition hover:scale-110 hover:border-indigo-500 hover:bg-slate-800"
                      >
                        {item.emoji}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
