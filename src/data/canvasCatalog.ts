import { createId } from '../lib/slug';
import type {
  BlendMode,
  CanvasArtboard,
  CanvasLayer,
  CanvasLayerType,
  LayerAnimation,
  LayerFilters,
  LayerMask,
  LayerShadow,
} from '../types/schema';

export const MASK_OPTIONS: Array<{ value: LayerMask; label: string }> = [
  { value: 'none', label: 'ปกติ (ไม่ตัดขอบ)' },
  { value: 'circle', label: 'วงกลม' },
  { value: 'rounded', label: 'โค้งมน' },
  { value: 'diamond', label: 'ข้าวหลามตัด' },
  { value: 'hexagon', label: 'หกเหลี่ยม' },
  { value: 'star', label: 'ดาว 5 แฉก' },
  { value: 'heart', label: 'หัวใจ' },
];

export const ANIMATION_OPTIONS: Array<{ value: LayerAnimation; label: string }> = [
  { value: 'none', label: 'นิ่ง (ไม่มี)' },
  { value: 'float', label: 'ลอยขึ้นลง (Float)' },
  { value: 'pulse', label: 'เต้นเบา ๆ (Pulse)' },
  { value: 'spin', label: 'หมุนช้า ๆ (Spin)' },
  { value: 'bounce', label: 'เด้งดึ๋ง (Bounce)' },
  { value: 'wiggle', label: 'ส่ายไปมา (Wiggle)' },
];

export const STICKER_PACKS: Array<{ category: string; items: Array<{ emoji: string; name: string }> }> = [
  {
    category: 'ไฮไลต์ & ประกาย',
    items: [
      { emoji: '✨', name: 'Sparkles' },
      { emoji: '⭐', name: 'Star' },
      { emoji: '🌟', name: 'Glow Star' },
      { emoji: '💫', name: 'Dizzy Star' },
      { emoji: '🔥', name: 'Fire' },
      { emoji: '💥', name: 'Boom' },
      { emoji: '⚡', name: 'Lightning' },
      { emoji: '💎', name: 'Diamond' },
    ],
  },
  {
    category: 'ลูกศร & ป้ายชี้',
    items: [
      { emoji: '👉', name: 'Point Right' },
      { emoji: '👇', name: 'Point Down' },
      { emoji: '🚀', name: 'Rocket' },
      { emoji: '🎯', name: 'Target' },
      { emoji: '📣', name: 'Megaphone' },
      { emoji: '🏷️', name: 'Tag' },
      { emoji: '✅', name: 'Check' },
      { emoji: '🔔', name: 'Bell' },
    ],
  },
  {
    category: 'น่ารัก & ของตกแต่ง',
    items: [
      { emoji: '🎉', name: 'Party' },
      { emoji: '🎊', name: 'Confetti' },
      { emoji: '💖', name: 'Heart' },
      { emoji: '🌈', name: 'Rainbow' },
      { emoji: '🌸', name: 'Sakura' },
      { emoji: '🦋', name: 'Butterfly' },
      { emoji: '🐱', name: 'Cat' },
      { emoji: '👑', name: 'Crown' },
    ],
  },
  {
    category: 'เทคโนโลยี & ครีเอทีฟ',
    items: [
      { emoji: '🎨', name: 'Palette' },
      { emoji: '💻', name: 'Laptop' },
      { emoji: '📱', name: 'Phone' },
      { emoji: '🤖', name: 'Robot' },
      { emoji: '💡', name: 'Idea' },
      { emoji: '🎧', name: 'Headphones' },
      { emoji: '📸', name: 'Camera' },
      { emoji: '🧩', name: 'Puzzle' },
    ],
  },
];

export const DECORATIVE_BADGES: Array<{
  id: string;
  label: string;
  layerType: CanvasLayerType;
  overrides: Partial<CanvasLayer>;
}> = [
  {
    id: 'badge-new',
    label: 'ป้าย NEW!',
    layerType: 'button',
    overrides: {
      name: 'ป้าย NEW!',
      text: 'NEW!',
      width: 96,
      height: 36,
      fill: '#ef4444',
      color: '#ffffff',
      fontSize: 14,
      fontWeight: 800,
      borderRadius: 99,
      rotation: -8,
      animation: 'pulse',
    },
  },
  {
    id: 'badge-sale',
    label: 'ป้ายลดราคา',
    layerType: 'button',
    overrides: {
      name: 'ป้ายลดราคา',
      text: 'SALE -50%',
      width: 140,
      height: 44,
      fill: '#f59e0b',
      useGradient: true,
      gradientEnd: '#ef4444',
      color: '#ffffff',
      fontSize: 15,
      fontWeight: 800,
      borderRadius: 12,
      rotation: 6,
      animation: 'wiggle',
    },
  },
  {
    id: 'badge-hot',
    label: 'ป้าย HOT',
    layerType: 'button',
    overrides: {
      name: 'ป้าย HOT',
      text: '🔥 HOT DEAL',
      width: 146,
      height: 40,
      fill: '#0f172a',
      color: '#fde047',
      fontSize: 14,
      fontWeight: 800,
      borderRadius: 99,
      animation: 'bounce',
    },
  },
  {
    id: 'badge-star-blob',
    label: 'รูปดาวสีสด',
    layerType: 'rect',
    overrides: {
      name: 'รูปดาวสีสด',
      width: 150,
      height: 150,
      fill: '#f59e0b',
      useGradient: true,
      gradientEnd: '#ec4899',
      mask: 'star',
      borderRadius: 0,
      animation: 'spin',
    },
  },
  {
    id: 'badge-heart',
    label: 'หัวใจลอยได้',
    layerType: 'rect',
    overrides: {
      name: 'หัวใจลอยได้',
      width: 140,
      height: 140,
      fill: '#f43f5e',
      useGradient: true,
      gradientEnd: '#fb7185',
      mask: 'heart',
      borderRadius: 0,
      animation: 'float',
    },
  },
  {
    id: 'badge-glass-pill',
    label: 'แคปซูลกระจก',
    layerType: 'button',
    overrides: {
      name: 'แคปซูลกระจก',
      text: '✨ แนะนำสำหรับคุณ',
      width: 210,
      height: 44,
      fill: 'rgba(255,255,255,0.22)',
      strokeColor: 'rgba(255,255,255,0.65)',
      strokeWidth: 1,
      color: '#0f172a',
      fontSize: 14,
      fontWeight: 700,
      borderRadius: 99,
      animation: 'float',
    },
  },
];

export const DEFAULT_FILTERS: LayerFilters = {
  blur: 0,
  brightness: 100,
  contrast: 100,
  saturate: 100,
  hueRotate: 0,
  grayscale: 0,
  sepia: 0,
};

export const DEFAULT_SHADOW: LayerShadow = {
  enabled: false,
  x: 0,
  y: 12,
  blur: 28,
  spread: -6,
  color: 'rgba(15, 23, 42, 0.25)',
};

export const BLEND_MODES: Array<{ value: BlendMode; label: string }> = [
  { value: 'normal', label: 'Normal (ปกติ)' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'color-dodge', label: 'Color Dodge' },
  { value: 'difference', label: 'Difference' },
];

export const FILTER_PRESETS: Array<{ id: string; label: string; filters: LayerFilters }> = [
  { id: 'none', label: 'ต้นฉบับ', filters: { ...DEFAULT_FILTERS } },
  {
    id: 'vivid',
    label: 'Vivid',
    filters: { ...DEFAULT_FILTERS, brightness: 108, contrast: 118, saturate: 145 },
  },
  {
    id: 'noir',
    label: 'Noir B&W',
    filters: { ...DEFAULT_FILTERS, contrast: 135, grayscale: 100, brightness: 96 },
  },
  {
    id: 'vintage',
    label: 'Vintage',
    filters: { ...DEFAULT_FILTERS, sepia: 45, contrast: 95, brightness: 104, saturate: 85 },
  },
  {
    id: 'cool',
    label: 'Cool Tone',
    filters: { ...DEFAULT_FILTERS, hueRotate: 190, saturate: 95, contrast: 108 },
  },
  {
    id: 'dreamy',
    label: 'Dreamy Glow',
    filters: { ...DEFAULT_FILTERS, blur: 1, brightness: 112, saturate: 120, contrast: 94 },
  },
];

export function createEmptyArtboard(primaryColor = '#4f46e5'): CanvasArtboard {
  return {
    enabled: true,
    width: 1080,
    height: 620,
    background: '#ffffff',
    useGradient: false,
    gradientEnd: primaryColor,
    gradientAngle: 135,
    gridSize: 20,
    showGrid: true,
    snapToGrid: true,
    layers: [],
  };
}

export function createCanvasLayer(
  type: CanvasLayerType,
  rawOverrides: Partial<CanvasLayer> = {},
): CanvasLayer {
  const { id: customId, filters: customFilters, shadow: customShadow, ...overrides } = rawOverrides;
  const freshId = typeof customId === 'string' && customId.trim() ? customId : createId('lyr');
  const base: CanvasLayer = {
    id: freshId,
    name: 'Layer',
    type,
    visible: true,
    locked: false,
    x: 120,
    y: 120,
    width: 220,
    height: 120,
    rotation: 0,
    opacity: 1,
    blendMode: 'normal',
    fill: '#4f46e5',
    useGradient: false,
    gradientEnd: '#06b6d4',
    gradientAngle: 135,
    strokeColor: '#0f172a',
    strokeWidth: 0,
    strokeStyle: 'solid',
    borderRadius: 16,
    text: '',
    color: '#0f172a',
    fontFamily: "'IBM Plex Sans Thai', 'Inter', system-ui, sans-serif",
    fontSize: 28,
    fontWeight: 700,
    lineHeight: 1.25,
    letterSpacing: 0,
    textAlign: 'left',
    imageSrc: '',
    imageFit: 'cover',
    pathPoints: [],
    filters: { ...DEFAULT_FILTERS, ...customFilters },
    shadow: { ...DEFAULT_SHADOW, ...customShadow },
  };

  switch (type) {
    case 'text':
      return {
        ...base,
        name: 'ข้อความ',
        width: 360,
        height: 64,
        fill: 'transparent',
        borderRadius: 0,
        text: 'ดับเบิลคลิกเพื่อแก้ไขข้อความ',
        fontSize: 32,
        fontWeight: 700,
        color: '#0f172a',
        ...overrides,
      };
    case 'rect':
      return {
        ...base,
        name: 'สี่เหลี่ยม',
        width: 240,
        height: 160,
        fill: '#4f46e5',
        useGradient: true,
        gradientEnd: '#06b6d4',
        borderRadius: 20,
        ...overrides,
      };
    case 'circle':
      return {
        ...base,
        name: 'วงกลม',
        width: 180,
        height: 180,
        fill: '#06b6d4',
        borderRadius: 999,
        ...overrides,
      };
    case 'line':
      return {
        ...base,
        name: 'เส้นคั่น',
        width: 260,
        height: 6,
        fill: '#0f172a',
        borderRadius: 99,
        ...overrides,
      };
    case 'button':
      return {
        ...base,
        name: 'ปุ่มกด',
        width: 190,
        height: 52,
        fill: '#4f46e5',
        borderRadius: 12,
        text: 'เริ่มต้นเลย →',
        color: '#ffffff',
        fontSize: 16,
        fontWeight: 600,
        textAlign: 'center',
        shadow: {
          ...DEFAULT_SHADOW,
          enabled: true,
          color: 'rgba(79, 70, 229, 0.35)',
          ...customShadow,
        },
        ...overrides,
      };
    case 'image':
      return {
        ...base,
        name: 'รูปภาพ / GIF',
        width: 320,
        height: 220,
        fill: '#e2e8f0',
        borderRadius: 16,
        mask: 'none',
        animation: 'none',
        ...overrides,
      };
    case 'video':
      return {
        ...base,
        name: 'วิดีโอสั้น',
        width: 360,
        height: 220,
        fill: '#0f172a',
        borderRadius: 16,
        mask: 'none',
        animation: 'none',
        ...overrides,
      };
    case 'sticker':
      return {
        ...base,
        name: 'สติกเกอร์',
        width: 110,
        height: 110,
        fill: 'transparent',
        borderRadius: 0,
        text: '✨',
        fontSize: 84,
        textAlign: 'center',
        lineHeight: 1,
        animation: 'float',
        ...overrides,
      };
    case 'path':
      return {
        ...base,
        name: 'เส้นวาดอิสระ',
        fill: 'transparent',
        strokeColor: '#4f46e5',
        strokeWidth: 4,
        borderRadius: 0,
        ...overrides,
      };
  }
}

export type ArtboardTemplateKey = 'poster' | 'promo' | 'blank';

export function createStarterArtboard(
  template: ArtboardTemplateKey,
  primaryPageTargetId?: string,
): CanvasArtboard {
  if (template === 'blank') {
    return createEmptyArtboard();
  }

  if (template === 'promo') {
    return {
      enabled: true,
      width: 1080,
      height: 560,
      background: '#0f172a',
      useGradient: true,
      gradientEnd: '#1e1b4b',
      gradientAngle: 125,
      gridSize: 20,
      showGrid: false,
      snapToGrid: true,
      layers: [
        createCanvasLayer('circle', {
          name: 'แสงฟุ้งสีฟ้า',
          x: 700,
          y: -80,
          width: 420,
          height: 420,
          fill: '#06b6d4',
          opacity: 0.45,
          blendMode: 'screen',
          filters: { ...DEFAULT_FILTERS, blur: 18 },
        }),
        createCanvasLayer('circle', {
          name: 'แสงฟุ้งสีม่วง',
          x: 520,
          y: 190,
          width: 360,
          height: 360,
          fill: '#a855f7',
          opacity: 0.4,
          blendMode: 'screen',
          filters: { ...DEFAULT_FILTERS, blur: 18 },
        }),
        createCanvasLayer('rect', {
          name: 'ป้ายโปรโมชัน',
          x: 76,
          y: 96,
          width: 170,
          height: 34,
          fill: 'rgba(255,255,255,0.12)',
          useGradient: false,
          strokeColor: 'rgba(255,255,255,0.28)',
          strokeWidth: 1,
          borderRadius: 99,
        }),
        createCanvasLayer('text', {
          name: 'ข้อความป้าย',
          x: 84,
          y: 103,
          width: 154,
          height: 24,
          text: 'FLASH SALE 50%',
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: 1.5,
          color: '#67e8f9',
          textAlign: 'center',
        }),
        createCanvasLayer('text', {
          name: 'พาดหัวโปรโมชัน',
          x: 76,
          y: 154,
          width: 560,
          height: 150,
          text: 'ออกแบบเว็บสวยแบบอิสระ เหมือนใช้ Photoshop',
          fontSize: 50,
          fontWeight: 800,
          lineHeight: 1.15,
          color: '#f8fafc',
        }),
        createCanvasLayer('text', {
          name: 'คำบรรยาย',
          x: 76,
          y: 320,
          width: 490,
          height: 70,
          text: 'ลากวาง Layer ซ้อนทับ ปรับฟิลเตอร์ Blur / Glow / Blend Mode และวาดเส้นได้อิสระ พร้อม Export โค้ดทันที',
          fontSize: 18,
          fontWeight: 400,
          lineHeight: 1.55,
          color: '#cbd5e1',
        }),
        createCanvasLayer('button', {
          name: 'ปุ่มรับสิทธิ์',
          x: 76,
          y: 418,
          width: 220,
          height: 54,
          fill: '#4f46e5',
          useGradient: true,
          gradientEnd: '#06b6d4',
          text: 'รับข้อเสนอพิเศษ →',
          targetPageId: primaryPageTargetId,
        }),
      ],
    };
  }

  // Default: 'poster'
  return {
    enabled: true,
    width: 1080,
    height: 600,
    background: '#f8fafc',
    useGradient: true,
    gradientEnd: '#eef2ff',
    gradientAngle: 135,
    gridSize: 20,
    showGrid: true,
    snapToGrid: true,
    layers: [
      createCanvasLayer('circle', {
        name: 'วงกลมตกแต่งใหญ่',
        x: 690,
        y: 60,
        width: 340,
        height: 340,
        fill: '#4f46e5',
        useGradient: true,
        gradientEnd: '#06b6d4',
        opacity: 0.9,
        shadow: { ...DEFAULT_SHADOW, enabled: true, color: 'rgba(79,70,229,0.28)', blur: 40, y: 20 },
      }),
      createCanvasLayer('circle', {
        name: 'วงกลม Blend Overlay',
        x: 600,
        y: 230,
        width: 240,
        height: 240,
        fill: '#f43f5e',
        opacity: 0.72,
        blendMode: 'multiply',
      }),
      createCanvasLayer('rect', {
        name: 'การ์ดกระจกด้านหน้า',
        x: 560,
        y: 160,
        width: 320,
        height: 210,
        fill: 'rgba(255,255,255,0.82)',
        useGradient: false,
        strokeColor: '#ffffff',
        strokeWidth: 2,
        borderRadius: 24,
        rotation: -4,
        shadow: { ...DEFAULT_SHADOW, enabled: true, blur: 36, y: 18, color: 'rgba(15,23,42,0.16)' },
      }),
      createCanvasLayer('text', {
        name: 'ข้อความในการ์ด',
        x: 590,
        y: 205,
        width: 260,
        height: 110,
        text: 'Layers + Blend\n+ Filters\n+ Freehand',
        fontSize: 28,
        fontWeight: 800,
        lineHeight: 1.25,
        color: '#1e293b',
        rotation: -4,
      }),
      createCanvasLayer('line', {
        name: 'เส้นตกแต่งสีหลัก',
        x: 72,
        y: 120,
        width: 72,
        height: 6,
        fill: '#4f46e5',
      }),
      createCanvasLayer('text', {
        name: 'หัวข้อโปสเตอร์',
        x: 72,
        y: 148,
        width: 470,
        height: 140,
        text: 'ออกแบบอิสระได้\nดั่งใจในทุกพิกเซล',
        fontSize: 52,
        fontWeight: 800,
        lineHeight: 1.15,
        color: '#0f172a',
      }),
      createCanvasLayer('text', {
        name: 'คำอธิบายโปสเตอร์',
        x: 72,
        y: 300,
        width: 440,
        height: 76,
        text: 'ซ้อน Layer, หมุนเอียง, ใส่เงา, ปรับสีและฟิลเตอร์แบบ Photoshop แล้ว Export เป็นโค้ด HTML/CSS ที่ใช้งานได้จริงทันที',
        fontSize: 18,
        fontWeight: 400,
        lineHeight: 1.55,
        color: '#475569',
      }),
      createCanvasLayer('button', {
        name: 'ปุ่มหลัก',
        x: 72,
        y: 412,
        width: 210,
        height: 54,
        fill: '#4f46e5',
        text: 'ดูรายละเอียดเพิ่มเติม',
        targetPageId: primaryPageTargetId,
      }),
    ],
  };
}
