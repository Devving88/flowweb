import { createId } from '../lib/slug';
import type { PageData, Section, SectionType } from '../types/schema';

export interface BlockMeta {
  type: SectionType;
  label: string;
  description: string;
}

export const BLOCK_CATALOG: BlockMeta[] = [
  { type: 'navbar', label: 'Navbar', description: 'แถบนำทางด้านบนพร้อมโลโก้และปุ่ม' },
  { type: 'hero', label: 'Hero', description: 'ส่วนเปิดหน้าเว็บขนาดใหญ่พร้อมหัวข้อและ CTA' },
  { type: 'features', label: 'Features', description: 'กริดจุดเด่น 2–3 คอลัมน์' },
  { type: 'content', label: 'Split Content', description: 'ข้อความคู่ภาพประกอบ สลับซ้าย-ขวาได้' },
  { type: 'pricing', label: 'Pricing', description: 'ตารางแพ็กเกจราคา 3 ระดับ' },
  { type: 'cta', label: 'CTA Banner', description: 'แบนเนอร์กระตุ้นให้คลิกปุ่ม' },
  { type: 'form', label: 'Form', description: 'ฟอร์มติดต่อหรือสมัครสมาชิก (เชื่อมหน้าได้)' },
  { type: 'footer', label: 'Footer', description: 'ส่วนท้ายเว็บพร้อมลิงก์และลิขสิทธิ์' },
];

export function createSection(type: SectionType): Section {
  switch (type) {
    case 'navbar':
      return {
        id: createId('sec'),
        type: 'navbar',
        brand: 'MyBrand',
        sticky: true,
        links: [
          { id: createId('lnk'), label: 'หน้าแรก' },
          { id: createId('lnk'), label: 'ราคา' },
          { id: createId('lnk'), label: 'ติดต่อ' },
        ],
        cta: { id: createId('lnk'), label: 'เริ่มต้นใช้งาน' },
      };
    case 'hero':
      return {
        id: createId('sec'),
        type: 'hero',
        eyebrow: 'เปิดตัวอย่างเป็นทางการ',
        heading: 'สร้างเว็บไซต์ให้เร็วขึ้นด้วยโครงสร้างที่ชัดเจน',
        subheading: 'ออกแบบผังหน้าเว็บแบบ Flowchart ปรับแต่งแต่ละ Section แล้ว Export เป็นโค้ด HTML/CSS ที่สะอาดและ Responsive ได้ทันที',
        align: 'center',
        backgroundStyle: 'gradient',
        primaryCta: { id: createId('lnk'), label: 'ดูแพ็กเกจราคา' },
        secondaryCta: { id: createId('lnk'), label: 'ติดต่อสอบถาม' },
      };
    case 'features':
      return {
        id: createId('sec'),
        type: 'features',
        heading: 'จุดเด่นที่ช่วยให้ทำงานง่ายขึ้น',
        subheading: 'ครบทุกองค์ประกอบสำคัญสำหรับเว็บไซต์ยุคใหม่',
        columns: 3,
        items: [
          {
            id: createId('ft'),
            icon: '⚡',
            title: 'รวดเร็วและน้ำหนักเบา',
            description: 'สร้างด้วย HTML5 และ CSS3 มาตรฐาน โหลดไวโดยไม่ต้องพึ่งไลบรารีหนัก ๆ',
          },
          {
            id: createId('ft'),
            icon: '📱',
            title: 'รองรับทุกหน้าจอ',
            description: 'ใช้ Flexbox และ CSS Grid ปรับการแสดงผลอัตโนมัติทั้งมือถือ แท็บเล็ต และคอมพิวเตอร์',
          },
          {
            id: createId('ft'),
            icon: '🎨',
            title: 'ปรับแต่งง่ายด้วย Variables',
            description: 'เปลี่ยนสีและฟอนต์ทั้งเว็บไซต์ได้จาก :root ที่เดียวในไฟล์ styles.css',
          },
        ],
      };
    case 'content':
      return {
        id: createId('sec'),
        type: 'content',
        eyebrow: 'เกี่ยวกับเรา',
        heading: 'เชื่อมต่อทุกหน้าเว็บให้เป็นเรื่องเดียวกัน',
        body: 'เมื่อคุณวางโครงสร้างแต่ละหน้าในมุมมอง Flowchart และลากเส้นเชื่อมปุ่มต่าง ๆ ระบบจะสร้างลิงก์ข้ามหน้าและโครงสร้าง HTML ที่พร้อมใช้งานต่อทันที',
        imageUrl: '',
        imageAlt: 'ภาพประกอบส่วนเนื้อหา',
        imageSide: 'right',
        cta: { id: createId('lnk'), label: 'เรียนรู้เพิ่มเติม' },
      };
    case 'pricing':
      return {
        id: createId('sec'),
        type: 'pricing',
        heading: 'เลือกแพ็กเกจที่เหมาะกับคุณ',
        subheading: 'เริ่มต้นฟรี และอัปเกรดได้ทุกเมื่อเมื่อธุรกิจเติบโต',
        tiers: [
          {
            id: createId('tier'),
            name: 'Starter',
            price: '฿0',
            period: '/เดือน',
            description: 'เหมาะสำหรับโปรเจกต์เริ่มต้นและทดลองไอเดีย',
            features: ['สร้างได้สูงสุด 3 หน้า', 'Export HTML/CSS', 'Theme พื้นฐาน'],
            highlighted: false,
            cta: { id: createId('lnk'), label: 'เริ่มต้นฟรี' },
          },
          {
            id: createId('tier'),
            name: 'Pro',
            price: '฿490',
            period: '/เดือน',
            description: 'สำหรับฟรีแลนซ์และทีมที่ต้องการส่งงานเร็ว',
            features: ['หน้าเว็บไม่จำกัด', 'Export ZIP ครบทุกหน้า', 'ปรับแต่ง Theme เต็มรูปแบบ'],
            highlighted: true,
            cta: { id: createId('lnk'), label: 'เลือกแพ็กเกจ Pro' },
          },
          {
            id: createId('tier'),
            name: 'Team',
            price: '฿1,290',
            period: '/เดือน',
            description: 'เหมาะกับองค์กรที่ทำงานร่วมกันหลายทีม',
            features: ['พื้นที่ทำงานร่วมกัน', 'ระบบ Template ของทีม', 'ซัพพอร์ตพิเศษ'],
            highlighted: false,
            cta: { id: createId('lnk'), label: 'ติดต่อฝ่ายขาย' },
          },
        ],
      };
    case 'cta':
      return {
        id: createId('sec'),
        type: 'cta',
        heading: 'พร้อมเริ่มสร้างเว็บไซต์ของคุณแล้วหรือยัง?',
        subheading: 'ใช้เวลาเพียงไม่กี่นาทีในการวางโครงสร้างและ Export โค้ดพร้อมใช้งาน',
        style: 'primary',
        cta: { id: createId('lnk'), label: 'ติดต่อทีมงาน' },
      };
    case 'form':
      return {
        id: createId('sec'),
        type: 'form',
        heading: 'ติดต่อเรา',
        subheading: 'กรอกข้อมูลด้านล่าง แล้วทีมงานจะติดต่อกลับภายใน 24 ชั่วโมง',
        fields: [
          {
            id: createId('fld'),
            label: 'ชื่อ-นามสกุล',
            name: 'fullName',
            type: 'text',
            placeholder: 'เช่น สมชาย ใจดี',
            required: true,
          },
          {
            id: createId('fld'),
            label: 'อีเมล',
            name: 'email',
            type: 'email',
            placeholder: 'you@example.com',
            required: true,
          },
          {
            id: createId('fld'),
            label: 'ข้อความ',
            name: 'message',
            type: 'textarea',
            placeholder: 'บอกเราเกี่ยวกับโปรเจกต์ของคุณ...',
            required: true,
          },
        ],
        submitLabel: 'ส่งข้อความ',
      };
    case 'footer':
      return {
        id: createId('sec'),
        type: 'footer',
        brand: 'MyBrand',
        description: 'สร้างเว็บไซต์ที่สวยงามและโค้ดสะอาดได้ง่ายขึ้นด้วย FlowWeb',
        links: [
          { id: createId('lnk'), label: 'หน้าแรก' },
          { id: createId('lnk'), label: 'ราคา' },
          { id: createId('lnk'), label: 'ติดต่อ' },
        ],
        copyright: '© 2026 MyBrand. สงวนลิขสิทธิ์',
      };
  }
}

export type PageTemplateKey = 'blank' | 'landing' | 'pricing' | 'contact' | 'thankyou';

export interface PageTemplateOption {
  key: PageTemplateKey;
  label: string;
  description: string;
  defaultName: string;
  defaultSlug: string;
}

export const PAGE_TEMPLATES: PageTemplateOption[] = [
  { key: 'blank', label: 'หน้าว่าง', description: 'เริ่มด้วย Navbar และ Footer', defaultName: 'หน้าใหม่', defaultSlug: 'new-page' },
  { key: 'landing', label: 'Landing Page', description: 'Hero + Features + CTA', defaultName: 'หน้าหลัก', defaultSlug: 'landing' },
  { key: 'pricing', label: 'หน้าแพ็กเกจราคา', description: 'Pricing Table + CTA', defaultName: 'ราคา', defaultSlug: 'pricing' },
  { key: 'contact', label: 'หน้าติดต่อเรา', description: 'Form ติดต่อ + CTA', defaultName: 'ติดต่อเรา', defaultSlug: 'contact' },
  { key: 'thankyou', label: 'หน้าขอบคุณ', description: 'ข้อความยืนยันหลังส่งฟอร์ม', defaultName: 'ขอบคุณ', defaultSlug: 'thank-you' },
];

export function createPageFromTemplate(
  template: PageTemplateKey,
  name: string,
  slug: string,
  position: { x: number; y: number },
): PageData {
  let sections: Section[] = [];

  switch (template) {
    case 'blank':
      sections = [createSection('navbar'), createSection('footer')];
      break;
    case 'landing':
      sections = [
        createSection('navbar'),
        createSection('hero'),
        createSection('features'),
        createSection('cta'),
        createSection('footer'),
      ];
      break;
    case 'pricing':
      sections = [
        createSection('navbar'),
        createSection('pricing'),
        createSection('cta'),
        createSection('footer'),
      ];
      break;
    case 'contact':
      sections = [createSection('navbar'), createSection('form'), createSection('footer')];
      break;
    case 'thankyou': {
      const hero = createSection('hero');
      if (hero.type === 'hero') {
        hero.eyebrow = 'สำเร็จเรียบร้อย';
        hero.heading = 'ขอบคุณที่ติดต่อเรา!';
        hero.subheading = 'เราได้รับข้อมูลของคุณเรียบร้อยแล้ว และจะติดต่อกลับโดยเร็วที่สุด';
        hero.primaryCta = { ...hero.primaryCta, label: 'กลับหน้าแรก' };
        hero.secondaryCta = undefined;
      }
      sections = [createSection('navbar'), hero, createSection('footer')];
      break;
    }
  }

  return {
    id: createId('page'),
    name,
    slug,
    description: '',
    isHome: false,
    position,
    sections,
  };
}
