import { createId } from '../lib/slug';
import type {
  BlendMode,
  CanvasArtboard,
  CanvasLayer,
  CanvasLayerType,
  LayerAnimation,
  LayerEntrance,
  LayerFilters,
  LayerHoverEffect,
  LayerMask,
  LayerShadow,
  PageData,
  TextShadowPreset,
  ThemeTokens,
} from '../types/schema';

export const TRANSFORM_3D_PRESETS: Array<{
  id: string;
  label: string;
  patch: Pick<CanvasLayer, 'perspective' | 'rotateX' | 'rotateY' | 'translateZ' | 'skewX' | 'skewY'>;
}> = [
  { id: 'flat', label: 'ปกติ', patch: { perspective: 0, rotateX: 0, rotateY: 0, translateZ: 0, skewX: 0, skewY: 0 } },
  { id: 'tilt-l', label: 'เอียงซ้าย 3D', patch: { perspective: 900, rotateX: 4, rotateY: -22, translateZ: 20, skewX: 0, skewY: 0 } },
  { id: 'tilt-r', label: 'เอียงขวา 3D', patch: { perspective: 900, rotateX: 4, rotateY: 22, translateZ: 20, skewX: 0, skewY: 0 } },
  { id: 'float3d', label: 'การ์ดลอย 3D', patch: { perspective: 900, rotateX: 16, rotateY: -12, translateZ: 30, skewX: 0, skewY: 0 } },
  { id: 'iso', label: 'Isometric', patch: { perspective: 1000, rotateX: 35, rotateY: -28, translateZ: 0, skewX: 0, skewY: 0 } },
  { id: 'top', label: 'Perspective Top', patch: { perspective: 700, rotateX: 28, rotateY: 0, translateZ: 0, skewX: 0, skewY: 0 } },
];

export const ENTRANCE_OPTIONS: Array<{ value: LayerEntrance; label: string }> = [
  { value: 'none', label: 'ไม่มี (แสดงทันที)' },
  { value: 'fade-in', label: 'Fade In (ค่อย ๆ ปรากฏ)' },
  { value: 'slide-up', label: 'Slide Up (เลื่อนขึ้น)' },
  { value: 'slide-down', label: 'Slide Down (เลื่อนลง)' },
  { value: 'slide-left', label: 'Slide Left (เลื่อนจากขวา)' },
  { value: 'slide-right', label: 'Slide Right (เลื่อนจากซ้าย)' },
  { value: 'zoom-in', label: 'Zoom In (ซูมเข้า)' },
  { value: 'flip-in-x', label: 'Flip In X (พลิก 3D แนวนอน)' },
  { value: 'flip-in-y', label: 'Flip In Y (พลิก 3D แนวตั้ง)' },
  { value: 'bounce-in', label: 'Bounce In (เด้งเข้า)' },
  { value: 'blur-in', label: 'Blur In (ชัดจากเบลอ)' },
];

export const HOVER_OPTIONS: Array<{ value: LayerHoverEffect; label: string }> = [
  { value: 'none', label: 'ไม่มี' },
  { value: 'lift', label: 'Lift (ลอยขึ้น)' },
  { value: 'scale', label: 'Scale (ขยายเมื่อชี้)' },
  { value: 'tilt', label: '3D Tilt (เอียง 3D เมื่อชี้)' },
  { value: 'glow', label: 'Glow (เรืองแสง)' },
  { value: 'rotate', label: 'Rotate (หมุนเบา ๆ)' },
];

export const TEXT_SHADOW_OPTIONS: Array<{ value: TextShadowPreset; label: string }> = [
  { value: 'none', label: 'ไม่มี' },
  { value: 'soft', label: 'เงาฟุ้ง (Soft)' },
  { value: 'pop3d', label: 'ตัวอักษรนูน 3D (Pop 3D)' },
  { value: 'neon', label: 'เรืองแสงนีออน (Neon Glow)' },
];

export const MASK_OPTIONS: Array<{ value: LayerMask; label: string }> = [
  { value: 'none', label: 'ปกติ (ไม่ตัดขอบ)' },
  { value: 'circle', label: 'วงกลม' },
  { value: 'rounded', label: 'โค้งมน' },
  { value: 'triangle', label: 'สามเหลี่ยม' },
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
  { value: 'flip3d', label: 'หมุนพลิก 3D (Flip 3D)' },
  { value: 'tilt3d', label: 'เอียง 3D ส่ายไปมา (Tilt 3D)' },
  { value: 'glow', label: 'เรืองแสงเป็นจังหวะ (Glow)' },
  { value: 'shimmer', label: 'วาวแสง (Shimmer)' },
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

export type ArtboardTemplateKey = 'poster' | 'promo' | 'bio' | 'product' | 'blank';

export function createStarterArtboard(
  template: ArtboardTemplateKey,
  primaryPageTargetId?: string,
): CanvasArtboard {
  if (template === 'blank') {
    return createEmptyArtboard();
  }

  if (template === 'bio') {
    return {
      enabled: true,
      width: 680,
      height: 760,
      background: '#fdf2f8',
      useGradient: true,
      gradientEnd: '#eef2ff',
      gradientAngle: 160,
      gridSize: 20,
      showGrid: false,
      snapToGrid: true,
      layers: [
        createCanvasLayer('circle', {
          name: 'รูปโปรไฟล์วงกลม',
          x: 270,
          y: 68,
          width: 140,
          height: 140,
          fill: '#4f46e5',
          useGradient: true,
          gradientEnd: '#ec4899',
          shadow: { ...DEFAULT_SHADOW, enabled: true, color: 'rgba(79,70,229,0.28)', blur: 32, y: 14 },
        }),
        createCanvasLayer('sticker', {
          name: 'ไอคอนโปรไฟล์',
          x: 295,
          y: 92,
          width: 90,
          height: 90,
          text: '🚀',
          fontSize: 64,
          animation: 'float',
        }),
        createCanvasLayer('text', {
          name: 'ชื่อโปรไฟล์',
          x: 120,
          y: 232,
          width: 440,
          height: 48,
          text: '@yourbrand.studio',
          fontSize: 32,
          fontWeight: 800,
          textAlign: 'center',
          color: '#0f172a',
        }),
        createCanvasLayer('text', {
          name: 'คำแนะนำตัว',
          x: 110,
          y: 282,
          width: 460,
          height: 54,
          text: 'นักออกแบบเว็บไซต์ & ครีเอเตอร์ • รวมลิงก์ทั้งหมดไว้ที่นี่',
          fontSize: 17,
          fontWeight: 500,
          textAlign: 'center',
          color: '#475569',
        }),
        createCanvasLayer('button', {
          name: 'ลิงก์ 1',
          x: 120,
          y: 368,
          width: 440,
          height: 60,
          fill: '#0f172a',
          borderRadius: 16,
          text: '🌐 ดูผลงานทั้งหมด',
          fontSize: 18,
          targetPageId: primaryPageTargetId,
        }),
        createCanvasLayer('button', {
          name: 'ลิงก์ 2',
          x: 120,
          y: 448,
          width: 440,
          height: 60,
          fill: '#4f46e5',
          useGradient: true,
          gradientEnd: '#06b6d4',
          borderRadius: 16,
          text: '💬 ติดต่อร่วมงาน',
          fontSize: 18,
          targetPageId: primaryPageTargetId,
        }),
        createCanvasLayer('button', {
          name: 'ลิงก์ 3',
          x: 120,
          y: 528,
          width: 440,
          height: 60,
          fill: '#ffffff',
          color: '#0f172a',
          strokeColor: '#cbd5e1',
          strokeWidth: 2,
          borderRadius: 16,
          text: '📦 ดาวน์โหลด Template ฟรี',
          fontSize: 18,
          shadow: { ...DEFAULT_SHADOW, enabled: true, blur: 18, y: 8, color: 'rgba(15,23,42,0.08)' },
        }),
      ],
    };
  }

  if (template === 'product') {
    return {
      enabled: true,
      width: 960,
      height: 540,
      background: '#ffffff',
      useGradient: false,
      gradientEnd: '#f8fafc',
      gradientAngle: 135,
      gridSize: 20,
      showGrid: false,
      snapToGrid: true,
      layers: [
        createCanvasLayer('rect', {
          name: 'พื้นหลังการ์ดสินค้า',
          x: 60,
          y: 60,
          width: 840,
          height: 420,
          fill: '#f8fafc',
          useGradient: false,
          strokeColor: '#e2e8f0',
          strokeWidth: 2,
          borderRadius: 28,
          shadow: { ...DEFAULT_SHADOW, enabled: true, blur: 40, y: 18, color: 'rgba(15,23,42,0.1)' },
        }),
        createCanvasLayer('rect', {
          name: 'กรอบรูปสินค้า',
          x: 92,
          y: 92,
          width: 356,
          height: 356,
          fill: '#4f46e5',
          useGradient: true,
          gradientEnd: '#06b6d4',
          borderRadius: 22,
        }),
        createCanvasLayer('sticker', {
          name: 'ไอคอนสินค้า',
          x: 180,
          y: 180,
          width: 180,
          height: 180,
          text: '🎧',
          fontSize: 132,
          animation: 'float',
        }),
        createCanvasLayer('button', {
          name: 'ป้ายสินค้าขายดี',
          x: 492,
          y: 112,
          width: 144,
          height: 36,
          fill: '#f43f5e',
          borderRadius: 99,
          text: '🔥 ขายดี #1',
          fontSize: 14,
          fontWeight: 700,
          animation: 'pulse',
        }),
        createCanvasLayer('text', {
          name: 'ชื่อสินค้า',
          x: 492,
          y: 168,
          width: 370,
          height: 60,
          text: 'Studio Pro Headphones',
          fontSize: 34,
          fontWeight: 800,
          color: '#0f172a',
        }),
        createCanvasLayer('text', {
          name: 'รายละเอียดสินค้า',
          x: 492,
          y: 236,
          width: 360,
          height: 76,
          text: 'เสียงคมชัดระดับสตูดิโอ ตัดเสียงรบกวนอัจฉริยะ แบตเตอรี่ใช้งานยาวนาน 40 ชั่วโมง',
          fontSize: 17,
          fontWeight: 400,
          lineHeight: 1.55,
          color: '#475569',
        }),
        createCanvasLayer('text', {
          name: 'ราคาสินค้า',
          x: 492,
          y: 326,
          width: 240,
          height: 52,
          text: '฿4,990',
          fontSize: 40,
          fontWeight: 800,
          color: '#4f46e5',
        }),
        createCanvasLayer('button', {
          name: 'ปุ่มสั่งซื้อ',
          x: 492,
          y: 392,
          width: 220,
          height: 56,
          fill: '#0f172a',
          borderRadius: 14,
          text: 'สั่งซื้อทันที →',
          fontSize: 18,
          targetPageId: primaryPageTargetId,
        }),
      ],
    };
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

/** Build a brand-matched Studio Artboard directly from a page's actual Hero/Content/Features and Theme. */
export function createArtboardFromPage(page: PageData, theme: ThemeTokens): CanvasArtboard {
  const hero = page.sections.find((s) => s.type === 'hero');
  const content = page.sections.find((s) => s.type === 'content');
  const features = page.sections.find((s) => s.type === 'features');
  const ctaSec = page.sections.find((s) => s.type === 'cta');
  const navbar = page.sections.find((s) => s.type === 'navbar');

  const eyebrow =
    (hero?.type === 'hero' && hero.eyebrow) ||
    (content?.type === 'content' && content.eyebrow) ||
    (navbar?.type === 'navbar' && navbar.brand) ||
    page.name;
  const heading =
    (hero?.type === 'hero' && hero.heading) ||
    (content?.type === 'content' && content.heading) ||
    (ctaSec?.type === 'cta' && ctaSec.heading) ||
    page.name;
  const subheading =
    (hero?.type === 'hero' && hero.subheading) ||
    (content?.type === 'content' && content.body) ||
    (ctaSec?.type === 'cta' && ctaSec.subheading) ||
    page.description ||
    '';
  const primaryCta =
    (hero?.type === 'hero' && hero.primaryCta) ||
    (content?.type === 'content' && content.cta) ||
    (ctaSec?.type === 'cta' && ctaSec.cta) ||
    undefined;
  const secondaryCta = hero?.type === 'hero' ? hero.secondaryCta : undefined;

  const featureItems = features?.type === 'features' ? features.items : [];
  const leadIcon = featureItems[0]?.icon || '✨';
  const leadTitle = featureItems[0]?.title || eyebrow;
  const leadDesc = featureItems[0]?.description || subheading;

  const primary = theme.primary || '#4f46e5';
  const accent = theme.accent || '#06b6d4';
  const bgStart = theme.background || '#ffffff';
  const bgEnd = theme.surface || '#f8fafc';
  const textColor = theme.text || '#0f172a';
  const mutedColor = theme.muted || '#475569';
  const fontFamily = theme.fontFamily || "'IBM Plex Sans Thai', 'Inter', system-ui, sans-serif";

  const layers: CanvasLayer[] = [
    createCanvasLayer('circle', {
      name: 'วงกลมตกแต่งสีรอง',
      x: 720,
      y: -40,
      width: 380,
      height: 380,
      fill: accent,
      useGradient: true,
      gradientEnd: primary,
      opacity: 0.14,
    }),
    createCanvasLayer('circle', {
      name: 'วงกลมตกแต่งสีหลัก',
      x: 560,
      y: 260,
      width: 300,
      height: 300,
      fill: primary,
      opacity: 0.1,
    }),
    createCanvasLayer('rect', {
      name: 'การ์ดเด่นด้านขวา',
      x: 616,
      y: 120,
      width: 388,
      height: 340,
      fill: 'rgba(255,255,255,0.92)',
      useGradient: false,
      strokeColor: theme.border || '#e2e8f0',
      strokeWidth: 2,
      borderRadius: 28,
      shadow: {
        ...DEFAULT_SHADOW,
        enabled: true,
        blur: 40,
        y: 18,
        color: 'rgba(15,23,42,0.12)',
      },
    }),
    createCanvasLayer('circle', {
      name: 'วงกลมรองไอคอน',
      x: 740,
      y: 162,
      width: 140,
      height: 140,
      fill: primary,
      useGradient: true,
      gradientEnd: accent,
      opacity: 0.16,
    }),
    createCanvasLayer('sticker', {
      name: 'ไอคอนหลัก',
      x: 755,
      y: 176,
      width: 110,
      height: 110,
      text: leadIcon,
      fontSize: 78,
      animation: 'float',
    }),
    createCanvasLayer('text', {
      name: 'หัวข้อการ์ดขวา',
      x: 648,
      y: 320,
      width: 324,
      height: 44,
      text: leadTitle,
      fontFamily,
      fontSize: 22,
      fontWeight: 700,
      textAlign: 'center',
      color: textColor,
    }),
    createCanvasLayer('text', {
      name: 'คำอธิบายการ์ดขวา',
      x: 648,
      y: 366,
      width: 324,
      height: 68,
      text: leadDesc,
      fontFamily,
      fontSize: 15,
      fontWeight: 400,
      lineHeight: 1.5,
      textAlign: 'center',
      color: mutedColor,
    }),
    createCanvasLayer('rect', {
      name: 'กรอบป้ายแบรนด์',
      x: 72,
      y: 108,
      width: Math.min(280, Math.max(150, eyebrow.length * 11 + 40)),
      height: 36,
      fill: primary,
      useGradient: false,
      opacity: 0.12,
      borderRadius: 99,
    }),
    createCanvasLayer('text', {
      name: 'ชื่อแบรนด์ / ป้าย',
      x: 72,
      y: 115,
      width: Math.min(280, Math.max(150, eyebrow.length * 11 + 40)),
      height: 24,
      text: eyebrow,
      fontFamily,
      fontSize: 14,
      fontWeight: 700,
      textAlign: 'center',
      color: primary,
    }),
    createCanvasLayer('text', {
      name: 'หัวข้อหลัก',
      x: 72,
      y: 162,
      width: 510,
      height: 150,
      text: heading,
      fontFamily,
      fontSize: heading.length > 34 ? 42 : 48,
      fontWeight: 800,
      lineHeight: 1.18,
      color: textColor,
    }),
    createCanvasLayer('text', {
      name: 'คำอธิบาย',
      x: 72,
      y: 318,
      width: 495,
      height: 82,
      text: subheading,
      fontFamily,
      fontSize: 17,
      fontWeight: 400,
      lineHeight: 1.55,
      color: mutedColor,
    }),
  ];

  if (primaryCta) {
    layers.push(
      createCanvasLayer('button', {
        name: `ปุ่ม: ${primaryCta.label}`,
        x: 72,
        y: 424,
        width: Math.min(240, Math.max(170, primaryCta.label.length * 12 + 48)),
        height: 52,
        fill: primary,
        color: '#ffffff',
        fontFamily,
        fontSize: 16,
        fontWeight: 700,
        borderRadius: Math.max(8, Math.min(24, theme.borderRadius || 12)),
        text: primaryCta.label,
        targetPageId: primaryCta.targetPageId,
        externalUrl: primaryCta.externalUrl,
      }),
    );
  }

  if (secondaryCta) {
    const primaryW = primaryCta
      ? Math.min(240, Math.max(170, primaryCta.label.length * 12 + 48))
      : 0;
    layers.push(
      createCanvasLayer('button', {
        name: `ปุ่มรอง: ${secondaryCta.label}`,
        x: 72 + (primaryCta ? primaryW + 16 : 0),
        y: 424,
        width: Math.min(220, Math.max(150, secondaryCta.label.length * 12 + 44)),
        height: 52,
        fill: '#ffffff',
        color: textColor,
        strokeColor: theme.border || '#cbd5e1',
        strokeWidth: 2,
        fontFamily,
        fontSize: 16,
        fontWeight: 700,
        borderRadius: Math.max(8, Math.min(24, theme.borderRadius || 12)),
        text: secondaryCta.label,
        targetPageId: secondaryCta.targetPageId,
        externalUrl: secondaryCta.externalUrl,
        shadow: { ...DEFAULT_SHADOW, enabled: false },
      }),
    );
  }

  return {
    enabled: true,
    width: 1080,
    height: 580,
    background: bgStart,
    useGradient: true,
    gradientEnd: bgEnd,
    gradientAngle: 135,
    gridSize: 20,
    showGrid: false,
    snapToGrid: true,
    layers,
  };
}
