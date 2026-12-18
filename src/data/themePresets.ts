import type { ThemeTokens } from '../types/schema';

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  tokens: ThemeTokens;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'modern-indigo',
    name: 'Modern Indigo',
    description: 'คลีน ทันสมัย เหมาะกับ SaaS และ Startup',
    tokens: {
      presetId: 'modern-indigo',
      primary: '#4f46e5',
      accent: '#06b6d4',
      background: '#ffffff',
      surface: '#f8fafc',
      text: '#0f172a',
      muted: '#475569',
      border: '#e2e8f0',
      fontFamily: "'IBM Plex Sans Thai', 'Inter', system-ui, sans-serif",
      borderRadius: 14,
      maxWidth: 1140,
    },
  },
  {
    id: 'clean-emerald',
    name: 'Clean Emerald',
    description: 'สดใส สบายตา เหมาะกับแบรนด์สุขภาพและการเงิน',
    tokens: {
      presetId: 'clean-emerald',
      primary: '#059669',
      accent: '#10b981',
      background: '#ffffff',
      surface: '#f0fdf4',
      text: '#064e3b',
      muted: '#4b5563',
      border: '#d1fae5',
      fontFamily: "'IBM Plex Sans Thai', 'Inter', system-ui, sans-serif",
      borderRadius: 12,
      maxWidth: 1140,
    },
  },
  {
    id: 'warm-editorial',
    name: 'Warm Editorial',
    description: 'อบอุ่น มีระดับ เหมาะกับสตูดิโอและคาเฟ่',
    tokens: {
      presetId: 'warm-editorial',
      primary: '#c2410c',
      accent: '#d97706',
      background: '#fffcf7',
      surface: '#fef3e2',
      text: '#292524',
      muted: '#57534e',
      border: '#e7e5e4',
      fontFamily: "'IBM Plex Sans Thai', Georgia, serif",
      borderRadius: 10,
      maxWidth: 1080,
    },
  },
  {
    id: 'dark-tech',
    name: 'Dark Tech',
    description: 'เข้มขรึม เท่ เหมาะกับเครื่องมือ Dev และ AI',
    tokens: {
      presetId: 'dark-tech',
      primary: '#6366f1',
      accent: '#38bdf8',
      background: '#0b1120',
      surface: '#111a2e',
      text: '#f1f5f9',
      muted: '#94a3b8',
      border: '#1e293b',
      fontFamily: "'IBM Plex Sans Thai', 'Inter', system-ui, sans-serif",
      borderRadius: 14,
      maxWidth: 1160,
    },
  },
];

export const FONT_OPTIONS = [
  {
    label: 'IBM Plex Sans Thai + Inter (แนะนำ)',
    value: "'IBM Plex Sans Thai', 'Inter', system-ui, sans-serif",
  },
  {
    label: 'Prompt (โมเดิร์น ไทยคมชัด)',
    value: "'Prompt', 'Inter', system-ui, sans-serif",
  },
  {
    label: 'Kanit (โดดเด่น หัวข้อสวย)',
    value: "'Kanit', 'Inter', system-ui, sans-serif",
  },
  {
    label: 'Noto Sans Thai (อ่านง่ายมาตรฐาน)',
    value: "'Noto Sans Thai', 'Inter', system-ui, sans-serif",
  },
  {
    label: 'Mitr (น่ารัก เป็นมิตร)',
    value: "'Mitr', 'Inter', system-ui, sans-serif",
  },
  {
    label: 'Sarabun (ทางการ อ่านยาวสบาย)',
    value: "'Sarabun', system-ui, sans-serif",
  },
  {
    label: 'Chakra Petch (ไซเบอร์ / เกม / Tech)',
    value: "'Chakra Petch', 'Inter', sans-serif",
  },
  {
    label: 'System Sans (ไม่ใช้ฟอนต์ภายนอก)',
    value: "system-ui, -apple-system, 'Segoe UI', sans-serif",
  },
  {
    label: 'Editorial Serif',
    value: "'IBM Plex Sans Thai', Georgia, 'Times New Roman', serif",
  },
  {
    label: 'Modern Monospace Accent',
    value: "'JetBrains Mono', 'IBM Plex Sans Thai', monospace",
  },
];

export const GOOGLE_FONTS_LINK =
  'https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@400;600;700&family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500&family=Kanit:wght@400;600;700;800&family=Mitr:wght@400;500;600&family=Noto+Sans+Thai:wght@400;500;600;700&family=Prompt:wght@400;500;600;700&family=Sarabun:wght@400;600;700&display=swap';
