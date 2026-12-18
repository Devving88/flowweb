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
    // Normal layout blocks remain Flexbox/Grid; only explicit .fw-layer inside .fw-artboard uses absolute
    const absoluteMatches = css.match(/position:\s*absolute/g) ?? [];
    expect(absoluteMatches.length).toBe(1);
    expect(css).toMatch(/\.fw-layer\s*\{[^}]*position:\s*absolute/);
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
});
