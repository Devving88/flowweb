import JSZip from 'jszip';
import type { ProjectSchema } from '../types/schema';
import { generateProjectFiles } from './generator';
import { toSlug } from './slug';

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

export async function downloadProjectZip(project: ProjectSchema): Promise<void> {
  const zip = new JSZip();
  const files = generateProjectFiles(project);

  for (const file of files) {
    zip.file(file.filename, file.content);
  }

  const readme = `# ${project.name}

เว็บไซต์นี้สร้างด้วย **FlowWeb** (Flowchart-to-Website Builder)

## วิธีเปิดใช้งาน
1. แตกไฟล์ ZIP นี้
2. ดับเบิลคลิกไฟล์ \`index.html\` เพื่อเปิดดูในเบราว์เซอร์ได้ทันที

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
  return {
    version: typeof parsed.version === 'number' ? parsed.version : 1,
    name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : 'Imported Project',
    theme: parsed.theme,
    pages: parsed.pages,
    updatedAt: new Date().toISOString(),
  };
}
