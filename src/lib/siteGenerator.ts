import { createSection } from '../data/blockCatalog';
import { createStarterArtboard } from '../data/canvasCatalog';
import { THEME_PRESETS } from '../data/themePresets';
import { ensureUniqueSlug } from './slug';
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
    return {
      id: d.id,
      name: d.name,
      slug,
      description: bp.subheadline,
      isHome: d.isHome,
      position: {
        x: 60 + (idx % cols) * 440,
        y: 60 + Math.floor(idx / cols) * 420,
      },
      sections,
      canvas: d.isHome ? createStarterArtboard(bp.artboardTemplate, servicesId) : undefined,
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
