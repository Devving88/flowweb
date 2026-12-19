export interface ThemeTokens {
  presetId: string;
  primary: string;
  accent: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  fontFamily: string;
  borderRadius: number;
  maxWidth: number;
}

export interface LinkRef {
  id: string;
  label: string;
  targetPageId?: string;
  externalUrl?: string;
}

export interface NavbarSection {
  id: string;
  type: 'navbar';
  brand: string;
  links: LinkRef[];
  cta?: LinkRef;
  sticky: boolean;
}

export interface HeroSection {
  id: string;
  type: 'hero';
  eyebrow: string;
  heading: string;
  subheading: string;
  align: 'center' | 'left';
  primaryCta: LinkRef;
  secondaryCta?: LinkRef;
  backgroundStyle: 'default' | 'subtle' | 'gradient';
}

export interface FeatureItem {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface FeaturesSection {
  id: string;
  type: 'features';
  heading: string;
  subheading: string;
  columns: 2 | 3;
  items: FeatureItem[];
}

export interface ContentSection {
  id: string;
  type: 'content';
  eyebrow: string;
  heading: string;
  body: string;
  imageUrl: string;
  imageAlt: string;
  imageSide: 'right' | 'left';
  cta?: LinkRef;
}

export interface PricingTier {
  id: string;
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  highlighted: boolean;
  cta: LinkRef;
}

export interface PricingSection {
  id: string;
  type: 'pricing';
  heading: string;
  subheading: string;
  tiers: PricingTier[];
}

export interface CtaSection {
  id: string;
  type: 'cta';
  heading: string;
  subheading: string;
  style: 'primary' | 'surface' | 'dark';
  cta: LinkRef;
}

export interface FormField {
  id: string;
  label: string;
  name: string;
  type: 'text' | 'email' | 'tel' | 'textarea';
  placeholder: string;
  required: boolean;
}

export interface FormSection {
  id: string;
  type: 'form';
  heading: string;
  subheading: string;
  fields: FormField[];
  submitLabel: string;
  submitTargetPageId?: string;
}

export interface FooterSection {
  id: string;
  type: 'footer';
  brand: string;
  description: string;
  links: LinkRef[];
  copyright: string;
}

export type Section =
  | NavbarSection
  | HeroSection
  | FeaturesSection
  | ContentSection
  | PricingSection
  | CtaSection
  | FormSection
  | FooterSection;

export type SectionType = Section['type'];

export interface PagePosition {
  x: number;
  y: number;
}

export type CanvasLayerType =
  | 'text'
  | 'rect'
  | 'circle'
  | 'line'
  | 'button'
  | 'image'
  | 'video'
  | 'sticker'
  | 'path';

export type LayerMask =
  | 'none'
  | 'circle'
  | 'rounded'
  | 'triangle'
  | 'diamond'
  | 'hexagon'
  | 'star'
  | 'heart';

export type LayerAnimation =
  | 'none'
  | 'float'
  | 'pulse'
  | 'spin'
  | 'bounce'
  | 'wiggle'
  | 'flip3d'
  | 'tilt3d'
  | 'glow'
  | 'shimmer';

export type LayerEntrance =
  | 'none'
  | 'fade-in'
  | 'slide-up'
  | 'slide-down'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-in'
  | 'flip-in-x'
  | 'flip-in-y'
  | 'bounce-in'
  | 'blur-in';

export type LayerHoverEffect = 'none' | 'lift' | 'scale' | 'tilt' | 'glow' | 'rotate';

export type TextShadowPreset = 'none' | 'soft' | 'pop3d' | 'neon';

export type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'difference';

export interface LayerFilters {
  blur: number; // px (0 - 24)
  brightness: number; // % (0 - 200)
  contrast: number; // % (0 - 200)
  saturate: number; // % (0 - 200)
  hueRotate: number; // deg (0 - 360)
  grayscale: number; // % (0 - 100)
  sepia: number; // % (0 - 100)
}

export interface LayerShadow {
  enabled: boolean;
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
}

export interface CanvasLayer {
  id: string;
  name: string;
  type: CanvasLayerType;
  visible: boolean;
  locked: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees
  rotateX?: number; // 3D degrees (-80..80)
  rotateY?: number; // 3D degrees (-80..80)
  perspective?: number; // px (0 = off, e.g. 800)
  translateZ?: number; // px
  skewX?: number; // degrees
  skewY?: number; // degrees
  flipX?: boolean;
  flipY?: boolean;
  opacity: number; // 0 - 1
  blendMode: BlendMode;
  backdropBlur?: number; // px glassmorphism (0 - 32)
  textShadow?: TextShadowPreset;
  // Fill / Gradient
  fill: string;
  useGradient: boolean;
  gradientEnd: string;
  gradientAngle: number;
  // Border
  strokeColor: string;
  strokeWidth: number;
  strokeStyle: 'solid' | 'dashed' | 'dotted';
  borderRadius: number;
  // Typography (for text & button)
  text: string;
  color: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number;
  letterSpacing: number;
  textAlign: 'left' | 'center' | 'right';
  // Image / GIF / Video
  imageSrc: string;
  imageFit: 'cover' | 'contain' | 'fill';
  // Decorative Mask & CSS Motion Animation
  mask?: LayerMask;
  animation?: LayerAnimation;
  entrance?: LayerEntrance;
  animDuration?: number; // seconds (0.2 - 3)
  animDelay?: number; // ms (0 - 3000)
  hoverEffect?: LayerHoverEffect;
  // Freehand SVG path (relative to width/height)
  pathPoints: Array<{ x: number; y: number }>;
  // Filters & Shadow
  filters: LayerFilters;
  shadow: LayerShadow;
  // Interactive link (exports real <a> tag!)
  targetPageId?: string;
  externalUrl?: string;
  // Grouping support (layers sharing the same groupId move together)
  groupId?: string;
}

export type ArtboardPlacement = 'top' | 'replace-hero' | 'bottom';

export interface CanvasArtboard {
  enabled: boolean;
  width: number;
  height: number;
  background: string;
  useGradient: boolean;
  gradientEnd: string;
  gradientAngle: number;
  gridSize: number;
  showGrid: boolean;
  snapToGrid: boolean;
  mobileScale?: 'fit' | 'tall';
  placement?: ArtboardPlacement;
  layers: CanvasLayer[];
}

export interface PageData {
  id: string;
  name: string;
  slug: string;
  description: string;
  isHome: boolean;
  position: PagePosition;
  sections: Section[];
  canvas?: CanvasArtboard;
}

export type StickyNoteColor = 'yellow' | 'pink' | 'blue' | 'green' | 'purple';

export interface FlowStickyNote {
  id: string;
  text: string;
  color: StickyNoteColor;
  position: PagePosition;
  votes?: number;
}

export interface ProjectSchema {
  version: number;
  name: string;
  theme: ThemeTokens;
  pages: PageData[];
  notes?: FlowStickyNote[];
  customCss?: string;
  customJs?: string;
  faviconUrl?: string;
  ogImageUrl?: string;
  updatedAt: string;
}

export interface GeneratedFile {
  filename: string;
  content: string;
  language: 'html' | 'css' | 'mermaid';
}

export interface LinkAnchor {
  handleId: string;
  sectionId: string;
  label: string;
  kind: 'link' | 'cta' | 'form';
  targetPageId?: string;
}

/** Extract all interactive link/CTA/form handles belonging to a page. */
export function extractPageLinkAnchors(page: PageData): LinkAnchor[] {
  const anchors: LinkAnchor[] = [];

  for (const section of page.sections) {
    switch (section.type) {
      case 'navbar':
        for (const link of section.links) {
          anchors.push({
            handleId: `link:${section.id}:${link.id}`,
            sectionId: section.id,
            label: `เมนู: ${link.label || 'ลิงก์'}`,
            kind: 'link',
            targetPageId: link.targetPageId,
          });
        }
        if (section.cta) {
          anchors.push({
            handleId: `link:${section.id}:${section.cta.id}`,
            sectionId: section.id,
            label: `ปุ่ม Navbar: ${section.cta.label || 'ปุ่ม'}`,
            kind: 'cta',
            targetPageId: section.cta.targetPageId,
          });
        }
        break;
      case 'hero':
        anchors.push({
          handleId: `link:${section.id}:${section.primaryCta.id}`,
          sectionId: section.id,
          label: `Hero: ${section.primaryCta.label || 'ปุ่มหลัก'}`,
          kind: 'cta',
          targetPageId: section.primaryCta.targetPageId,
        });
        if (section.secondaryCta) {
          anchors.push({
            handleId: `link:${section.id}:${section.secondaryCta.id}`,
            sectionId: section.id,
            label: `Hero: ${section.secondaryCta.label || 'ปุ่มรอง'}`,
            kind: 'cta',
            targetPageId: section.secondaryCta.targetPageId,
          });
        }
        break;
      case 'content':
        if (section.cta) {
          anchors.push({
            handleId: `link:${section.id}:${section.cta.id}`,
            sectionId: section.id,
            label: `Content: ${section.cta.label || 'ปุ่ม'}`,
            kind: 'cta',
            targetPageId: section.cta.targetPageId,
          });
        }
        break;
      case 'pricing':
        for (const tier of section.tiers) {
          anchors.push({
            handleId: `link:${section.id}:${tier.cta.id}`,
            sectionId: section.id,
            label: `${tier.name}: ${tier.cta.label || 'เลือกแพ็กเกจ'}`,
            kind: 'cta',
            targetPageId: tier.cta.targetPageId,
          });
        }
        break;
      case 'cta':
        anchors.push({
          handleId: `link:${section.id}:${section.cta.id}`,
          sectionId: section.id,
          label: `CTA: ${section.cta.label || 'ปุ่ม'}`,
          kind: 'cta',
          targetPageId: section.cta.targetPageId,
        });
        break;
      case 'form':
        anchors.push({
          handleId: `form:${section.id}`,
          sectionId: section.id,
          label: `ส่งฟอร์ม: ${section.submitLabel || 'ส่งข้อมูล'}`,
          kind: 'form',
          targetPageId: section.submitTargetPageId,
        });
        break;
      case 'footer':
        for (const link of section.links) {
          anchors.push({
            handleId: `link:${section.id}:${link.id}`,
            sectionId: section.id,
            label: `Footer: ${link.label || 'ลิงก์'}`,
            kind: 'link',
            targetPageId: link.targetPageId,
          });
        }
        break;
      default:
        break;
    }
  }

  // Also include interactive freeform canvas layers linked to other pages
  if (page.canvas && page.canvas.enabled) {
    for (const layer of page.canvas.layers) {
      if (!layer.visible) continue;
      if (layer.targetPageId || layer.type === 'button') {
        anchors.push({
          handleId: `canvas:${layer.id}`,
          sectionId: 'canvas',
          label: `Studio: ${layer.name || layer.text || layer.type}`,
          kind: 'cta',
          targetPageId: layer.targetPageId,
        });
      }
    }
  }

  return anchors;
}
