import { describe, expect, it } from 'vitest';
import {
  ensureUniqueSlug,
  escapeHtml,
  getPageFilename,
  sanitizeCssColor,
  sanitizeUrl,
  toSlug,
} from '../lib/slug';

describe('slug & sanitization helpers', () => {
  it('converts English and Thai page names into safe slugs', () => {
    expect(toSlug('Contact Us!')).toBe('contact-us');
    expect(toSlug('  Pricing   2026  ')).toBe('pricing-2026');
    expect(toSlug('ติดต่อเรา')).toBe('ติดต่อเรา');
    expect(toSlug('!!!')).toBe('page');
  });

  it('deduplicates conflicting slugs', () => {
    expect(ensureUniqueSlug('pricing', ['index', 'pricing', 'contact'])).toBe('pricing-2');
    expect(ensureUniqueSlug('pricing', ['pricing', 'pricing-2'])).toBe('pricing-3');
    expect(ensureUniqueSlug('about', ['index', 'pricing'])).toBe('about');
  });

  it('resolves filenames with home page mapped to index.html', () => {
    expect(getPageFilename({ isHome: true, slug: 'home' })).toBe('index.html');
    expect(getPageFilename({ isHome: false, slug: 'thank-you' })).toBe('thank-you.html');
  });

  it('escapes HTML special characters to prevent markup breakage', () => {
    expect(escapeHtml(`<script>alert("x'&")</script>`)).toBe(
      '&lt;script&gt;alert(&quot;x&#39;&amp;&quot;)&lt;/script&gt;',
    );
  });

  it('sanitizes unsafe URLs and CSS colors', () => {
    expect(sanitizeUrl('javascript:alert(1)')).toBe('#');
    expect(sanitizeUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe('#');
    expect(sanitizeUrl('data:image/png;base64,iVBORw0KGgo=')).toBe('data:image/png;base64,iVBORw0KGgo=');
    expect(sanitizeUrl('data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7')).toBe(
      'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    );
    expect(sanitizeUrl('data:video/mp4;base64,AAAA')).toBe('data:video/mp4;base64,AAAA');
    expect(sanitizeUrl('https://example.com')).toBe('https://example.com');
    expect(sanitizeCssColor('#4f46e5', '#000000')).toBe('#4f46e5');
    expect(sanitizeCssColor('transparent', '#000000')).toBe('transparent');
    expect(sanitizeCssColor('red; background:url(x)', '#000000')).toBe('#000000');
  });
});
