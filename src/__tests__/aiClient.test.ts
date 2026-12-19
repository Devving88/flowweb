import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateProjectWithDirectAi } from '../lib/aiClient';

const SAMPLE_AI_JSON = JSON.stringify({
  name: 'SmileCare Dental',
  themeId: 'clean-emerald',
  pages: [
    {
      name: 'หน้าแรก',
      slug: 'index',
      isHome: true,
      sections: [
        {
          type: 'hero',
          heading: 'คลินิกทำฟันครบวงจร',
          subheading: 'ดูแลโดยทันตแพทย์เฉพาะทาง',
          primaryCta: { label: 'นัดหมาย', linkToSlug: 'contact' },
        },
      ],
    },
    {
      name: 'ติดต่อเรา',
      slug: 'contact',
      sections: [
        {
          type: 'form',
          heading: 'จองคิวออนไลน์',
          submitLabel: 'ส่งคำขอ',
        },
      ],
    },
  ],
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('generateProjectWithDirectAi', () => {
  it('calls Pollinations endpoint with jsonMode and parses response', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(SAMPLE_AI_JSON, { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const project = await generateProjectWithDirectAi({
      provider: 'pollinations',
      prompt: 'เว็บคลินิกทำฟัน 2 หน้า',
      pageCount: 2,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://text.pollinations.ai/');
    expect(init.method).toBe('POST');
    const body = JSON.parse(String(init.body)) as { jsonMode?: boolean; model?: string };
    expect(body.jsonMode).toBe(true);
    expect(body.model).toBe('openai');

    expect(project.name).toBe('SmileCare Dental');
    expect(project.pages).toHaveLength(2);
    expect(project.pages[0].isHome).toBe(true);
  });

  it('calls Gemini endpoint with x-goog-api-key header and JSON mime type', async () => {
    const geminiPayload = {
      candidates: [{ content: { parts: [{ text: SAMPLE_AI_JSON }] } }],
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(geminiPayload), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const project = await generateProjectWithDirectAi({
      provider: 'gemini',
      prompt: 'เว็บคลินิกทำฟัน 2 หน้า',
      pageCount: 2,
      geminiApiKey: 'AIza-test-key',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('generativelanguage.googleapis.com');
    expect(url).not.toContain('AIza-test-key');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('AIza-test-key');
    const body = JSON.parse(String(init.body)) as {
      generationConfig?: { responseMimeType?: string };
    };
    expect(body.generationConfig?.responseMimeType).toBe('application/json');
    expect(project.name).toBe('SmileCare Dental');
  });

  it('throws clear Thai errors for empty prompt, missing Gemini key, and HTTP 429', async () => {
    await expect(
      generateProjectWithDirectAi({
        provider: 'pollinations',
        prompt: '   ',
        pageCount: 3,
      }),
    ).rejects.toThrow('กรุณาพิมพ์รายละเอียดเว็บไซต์');

    await expect(
      generateProjectWithDirectAi({
        provider: 'gemini',
        prompt: 'เว็บคาเฟ่',
        pageCount: 3,
        geminiApiKey: '',
      }),
    ).rejects.toThrow('Gemini API Key');

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('busy', { status: 429 })));
    await expect(
      generateProjectWithDirectAi({
        provider: 'pollinations',
        prompt: 'เว็บคาเฟ่',
        pageCount: 3,
      }),
    ).rejects.toThrow('หนาแน่นชั่วคราว');

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('forbidden', { status: 403 })));
    await expect(
      generateProjectWithDirectAi({
        provider: 'pollinations',
        prompt: 'เว็บคาเฟ่',
        pageCount: 3,
      }),
    ).rejects.toThrow('HTTP 403');
  });
});
