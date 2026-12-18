import { describe, expect, it } from 'vitest';
import { createStarterProject } from '../data/starterProject';
import { generatePageHtml, generateProjectFiles, generateStylesCss } from '../lib/generator';
import { extractPageLinkAnchors } from '../types/schema';

describe('HTML5 + CSS3 generator', () => {
  it('generates styles.css and one HTML file per page with home as index.html', () => {
    const project = createStarterProject();
    const files = generateProjectFiles(project);
    const names = files.map((f) => f.filename);

    expect(names).toContain('index.html');
    expect(names).toContain('pricing.html');
    expect(names).toContain('contact.html');
    expect(names).toContain('thank-you.html');
    expect(names).toContain('styles.css');
  });

  it('emits semantic HTML5 landmarks and links matching flowchart edges', () => {
    const project = createStarterProject();
    const home = project.pages.find((p) => p.isHome)!;
    const html = generatePageHtml(home, project, { mode: 'export' });

    expect(html).toContain('<!doctype html>');
    expect(html).toContain('<header class="fw-navbar');
    expect(html).toContain('<nav class="fw-nav-links"');
    expect(html).toContain('<main>');
    expect(html).toContain('<footer class="fw-footer">');
    expect(html).toContain('href="pricing.html"');
    expect(html).toContain('href="contact.html"');
  });

  it('wires form action attribute to the linked target page', () => {
    const project = createStarterProject();
    const contact = project.pages.find((p) => p.id === 'page-contact')!;
    const html = generatePageHtml(contact, project, { mode: 'export' });

    expect(html).toContain('action="thank-you.html"');
  });

  it('escapes untrusted text content in headings and labels', () => {
    const project = createStarterProject();
    const home = project.pages[0];
    const hero = home.sections.find((s) => s.type === 'hero');
    if (hero && hero.type === 'hero') {
      hero.heading = `<img src=x onerror="alert('xss')" />`;
    }
    const html = generatePageHtml(home, project, { mode: 'export' });

    expect(html).not.toContain('<img src=x onerror=');
    expect(html).toContain('&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot; /&gt;');
  });

  it('generates responsive CSS with variables and scopes absolute positioning to artboard layers only', () => {
    const project = createStarterProject();
    const css = generateStylesCss(project.theme);

    expect(css).toContain(':root');
    expect(css).toContain('--color-primary: #4f46e5');
    expect(css).toContain('@media (max-width: 720px)');
    // Normal layout blocks remain Flexbox/Grid; only .fw-layer and active-nav underline use absolute
    const absoluteMatches = css.match(/position:\s*absolute/g) ?? [];
    expect(absoluteMatches.length).toBe(2);
    expect(css).toMatch(/\.fw-layer\s*\{[^}]*position:\s*absolute/);
    expect(css).toMatch(/\.fw-nav-link\.is-active::after\s*\{[^}]*position:\s*absolute/);
  });

  it('exports Design Studio layers with blend modes, Photoshop filters, SVG paths, and page links', async () => {
    const { createStarterArtboard, createCanvasLayer } = await import('../data/canvasCatalog');
    const project = createStarterProject();
    const home = project.pages[0];
    const artboard = createStarterArtboard('poster', 'page-pricing');
    artboard.layers.push(
      createCanvasLayer('path', {
        name: 'เส้นวาดทดสอบ',
        x: 10,
        y: 10,
        width: 100,
        height: 40,
        strokeColor: '#e11d48',
        strokeWidth: 3,
        pathPoints: [
          { x: 0, y: 0 },
          { x: 50, y: 30 },
          { x: 100, y: 10 },
        ],
      }),
      createCanvasLayer('image', {
        name: 'รูปฟิลเตอร์',
        imageSrc: 'data:image/png;base64,iVBORw0KGgo=',
        filters: {
          blur: 2,
          brightness: 110,
          contrast: 120,
          saturate: 130,
          hueRotate: 45,
          grayscale: 20,
          sepia: 10,
        },
      }),
    );
    home.canvas = artboard;

    const html = generatePageHtml(home, project, { mode: 'export' });
    expect(html).toContain('class="fw-artboard"');
    expect(html).toContain('mix-blend-mode:multiply');
    expect(html).toContain('href="pricing.html"');
    expect(html).toContain('<svg');
    expect(html).toContain('blur(2px) brightness(110%) contrast(120%) saturate(130%) hue-rotate(45deg) grayscale(20%) sepia(10%)');
    expect(html).toContain('data:image/png;base64,iVBORw0KGgo=');

    const anchors = extractPageLinkAnchors(home);
    expect(anchors.some((a) => a.handleId.startsWith('canvas:') && a.targetPageId === 'page-pricing')).toBe(true);
  });

  it('extracts interactive handles for flowchart edges accurately', () => {
    const project = createStarterProject();
    const contact = project.pages.find((p) => p.id === 'page-contact')!;
    const anchors = extractPageLinkAnchors(contact);
    const formAnchor = anchors.find((a) => a.kind === 'form');

    expect(formAnchor).toBeDefined();
    expect(formAnchor?.targetPageId).toBe('page-thankyou');
  });

  it('exports GIF, looping video, stickers, clip-path masks, and CSS keyframe animations', async () => {
    const { createEmptyArtboard, createCanvasLayer } = await import('../data/canvasCatalog');
    const project = createStarterProject();
    const home = project.pages[0];
    const artboard = createEmptyArtboard();
    artboard.layers.push(
      createCanvasLayer('image', {
        name: 'GIF ทดสอบ',
        imageSrc: 'https://media.giphy.com/media/abc/giphy.gif',
        mask: 'star',
        animation: 'bounce',
      }),
      createCanvasLayer('video', {
        name: 'วิดีโอลูป',
        imageSrc: 'data:video/mp4;base64,AAAA',
        mask: 'heart',
        animation: 'pulse',
      }),
      createCanvasLayer('sticker', {
        name: 'ประกายดาว',
        text: '✨',
        animation: 'float',
      }),
    );
    home.canvas = artboard;

    const html = generatePageHtml(home, project, { mode: 'export' });
    const css = generateStylesCss(project.theme);

    expect(html).toContain('giphy.gif');
    expect(html).toContain('<video src="data:video/mp4;base64,AAAA" autoplay loop muted playsinline');
    expect(html).toContain('fw-layer-sticker');
    expect(html).toContain('clip-path:polygon(');
    expect(html).toContain('fw-anim-bounce');
    expect(html).toContain('fw-anim-pulse');
    expect(html).toContain('fw-anim-float');
    expect(css).toContain('@keyframes fw-float');
    expect(css).toContain('@keyframes fw-bounce');
  });

  it('sanitizes malicious CSS colors in artboard layers and validates imported JSON', async () => {
    const { createEmptyArtboard, createCanvasLayer } = await import('../data/canvasCatalog');
    const { parseProjectJson } = await import('../lib/exportZip');
    const project = createStarterProject();
    const home = project.pages[0];
    const artboard = createEmptyArtboard();
    artboard.layers.push(
      createCanvasLayer('rect', {
        fill: '#fff;background-image:url(javascript:alert(1))',
        strokeWidth: 2,
        strokeColor: 'red;position:fixed',
        shadow: {
          enabled: true,
          x: 0,
          y: 4,
          blur: 10,
          spread: 0,
          color: 'black;content:x',
        },
      }),
    );
    home.canvas = artboard;
    const html = generatePageHtml(home, project, { mode: 'export' });
    expect(html).not.toContain('background-image:url');
    expect(html).not.toContain('position:fixed');
    expect(html).not.toContain('content:x');

    expect(() =>
      parseProjectJson(JSON.stringify({ name: 'bad', theme: project.theme, pages: [{ id: 'x' }] })),
    ).toThrow();
  });

  it('always assigns a unique layer ID and normalizes missing fields on JSON import', async () => {
    const { createCanvasLayer } = await import('../data/canvasCatalog');
    const { buildFilterCss, buildShadowCss } = await import('../lib/canvasCss');
    const { parseProjectJson } = await import('../lib/exportZip');

    const layer = createCanvasLayer('rect', { id: undefined });
    expect(typeof layer.id).toBe('string');
    expect(layer.id.length).toBeGreaterThan(3);

    expect(buildFilterCss(undefined)).toBe('none');
    expect(buildShadowCss(undefined)).toBe('none');

    const project = createStarterProject();
    const imported = parseProjectJson(
      JSON.stringify({
        name: 'Dup Slugs',
        theme: project.theme,
        pages: [
          {
            id: 'p1',
            name: 'Home',
            slug: 'index',
            description: '',
            isHome: true,
            position: { x: 0, y: 0 },
            sections: [],
            canvas: {
              enabled: true,
              width: 800,
              height: 500,
              background: '#fff',
              useGradient: false,
              gradientEnd: '#000',
              gradientAngle: 0,
              gridSize: 20,
              showGrid: false,
              snapToGrid: false,
              layers: [{ id: 'l1', name: 'Box', type: 'rect', visible: true, locked: false, x: 0, y: 0, width: 100, height: 100, rotation: 0, opacity: 1, blendMode: 'normal', fill: '#000', useGradient: false, gradientEnd: '#fff', gradientAngle: 0, strokeColor: '#000', strokeWidth: 0, strokeStyle: 'solid', borderRadius: 0, text: '', color: '#000', fontFamily: 'sans-serif', fontSize: 16, fontWeight: 400, lineHeight: 1.2, letterSpacing: 0, textAlign: 'left', imageSrc: '', imageFit: 'cover' }],
            },
          },
          {
            id: 'p2',
            name: 'About 1',
            slug: 'about',
            description: '',
            isHome: false,
            position: { x: 300, y: 0 },
            sections: [],
          },
          {
            id: 'p3',
            name: 'About 2',
            slug: 'about',
            description: '',
            isHome: false,
            position: { x: 600, y: 0 },
            sections: [],
          },
        ],
      }),
    );

    expect(imported.pages[1].slug).toBe('about');
    expect(imported.pages[2].slug).toBe('about-2');
    expect(imported.pages[0].canvas?.layers[0].filters.brightness).toBe(100);
    expect(imported.pages[0].canvas?.layers[0].shadow.enabled).toBe(false);
    expect(imported.pages[0].canvas?.layers[0].pathPoints).toEqual([]);
  });

  it('exports standalone HTML pages with Tailwind CDN and custom theme config when format=tailwind', () => {
    const project = createStarterProject();
    const files = generateProjectFiles(project, 'tailwind');

    expect(files.some((f) => f.filename === 'styles.css')).toBe(false);
    const home = files.find((f) => f.filename === 'index.html');
    expect(home?.content).toContain('cdn.tailwindcss.com');
    expect(home?.content).toContain('tailwind.config');
    expect(home?.content).toContain("primary: '#4f46e5'");
    expect(files.some((f) => f.filename === 'sitemap.mmd')).toBe(true);
  });

  it('generates valid Mermaid sitemap, flipX/flipY transforms, and bio/product templates', async () => {
    const { createStarterArtboard, createCanvasLayer } = await import('../data/canvasCatalog');
    const { generateMermaidSitemap } = await import('../lib/generator');
    const project = createStarterProject();
    project.pages[0].name = 'หน้า|แรก\n"หลัก"';
    const mmd = generateMermaidSitemap(project);

    expect(mmd).toContain('flowchart LR');
    expect(mmd).not.toContain('"หน้า|แรก');
    expect(mmd).toContain('-.->|"ส่งฟอร์ม"|');

    const bio = createStarterArtboard('bio', 'page-pricing');
    const product = createStarterArtboard('product', 'page-contact');
    expect(bio.layers.length).toBeGreaterThan(4);
    expect(product.layers.length).toBeGreaterThan(4);

    product.layers.push(
      createCanvasLayer('image', {
        name: 'Flipped',
        rotation: 15,
        flipX: true,
        flipY: true,
      }),
    );
    project.pages[0].canvas = product;
    const html = generatePageHtml(project.pages[0], project, { mode: 'export' });
    expect(html).toContain('transform:rotate(15deg) scaleX(-1) scaleY(-1)');
  });

  it('exports 3D transforms, glassmorphism, text-shadow, entrance timing, and hover effects', async () => {
    const { createEmptyArtboard, createCanvasLayer } = await import('../data/canvasCatalog');
    const project = createStarterProject();
    const home = project.pages[0];
    const artboard = createEmptyArtboard();
    artboard.layers.push(
      createCanvasLayer('text', {
        name: '3D Neon Title',
        text: 'Hello 3D',
        perspective: 900,
        rotateX: 12,
        rotateY: -18,
        skewX: 4,
        backdropBlur: 12,
        textShadow: 'neon',
        entrance: 'flip-in-y',
        animDuration: 0.9,
        animDelay: 200,
        hoverEffect: 'tilt',
      }),
    );
    home.canvas = artboard;

    const html = generatePageHtml(home, project, { mode: 'export' });
    const css = generateStylesCss(project.theme);

    expect(html).toContain('perspective(900px) rotateX(12deg) rotateY(-18deg) skewX(4deg)');
    expect(html).toContain('backdrop-filter:blur(12px)');
    expect(html).toContain('text-shadow:');
    expect(html).toContain('fw-enter-flip-in-y');
    expect(html).toContain('fw-hover-tilt');
    expect(html).toContain('animation-duration:0.9s');
    expect(html).toContain('animation-delay:200ms');
    expect(css).toContain('@keyframes fw-flip3d');
    expect(css).toContain('@keyframes fw-enter-flip-in-y');
    expect(css).toContain('prefers-reduced-motion');
  });

  it('adds active nav highlight, Thai fonts, custom CSS/JS, mobile-tall class, and prompt-to-site generator', async () => {
    const { generateProjectFromPrompt } = await import('../lib/siteGenerator');
    const generated = generateProjectFromPrompt('เว็บคลินิกทำฟัน 4 หน้า โทนเขียวสะอาด');

    expect(generated.pages.length).toBe(4);
    expect(generated.theme.presetId).toBe('clean-emerald');
    expect(generated.notes?.length).toBeGreaterThan(0);

    generated.customCss = '.custom-demo { color: hotpink; }';
    generated.customJs = 'console.log("ok");';
    if (generated.pages[0].canvas) {
      generated.pages[0].canvas.mobileScale = 'tall';
    }

    const html = generatePageHtml(generated.pages[0], generated, { mode: 'export' });
    const files = generateProjectFiles(generated, 'css');
    const css = files.find((f) => f.filename === 'styles.css')!.content;

    expect(html).toContain('is-active');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('Prompt:wght@');
    expect(html).toContain('Kanit:wght@');
    expect(html).toContain('mobile-tall');
    expect(html).toContain('console.log("ok");');
    expect(css).toContain('.custom-demo { color: hotpink; }');
    expect(css).toContain('@keyframes fw-page-fade');
  });

  it('guards inline style/script breakout and includes Thai fonts & active nav in Tailwind mode', () => {
    const project = createStarterProject();
    project.customCss = '.a{color:red}</style><script>alert(1)</script>';
    project.customJs = 'console.log("</script>")';

    const previewHtml = generatePageHtml(project.pages[0], project, {
      mode: 'preview',
      inlineStyles: true,
    });
    expect(previewHtml).not.toContain('</style><script>alert(1)');
    expect(previewHtml).toContain('<\\/style');

    const twFiles = generateProjectFiles(project, 'tailwind');
    const twHome = twFiles.find((f) => f.filename === 'index.html')!.content;
    expect(twHome).toContain('Prompt:wght@');
    expect(twHome).toContain('is-active');
    expect(twHome).toContain('<\\/script');
  });

  it('builds AI prompt and parses fenced AI JSON with cross-page links into a valid project', async () => {
    const { buildAiSitePrompt, parseAiSiteJson } = await import('../lib/siteGenerator');
    const prompt = buildAiSitePrompt('เว็บขายรองเท้าผ้าใบมือสอง', 3);
    expect(prompt).toContain('เว็บขายรองเท้าผ้าใบมือสอง');
    expect(prompt).toContain('3 หน้า');

    const aiReply = `นี่คือโครงสร้างเว็บไซต์ของคุณครับ!

\`\`\`json
{
  "name": "SneakerHub",
  "themeId": "dark-tech",
  "primaryColor": "#06b6d4",
  "pages": [
    {
      "name": "หน้าแรก",
      "slug": "index",
      "isHome": true,
      "sections": [
        {
          "type": "hero",
          "heading": "รองเท้าผ้าใบคัดเกรด",
          "subheading": "ของแท้ทุกคู่",
          "primaryCta": { "label": "ดูสินค้า", "linkToSlug": "shop" }
        }
      ]
    },
    {
      "name": "สินค้า",
      "slug": "shop",
      "sections": [
        {
          "type": "pricing",
          "heading": "ราคาแนะนำ",
          "tiers": [
            { "name": "Grade A", "price": "฿1,500", "features": ["ของแท้"], "cta": { "label": "สั่งซื้อ", "linkToSlug": "order" } }
          ]
        }
      ]
    },
    {
      "name": "สั่งซื้อ",
      "slug": "order",
      "sections": [
        { "type": "form", "heading": "ฟอร์มสั่งซื้อ", "submitLabel": "ยืนยัน", "submitToSlug": "index" }
      ]
    }
  ]
}
\`\`\`

หวังว่าจะชอบนะครับ!`;

    const parsed = parseAiSiteJson(aiReply);
    expect(parsed.name).toBe('SneakerHub');
    expect(parsed.theme.presetId).toBe('dark-tech');
    expect(parsed.theme.primary).toBe('#06b6d4');
    expect(parsed.pages.length).toBe(3);

    const shopId = parsed.pages.find((p) => p.slug === 'shop')!.id;
    const homeHero = parsed.pages[0].sections.find((s) => s.type === 'hero')!;
    if (homeHero.type === 'hero') {
      expect(homeHero.primaryCta.targetPageId).toBe(shopId);
    }

    const orderForm = parsed.pages[2].sections.find((s) => s.type === 'form')!;
    if (orderForm.type === 'form') {
      expect(orderForm.submitTargetPageId).toBe(parsed.pages[0].id);
    }

    expect(() => parseAiSiteJson('ไม่มี json เลย')).toThrow();
  });
});
