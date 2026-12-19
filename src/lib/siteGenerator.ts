import { createSection } from '../data/blockCatalog';
import { createArtboardFromPage } from '../data/canvasCatalog';
import { THEME_PRESETS } from '../data/themePresets';
import { createId, ensureUniqueSlug, sanitizeCssColor } from './slug';
import type { PageData, ProjectSchema, Section } from '../types/schema';

interface SiteBlueprint {
  brand: string;
  headline: string;
  subheadline: string;
  features: Array<{ icon: string; title: string; description: string }>;
  artboardTemplate: 'poster' | 'promo' | 'bio' | 'product';
  themeId: string;
}

function detectBlueprint(prompt: string): SiteBlueprint {
  const lower = prompt.toLowerCase();

  const pickTheme = () => {
    if (/ดำ|มืด|dark|cyber|ai|เกม|game/.test(lower)) return 'dark-tech';
    if (/เขียว|สุขภาพ|คลินิก|โรงพยาบาล|clinic|health|eco|ฟิตเนส/.test(lower)) return 'clean-emerald';
    if (/ส้ม|อบอุ่น|คาเฟ่|กาแฟ|อาหาร|cafe|coffee|bakery|restaurant/.test(lower)) return 'warm-editorial';
    return 'modern-indigo';
  };

  if (/คลินิก|ทันตกรรม|ทำฟัน|แพทย์|clinic|dental|health/.test(lower)) {
    return {
      brand: 'SmileCare Clinic',
      headline: 'รอยยิ้มมั่นใจ ดูแลโดยแพทย์ผู้เชี่ยวชาญ',
      subheadline: 'บริการทันตกรรมและดูแลสุขภาพครบวงจรด้วยเทคโนโลยีทันสมัย สะอาด ปลอดภัย ใส่ใจทุกขั้นตอน',
      features: [
        { icon: '🦷', title: 'เครื่องมือมาตรฐานสากล', description: 'ระบบฆ่าเชื้อและอุปกรณ์ทันตกรรมดิจิทัลที่แม่นยำ' },
        { icon: '👨‍⚕️', title: 'ทีมแพทย์เฉพาะทาง', description: 'ให้คำปรึกษาและวางแผนการรักษาเฉพาะบุคคล' },
        { icon: '📅', title: 'นัดหมายออนไลน์ง่าย', description: 'จองคิวล่วงหน้าผ่านเว็บไซต์ได้ตลอด 24 ชั่วโมง' },
      ],
      artboardTemplate: 'poster',
      themeId: pickTheme(),
    };
  }

  if (/คาเฟ่|กาแฟ|เบเกอรี่|อาหาร|cafe|coffee|bakery|food/.test(lower)) {
    return {
      brand: 'Roast & Bloom',
      headline: 'กาแฟคั่วสดใหม่ หอมกรุ่นทุกเช้า',
      subheadline: 'คัดสรรเมล็ดกาแฟคุณภาพจากดอยสูง พร้อมขนมโฮมเมดอบสดใหม่ในบรรยากาศอบอุ่น',
      features: [
        { icon: '☕', title: 'เมล็ดกาแฟ Single Origin', description: 'คั่วสดสัปดาห์ต่อสัปดาห์ เพื่อรสชาติที่กลมกล่อม' },
        { icon: '🥐', title: 'เบเกอรี่โฮมเมด', description: 'ครัวซองต์และเค้กทำสดใหม่ทุกวัน' },
        { icon: '🌿', title: 'พื้นที่นั่งทำงานสบาย', description: 'Wi-Fi แรง ปลั๊กครบ เหมาะกับการพักผ่อนและประชุม' },
      ],
      artboardTemplate: 'promo',
      themeId: pickTheme(),
    };
  }

  if (/พอร์ต|portfolio|ฟรีแลนซ์|freelance|resume|โปรไฟล์|bio/.test(lower)) {
    return {
      brand: 'Creator Studio',
      headline: 'ออกแบบประสบการณ์ดิจิทัลที่น่าจดจำ',
      subheadline: 'รวบรวมผลงานการออกแบบเว็บไซต์ กราฟิก และโปรเจกต์ล่าสุด พร้อมช่องทางติดต่อร่วมงาน',
      features: [
        { icon: '🎨', title: 'UI / UX Design', description: 'ออกแบบหน้าตาแอปและเว็บให้ใช้งานง่ายและสวยงาม' },
        { icon: '💻', title: 'Web Development', description: 'พัฒนาเว็บไซต์จริง โหลดไว รองรับทุกขนาดหน้าจอ' },
        { icon: '✨', title: 'Branding & Motion', description: 'สร้างอัตลักษณ์แบรนด์และงานอนิเมชันให้น่าดึงดูด' },
      ],
      artboardTemplate: 'bio',
      themeId: pickTheme(),
    };
  }

  if (/ร้านค้า|สินค้า|shop|store|ขายของ|ecommerce|product/.test(lower)) {
    return {
      brand: 'NovaShop',
      headline: 'ช้อปสินค้าคุณภาพ ดีไซน์โดดเด่น ส่งไวถึงบ้าน',
      subheadline: 'คัดสรรสินค้าพรีเมียมพร้อมโปรโมชันพิเศษทุกสัปดาห์ ชำระเงินปลอดภัย มั่นใจได้ทุกคำสั่งซื้อ',
      features: [
        { icon: '🚚', title: 'จัดส่งด่วนทั่วประเทศ', description: 'ส่งสินค้าภายใน 1–2 วันทำการ พร้อมติดตามพัสดุ' },
        { icon: '🛡️', title: 'รับประกันคุณภาพ', description: 'เปลี่ยนคืนสินค้าได้ภายใน 14 วันหากพบปัญหา' },
        { icon: '🎁', title: 'ดีลพิเศษสำหรับสมาชิก', description: 'สะสมแต้มและรับโค้ดส่วนลดสุดคุ้มทุกเดือน' },
      ],
      artboardTemplate: 'product',
      themeId: pickTheme(),
    };
  }

  return {
    brand: 'FlowStudio',
    headline: prompt.trim().length > 6 ? prompt.trim().slice(0, 64) : 'สร้างเว็บไซต์ยุคใหม่ให้เสร็จเร็วกว่าเดิม',
    subheadline: 'ออกแบบโครงสร้างชัดเจน ปรับแต่งได้อิสระ และส่งมอบโค้ด HTML5 + CSS3 ที่สะอาดพร้อมใช้งานจริง',
    features: [
      { icon: '⚡', title: 'รวดเร็วและเสถียร', description: 'โครงสร้างสะอาด โหลดไว รองรับทั้งมือถือและคอมพิวเตอร์' },
      { icon: '🎯', title: 'ตรงโจทย์ธุรกิจ', description: 'จัดวาง Section และเส้นทางผู้ใช้เพื่อเพิ่ม Conversion' },
      { icon: '🚀', title: 'พร้อมเปิดใช้งานจริง', description: 'Export เป็น ZIP พร้อม Deploy ขึ้น GitHub Pages ได้ทันที' },
    ],
    artboardTemplate: 'poster',
    themeId: pickTheme(),
  };
}

export function generateProjectFromPrompt(prompt: string, requestedPages = 4): ProjectSchema {
  const bp = detectBlueprint(prompt);
  const countMatch = prompt.match(/([2-6])\s*(หน้า|pages?)/i);
  const pageCount = Math.min(
    5,
    Math.max(2, countMatch ? Number(countMatch[1]) : requestedPages),
  );
  const theme = {
    ...(THEME_PRESETS.find((t) => t.id === bp.themeId)?.tokens ?? THEME_PRESETS[0].tokens),
  };

  const makeNav = (pagesList: Array<{ id: string; label: string }>, ctaTarget?: string): Section => {
    const nav = createSection('navbar');
    if (nav.type === 'navbar') {
      nav.brand = bp.brand;
      nav.links = pagesList.map((p, idx) => ({ id: `lnk-nav-${idx}-${p.id}`, label: p.label, targetPageId: p.id }));
      nav.cta = { id: `lnk-nav-cta-${Math.random().toString(36).slice(2, 6)}`, label: 'ติดต่อเรา', targetPageId: ctaTarget };
    }
    return nav;
  };

  const makeFooter = (pagesList: Array<{ id: string; label: string }>): Section => {
    const ft = createSection('footer');
    if (ft.type === 'footer') {
      ft.brand = bp.brand;
      ft.description = bp.subheadline;
      ft.copyright = `© 2026 ${bp.brand}. สงวนลิขสิทธิ์`;
      ft.links = pagesList.map((p, idx) => ({ id: `lnk-ft-${idx}-${p.id}`, label: p.label, targetPageId: p.id }));
    }
    return ft;
  };

  const defs: Array<{ id: string; name: string; slug: string; isHome: boolean }> = [
    { id: 'page-home', name: 'หน้าแรก', slug: 'index', isHome: true },
    { id: 'page-services', name: 'บริการ / ราคา', slug: 'services', isHome: false },
    { id: 'page-contact', name: 'ติดต่อเรา', slug: 'contact', isHome: false },
    { id: 'page-thankyou', name: 'ขอบคุณ', slug: 'thank-you', isHome: false },
    { id: 'page-about', name: 'เกี่ยวกับเรา', slug: 'about', isHome: false },
  ].slice(0, pageCount);

  const navSummary = defs
    .filter((d) => d.id !== 'page-thankyou')
    .map((d) => ({ id: d.id, label: d.name }));
  const contactId = defs.find((d) => d.id === 'page-contact')?.id ?? defs[0].id;
  const servicesId = defs.find((d) => d.id === 'page-services')?.id ?? contactId;
  const thankyouId = defs.find((d) => d.id === 'page-thankyou')?.id;

  const usedSlugs: string[] = [];
  const pages: PageData[] = defs.map((d, idx) => {
    const slug = ensureUniqueSlug(d.isHome ? 'index' : d.slug, usedSlugs, 'page');
    usedSlugs.push(slug);
    const sections: Section[] = [makeNav(navSummary, contactId)];

    if (d.id === 'page-home') {
      const hero = createSection('hero');
      if (hero.type === 'hero') {
        hero.eyebrow = bp.brand;
        hero.heading = bp.headline;
        hero.subheading = bp.subheadline;
        hero.primaryCta = { ...hero.primaryCta, label: 'ดูรายละเอียด', targetPageId: servicesId };
        hero.secondaryCta = hero.secondaryCta
          ? { ...hero.secondaryCta, label: 'ติดต่อเรา', targetPageId: contactId }
          : undefined;
      }
      const features = createSection('features');
      if (features.type === 'features') {
        features.heading = `ทำไมต้องเลือก ${bp.brand}?`;
        features.subheading = bp.subheadline;
        features.items = bp.features.map((f, i) => ({ id: `gen-ft-${i}`, ...f }));
      }
      const cta = createSection('cta');
      if (cta.type === 'cta') {
        cta.heading = 'พร้อมเริ่มต้นกับเราแล้วหรือยัง?';
        cta.cta = { ...cta.cta, label: 'ปรึกษาฟรีตอนนี้', targetPageId: contactId };
      }
      sections.push(hero, features, cta);
    } else if (d.id === 'page-services') {
      const pricing = createSection('pricing');
      if (pricing.type === 'pricing') {
        pricing.tiers = pricing.tiers.map((t) => ({
          ...t,
          cta: { ...t.cta, targetPageId: contactId },
        }));
      }
      sections.push(pricing);
    } else if (d.id === 'page-contact') {
      const form = createSection('form');
      if (form.type === 'form') {
        form.heading = `ติดต่อ ${bp.brand}`;
        form.submitTargetPageId = thankyouId;
      }
      sections.push(form);
    } else if (d.id === 'page-thankyou') {
      const hero = createSection('hero');
      if (hero.type === 'hero') {
        hero.eyebrow = 'สำเร็จเรียบร้อย';
        hero.heading = `ขอบคุณที่ติดต่อ ${bp.brand}!`;
        hero.subheading = 'เราได้รับข้อมูลของคุณเรียบร้อยแล้ว ทีมงานจะติดต่อกลับโดยเร็วที่สุด';
        hero.primaryCta = { ...hero.primaryCta, label: 'กลับหน้าแรก', targetPageId: 'page-home' };
        hero.secondaryCta = undefined;
      }
      sections.push(hero);
    } else {
      const content = createSection('content');
      if (content.type === 'content') {
        content.eyebrow = 'เกี่ยวกับเรา';
        content.heading = `เรื่องราวของ ${bp.brand}`;
        content.body = bp.subheadline;
        content.cta = { id: 'gen-about-cta', label: 'ติดต่อเรา', targetPageId: contactId };
      }
      sections.push(content);
    }

    sections.push(makeFooter(navSummary));

    const cols = 2;
    const basePage: PageData = {
      id: d.id,
      name: d.name,
      slug,
      description: bp.subheadline,
      isHome: d.isHome,
      position: {
        x: 60 + (idx % cols) * 440,
        y: 60 + Math.floor(idx / cols) * 560,
      },
      sections,
    };
    return {
      ...basePage,
      canvas: d.isHome ? createArtboardFromPage(basePage, theme) : undefined,
    };
  });

  return {
    version: 1,
    name: bp.brand,
    theme,
    pages,
    notes: [
      {
        id: 'note-gen-1',
        text: `สร้างอัตโนมัติจากโจทย์:\n"${prompt.trim()}"`,
        color: 'yellow',
        position: { x: 60, y: 520 },
      },
    ],
    updatedAt: new Date().toISOString(),
  };
}

/** Build a compact, reliable prompt users can paste into free Gemini / ChatGPT / Claude web UIs. */
export function buildAiSitePrompt(userRequest: string, pageCount = 4): string {
  const safeCount = Math.min(6, Math.max(2, Math.round(pageCount)));
  return `คุณคือผู้เชี่ยวชาญด้านออกแบบเว็บไซต์และ UX Writing ภาษาไทย
กรุณาออกแบบเว็บไซต์ตามโจทย์ต่อไปนี้:
"${userRequest.trim()}"

ข้อกำหนด:
- สร้างทั้งหมด ${safeCount} หน้า (หน้าแรกต้องมี "isHome": true และ "slug": "index")
- เขียนข้อความภาษาไทยทั้งหมดให้เป็นธรรมชาติ สมจริง น่าเชื่อถือ และตรงกับธุรกิจ
- เลือก "themeId" จาก: "modern-indigo" | "clean-emerald" | "warm-editorial" | "dark-tech"
- ตอบกลับเป็น JSON เพียงอย่างเดียวในรูปแบบด้านล่างนี้ (ห้ามมีคำอธิบายเพิ่มเติม):

\`\`\`json
{
  "name": "ชื่อแบรนด์/เว็บไซต์",
  "themeId": "modern-indigo",
  "primaryColor": "#4f46e5",
  "pages": [
    {
      "name": "หน้าแรก",
      "slug": "index",
      "description": "คำอธิบายหน้าสำหรับ SEO",
      "isHome": true,
      "sections": [
        {
          "type": "hero",
          "eyebrow": "ข้อความสั้นเหนือหัวข้อ",
          "heading": "พาดหัวหลักที่ดึงดูด",
          "subheading": "คำอธิบายสั้นกระชับ",
          "primaryCta": { "label": "ปุ่มหลัก", "linkToSlug": "pricing" },
          "secondaryCta": { "label": "ปุ่มรอง", "linkToSlug": "contact" }
        },
        {
          "type": "features",
          "heading": "หัวข้อจุดเด่น",
          "subheading": "คำอธิบายสั้น",
          "items": [
            { "icon": "✨", "title": "จุดเด่น 1", "description": "รายละเอียด" },
            { "icon": "⚡", "title": "จุดเด่น 2", "description": "รายละเอียด" },
            { "icon": "🎯", "title": "จุดเด่น 3", "description": "รายละเอียด" }
          ]
        },
        {
          "type": "cta",
          "heading": "หัวข้อชวนคลิก",
          "subheading": "คำอธิบาย",
          "cta": { "label": "ติดต่อเรา", "linkToSlug": "contact" }
        }
      ]
    }
  ]
}
\`\`\`

ประเภท section ที่รองรับ (เลือกใช้ให้เหมาะกับแต่ละหน้า):
- "hero": eyebrow, heading, subheading, primaryCta{label, linkToSlug}, secondaryCta?{label, linkToSlug}
- "features": heading, subheading, items[{icon, title, description}]
- "content": eyebrow, heading, body, cta?{label, linkToSlug}
- "pricing": heading, subheading, tiers[{name, price, period, description, features[], highlighted, cta{label, linkToSlug}}]
- "cta": heading, subheading, cta{label, linkToSlug}
- "form": heading, subheading, submitLabel, submitToSlug
*(ไม่ต้องใส่ navbar และ footer ระบบจะสร้างให้อัตโนมัติพร้อมลิงก์เชื่อมทุกหน้า!)*`;
}

interface AiLinkInput {
  label?: string;
  linkToSlug?: string;
}

interface AiSectionInput {
  type?: string;
  eyebrow?: string;
  heading?: string;
  subheading?: string;
  body?: string;
  primaryCta?: AiLinkInput;
  secondaryCta?: AiLinkInput;
  cta?: AiLinkInput;
  items?: Array<{ icon?: string; title?: string; description?: string }>;
  tiers?: Array<{
    name?: string;
    price?: string;
    period?: string;
    description?: string;
    features?: string[];
    highlighted?: boolean;
    cta?: AiLinkInput;
  }>;
  submitLabel?: string;
  submitToSlug?: string;
}

interface AiPageInput {
  name?: string;
  slug?: string;
  description?: string;
  isHome?: boolean;
  sections?: AiSectionInput[];
}

interface AiSiteResponse {
  name?: string;
  themeId?: string;
  primaryColor?: string;
  pages?: AiPageInput[];
}

function extractJsonObject(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : raw.trim();
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('ไม่พบข้อมูล JSON ในข้อความที่วาง กรุณาคัดลอกคำตอบจาก AI ให้ครบทั้งก้อน { ... }');
  }
  return candidate.slice(start, end + 1);
}

/** Parse raw AI output (even with markdown fences or extra chatter) into a valid FlowWeb ProjectSchema. */
export function parseAiSiteJson(raw: string): ProjectSchema {
  const jsonText = extractJsonObject(raw);
  let parsed: AiSiteResponse;
  try {
    parsed = JSON.parse(jsonText) as AiSiteResponse;
  } catch {
    throw new Error('รูปแบบ JSON ไม่สมบูรณ์ กรุณาคัดลอกคำตอบจาก AI ใหม่อีกครั้ง');
  }

  if (!parsed || !Array.isArray(parsed.pages) || parsed.pages.length === 0) {
    throw new Error('ไม่พบรายการหน้าเว็บ ("pages") ในข้อมูล JSON');
  }

  const preset =
    THEME_PRESETS.find((t) => t.id === parsed.themeId) ?? THEME_PRESETS[0];
  const theme = {
    ...preset.tokens,
    primary: parsed.primaryColor
      ? sanitizeCssColor(parsed.primaryColor, preset.tokens.primary)
      : preset.tokens.primary,
  };

  const siteName = typeof parsed.name === 'string' && parsed.name.trim()
    ? parsed.name.trim()
    : 'AI Website';

  // First pass: assign unique IDs and slugs so cross-page links can resolve cleanly
  const usedSlugs: string[] = [];
  const hasExplicitHome = parsed.pages.some((p) => Boolean(p.isHome));
  const pageEntries = parsed.pages.map((p, idx) => {
    const isHome = hasExplicitHome ? Boolean(p.isHome) : idx === 0;
    const rawSlug = isHome ? 'index' : p.slug || p.name || `page-${idx + 1}`;
    const slug = ensureUniqueSlug(rawSlug, usedSlugs, `page-${idx + 1}`);
    usedSlugs.push(slug);
    return {
      input: p,
      id: createId('page'),
      name: (p.name && p.name.trim()) || (isHome ? 'หน้าแรก' : `หน้า ${idx + 1}`),
      slug,
      isHome,
      description: typeof p.description === 'string' ? p.description : '',
    };
  });

  const slugToId = new Map<string, string>();
  for (const entry of pageEntries) {
    slugToId.set(entry.slug.toLowerCase(), entry.id);
    slugToId.set(entry.name.trim().toLowerCase(), entry.id);
    if (entry.input.slug) slugToId.set(entry.input.slug.trim().toLowerCase(), entry.id);
  }
  const resolveTarget = (slug?: string): string | undefined => {
    if (!slug) return undefined;
    return slugToId.get(slug.trim().toLowerCase());
  };

  const navSummary = pageEntries
    .filter((e) => !/thank|ขอบคุณ/.test(`${e.slug} ${e.name}`.toLowerCase()))
    .slice(0, 5);
  const contactFallback =
    pageEntries.find((e) => /contact|ติดต่อ/.test(`${e.slug} ${e.name}`.toLowerCase()))?.id ??
    pageEntries[Math.min(1, pageEntries.length - 1)]?.id;

  const cols = Math.max(2, Math.ceil(Math.sqrt(pageEntries.length)));
  const pages: PageData[] = pageEntries.map((entry, idx) => {
    const sections: Section[] = [];

    // Auto Navbar with synced links
    const nav = createSection('navbar');
    if (nav.type === 'navbar') {
      nav.brand = siteName;
      nav.links = navSummary.map((n) => ({
        id: createId('lnk'),
        label: n.name,
        targetPageId: n.id,
      }));
      nav.cta = {
        id: createId('lnk'),
        label: 'ติดต่อเรา',
        targetPageId: contactFallback,
      };
    }
    sections.push(nav);

    // Map AI sections
    const rawSections = Array.isArray(entry.input.sections) ? entry.input.sections : [];
    for (const s of rawSections) {
      switch (s.type) {
        case 'hero': {
          const sec = createSection('hero');
          if (sec.type === 'hero') {
            if (s.eyebrow !== undefined) sec.eyebrow = s.eyebrow;
            if (s.heading) sec.heading = s.heading;
            if (s.subheading) sec.subheading = s.subheading;
            if (s.primaryCta?.label) {
              sec.primaryCta = {
                id: createId('lnk'),
                label: s.primaryCta.label,
                targetPageId: resolveTarget(s.primaryCta.linkToSlug),
              };
            }
            if (s.secondaryCta?.label) {
              sec.secondaryCta = {
                id: createId('lnk'),
                label: s.secondaryCta.label,
                targetPageId: resolveTarget(s.secondaryCta.linkToSlug),
              };
            } else {
              sec.secondaryCta = undefined;
            }
          }
          sections.push(sec);
          break;
        }
        case 'features': {
          const sec = createSection('features');
          if (sec.type === 'features') {
            if (s.heading) sec.heading = s.heading;
            if (s.subheading) sec.subheading = s.subheading;
            if (Array.isArray(s.items) && s.items.length > 0) {
              sec.items = s.items.map((item) => ({
                id: createId('ft'),
                icon: item.icon || '✨',
                title: item.title || 'จุดเด่น',
                description: item.description || '',
              }));
              sec.columns = sec.items.length === 2 || sec.items.length === 4 ? 2 : 3;
            }
          }
          sections.push(sec);
          break;
        }
        case 'content': {
          const sec = createSection('content');
          if (sec.type === 'content') {
            if (s.eyebrow !== undefined) sec.eyebrow = s.eyebrow;
            if (s.heading) sec.heading = s.heading;
            if (s.body) sec.body = s.body;
            if (s.cta?.label) {
              sec.cta = {
                id: createId('lnk'),
                label: s.cta.label,
                targetPageId: resolveTarget(s.cta.linkToSlug),
              };
            } else {
              sec.cta = undefined;
            }
          }
          sections.push(sec);
          break;
        }
        case 'pricing': {
          const sec = createSection('pricing');
          if (sec.type === 'pricing') {
            if (s.heading) sec.heading = s.heading;
            if (s.subheading) sec.subheading = s.subheading;
            if (Array.isArray(s.tiers) && s.tiers.length > 0) {
              sec.tiers = s.tiers.map((t) => ({
                id: createId('tier'),
                name: t.name || 'Plan',
                price: t.price || '฿0',
                period: t.period || '/เดือน',
                description: t.description || '',
                features: Array.isArray(t.features) ? t.features.map(String) : [],
                highlighted: Boolean(t.highlighted),
                cta: {
                  id: createId('lnk'),
                  label: t.cta?.label || 'เลือกแพ็กเกจ',
                  targetPageId: resolveTarget(t.cta?.linkToSlug) ?? contactFallback,
                },
              }));
            }
          }
          sections.push(sec);
          break;
        }
        case 'cta': {
          const sec = createSection('cta');
          if (sec.type === 'cta') {
            if (s.heading) sec.heading = s.heading;
            if (s.subheading) sec.subheading = s.subheading;
            if (s.cta?.label) {
              sec.cta = {
                id: createId('lnk'),
                label: s.cta.label,
                targetPageId: resolveTarget(s.cta.linkToSlug),
              };
            }
          }
          sections.push(sec);
          break;
        }
        case 'form': {
          const sec = createSection('form');
          if (sec.type === 'form') {
            if (s.heading) sec.heading = s.heading;
            if (s.subheading) sec.subheading = s.subheading;
            if (s.submitLabel) sec.submitLabel = s.submitLabel;
            sec.submitTargetPageId = resolveTarget(s.submitToSlug);
          }
          sections.push(sec);
          break;
        }
        default:
          break;
      }
    }

    // Auto Footer
    const ft = createSection('footer');
    if (ft.type === 'footer') {
      ft.brand = siteName;
      ft.description = entry.description || `${siteName} — สร้างด้วย FlowWeb`;
      ft.copyright = `© 2026 ${siteName}. สงวนลิขสิทธิ์`;
      ft.links = navSummary.map((n) => ({
        id: createId('lnk'),
        label: n.name,
        targetPageId: n.id,
      }));
    }
    sections.push(ft);

    return {
      id: entry.id,
      name: entry.name,
      slug: entry.slug,
      description: entry.description,
      isHome: entry.isHome,
      position: {
        x: 60 + (idx % cols) * 440,
        y: 60 + Math.floor(idx / cols) * 560,
      },
      sections,
    };
  });

  return {
    version: 1,
    name: siteName,
    theme,
    pages,
    updatedAt: new Date().toISOString(),
  };
}
