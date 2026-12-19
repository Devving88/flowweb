import JSZip from 'jszip';
import { DEFAULT_FILTERS, DEFAULT_SHADOW } from '../data/canvasCatalog';
import type { GeneratedFile, ProjectSchema } from '../types/schema';
import { generateProjectFiles, type ExportFormat } from './generator';
import { ensureUniqueSlug, toSlug } from './slug';

export interface ExtractedAsset {
  path: string;
  base64: string;
}

const MIME_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
};

/** Extract embedded data:image/video base64 URIs from HTML files into assets/ files for lean ZIP export. */
export function extractBase64Assets(files: GeneratedFile[]): {
  files: GeneratedFile[];
  assets: ExtractedAsset[];
} {
  const seen = new Map<string, string>();
  const assets: ExtractedAsset[] = [];
  const dataUriRegex = /data:((?:image|video)\/[a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=]+)/g;

  const updatedFiles = files.map((file) => {
    if (file.language !== 'html') return file;
    const content = file.content.replace(dataUriRegex, (fullMatch, mime: string, base64: string) => {
      const existing = seen.get(fullMatch);
      if (existing) return existing;
      const ext = MIME_EXT[mime.toLowerCase()] ?? 'bin';
      const path = `assets/media-${assets.length + 1}.${ext}`;
      seen.set(fullMatch, path);
      assets.push({ path, base64 });
      return path;
    });
    return { ...file, content };
  });

  return { files: updatedFiles, assets };
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadSingleFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  triggerDownload(blob, filename);
}

export async function downloadProjectZip(
  project: ProjectSchema,
  format: ExportFormat = 'css',
): Promise<void> {
  const zip = new JSZip();
  const rawFiles = generateProjectFiles(project, format);
  const { files, assets } = extractBase64Assets(rawFiles);

  for (const file of files) {
    zip.file(file.filename, file.content);
  }
  for (const asset of assets) {
    zip.file(asset.path, asset.base64, { base64: true });
  }

  const deployWorkflow = `name: Deploy to GitHub Pages

on:
  push:
    branches: ["main"]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  deploy:
    environment:
      name: github-pages
      url: \${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: '.'
      - id: deployment
        uses: actions/deploy-pages@v4
`;
  zip.file('.github/workflows/deploy.yml', deployWorkflow);

  const readme = `# ${project.name}

เว็บไซต์นี้สร้างด้วย **FlowWeb** (All-in-One Flowchart & Design Studio)

## วิธีเปิดใช้งาน
1. แตกไฟล์ ZIP นี้
2. ดับเบิลคลิกไฟล์ \`index.html\` เพื่อเปิดดูในเบราว์เซอร์ได้ทันที

## วิธี Publish ขึ้น GitHub Pages ฟรี (ใน 1 นาที)
โปรเจกต์นี้แนบไฟล์ \`.github/workflows/deploy.yml\` มาให้พร้อมแล้ว:
1. Push ไฟล์ทั้งหมดขึ้น GitHub repository (branch \`main\`)
2. ไปที่ **Settings → Pages → Source: GitHub Actions**
3. เว็บไซต์จะออนไลน์อัตโนมัติทุกครั้งที่คุณ push โค้ด!

## ไฟล์ในโปรเจกต์
${files.map((f) => `- \`${f.filename}\``).join('\n')}
`;

  zip.file('README.md', readme);

  const blob = await zip.generateAsync({ type: 'blob' });
  const zipName = `${toSlug(project.name, 'flowweb-site')}.zip`;
  triggerDownload(blob, zipName);
}

export function downloadProjectJson(project: ProjectSchema): void {
  const json = JSON.stringify(project, null, 2);
  downloadSingleFile(
    `${toSlug(project.name, 'flowweb-project')}.flowweb.json`,
    json,
    'application/json;charset=utf-8',
  );
}

export function parseProjectJson(raw: string): ProjectSchema {
  const parsed = JSON.parse(raw) as Partial<ProjectSchema>;
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.pages) || !parsed.theme) {
    throw new Error('ไฟล์ JSON ไม่ใช่รูปแบบโปรเจกต์ FlowWeb ที่ถูกต้อง');
  }
  if (parsed.pages.length === 0) {
    throw new Error('โปรเจกต์ต้องมีอย่างน้อย 1 หน้า');
  }
  for (const page of parsed.pages) {
    if (
      !page ||
      typeof page.id !== 'string' ||
      typeof page.name !== 'string' ||
      !Array.isArray(page.sections) ||
      !page.position ||
      typeof page.position.x !== 'number' ||
      typeof page.position.y !== 'number'
    ) {
      throw new Error('ข้อมูลหน้าเว็บในไฟล์ JSON ไม่สมบูรณ์');
    }
  }
  const usedSlugs: string[] = [];
  const normalizedPages = parsed.pages.map((page) => {
    const slug = ensureUniqueSlug(page.isHome ? 'index' : page.slug || page.name, usedSlugs, 'page');
    usedSlugs.push(slug);
    return {
      ...page,
      slug,
      canvas: page.canvas && Array.isArray(page.canvas.layers)
        ? {
            ...page.canvas,
            layers: page.canvas.layers.map((layer) => ({
              ...layer,
              filters: { ...DEFAULT_FILTERS, ...(layer.filters ?? {}) },
              shadow: { ...DEFAULT_SHADOW, ...(layer.shadow ?? {}) },
              pathPoints: Array.isArray(layer.pathPoints) ? layer.pathPoints : [],
            })),
          }
        : undefined,
    };
  });
  return {
    version: typeof parsed.version === 'number' ? parsed.version : 1,
    name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : 'Imported Project',
    theme: parsed.theme,
    pages: normalizedPages,
    notes: Array.isArray(parsed.notes)
      ? parsed.notes.filter(
          (n) =>
            n &&
            typeof n.id === 'string' &&
            typeof n.text === 'string' &&
            n.position &&
            typeof n.position.x === 'number' &&
            typeof n.position.y === 'number',
        )
      : undefined,
    customCss: typeof parsed.customCss === 'string' ? parsed.customCss : undefined,
    customJs: typeof parsed.customJs === 'string' ? parsed.customJs : undefined,
    faviconUrl: typeof parsed.faviconUrl === 'string' ? parsed.faviconUrl : undefined,
    ogImageUrl: typeof parsed.ogImageUrl === 'string' ? parsed.ogImageUrl : undefined,
    updatedAt: new Date().toISOString(),
  };
}
