import { buildAiSitePrompt, parseAiSiteJson } from './siteGenerator';
import type { ProjectSchema } from '../types/schema';

export type DirectAiProvider = 'pollinations' | 'gemini';

export interface GenerateSiteOptions {
  provider: DirectAiProvider;
  prompt: string;
  pageCount: number;
  geminiApiKey?: string;
  signal?: AbortSignal;
}

const GEMINI_KEY_STORAGE = 'flowweb-gemini-api-key';
const POLLINATIONS_ENDPOINT = 'https://text.pollinations.ai/';
const GEMINI_MODEL = 'gemini-2.5-flash';
const REQUEST_TIMEOUT_MS = 45_000;

export function loadSavedGeminiKey(): string {
  try {
    return window.localStorage.getItem(GEMINI_KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function saveGeminiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      window.localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    } else {
      window.localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
  } catch {
    // Ignore storage errors (private browsing / restricted storage)
  }
}

function createCombinedSignal(externalSignal?: AbortSignal): {
  signal: AbortSignal;
  cleanup: () => void;
  didTimeout: () => boolean;
} {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    },
  };
}

function buildSystemInstruction(): string {
  return 'คุณเป็นสถาปนิกเว็บไซต์มืออาชีพ ตอบกลับเป็น JSON object เดียวที่ถูกต้องเท่านั้น ห้ามใส่คำอธิบายหรือ markdown นอกเหนือจาก JSON';
}

async function callPollinations(fullPrompt: string, signal: AbortSignal): Promise<string> {
  const res = await fetch(POLLINATIONS_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      messages: [
        { role: 'system', content: buildSystemInstruction() },
        { role: 'user', content: fullPrompt },
      ],
      model: 'openai',
      jsonMode: true,
    }),
  });

  if (res.status === 401 || res.status === 402 || res.status === 403) {
    throw new Error(
      `เซิร์ฟเวอร์ AI ฟรี (Pollinations) จำกัดการเข้าถึงชั่วคราวหรือบังคับใช้ API Key (HTTP ${res.status}) กรุณาสลับไปใส่ Gemini Key ฟรี (ขอรับฟรีได้ที่ Google AI Studio) หรือใช้แท็บ Prompt Bridge / ออฟไลน์ครับ`,
    );
  }
  if (res.status === 429) {
    throw new Error(
      'AI ฟรีมีคนใช้งานหนาแน่นชั่วคราว กรุณารอสักครู่แล้วกดลองใหม่ หรือสลับไปใช้ Gemini Key ฟรี / Prompt Bridge',
    );
  }
  if (!res.ok) {
    throw new Error(`เซิร์ฟเวอร์ AI ฟรีตอบกลับผิดพลาด (HTTP ${res.status})`);
  }

  return res.text();
}

async function callGemini(
  fullPrompt: string,
  apiKey: string,
  signal: AbortSignal,
): Promise<string> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('กรุณาใส่ Gemini API Key ก่อนใช้งาน (ขอรับฟรีได้ที่ Google AI Studio)');
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cleanKey,
    },
    signal,
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: buildSystemInstruction() }],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: fullPrompt }],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.7,
      },
    }),
  });

  if (res.status === 400 || res.status === 401 || res.status === 403) {
    throw new Error('Gemini API Key ไม่ถูกต้องหรือถูกจำกัดสิทธิ์ กรุณาตรวจสอบ Key อีกครั้ง');
  }
  if (res.status === 429) {
    throw new Error('โควตา Gemini API เต็มชั่วคราว กรุณารอสักครู่แล้วลองใหม่');
  }
  if (!res.ok) {
    throw new Error(`Gemini API ตอบกลับผิดพลาด (HTTP ${res.status})`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  if (!text.trim()) {
    throw new Error('Gemini ไม่ได้ส่งข้อความกลับมา กรุณาลองกดสร้างใหม่อีกครั้ง');
  }
  return text;
}

/** Generate a FlowWeb ProjectSchema directly from a live AI provider without copy-pasting. */
export async function generateProjectWithDirectAi(
  options: GenerateSiteOptions,
): Promise<ProjectSchema> {
  const trimmedPrompt = options.prompt.trim();
  if (!trimmedPrompt) {
    throw new Error('กรุณาพิมพ์รายละเอียดเว็บไซต์ที่ต้องการก่อนกดสร้าง');
  }

  const fullPrompt = buildAiSitePrompt(trimmedPrompt, options.pageCount);
  const { signal, cleanup, didTimeout } = createCombinedSignal(options.signal);

  try {
    const rawResponse =
      options.provider === 'gemini'
        ? await callGemini(fullPrompt, options.geminiApiKey ?? '', signal)
        : await callPollinations(fullPrompt, signal);

    return parseAiSiteJson(rawResponse);
  } catch (err) {
    if ((err as { name?: string } | null)?.name === 'AbortError') {
      if (didTimeout()) {
        throw new Error(
          'AI ใช้เวลาตอบนานเกินไป (45 วินาที) กรุณาลองกดใหม่อีกครั้ง หรือสลับไปใช้แท็บ Prompt Bridge / ออฟไลน์',
        );
      }
      throw new Error('ยกเลิกการสร้างเว็บไซต์แล้ว');
    }
    if (err instanceof TypeError) {
      throw new Error(
        'ไม่สามารถเชื่อมต่อบริการ AI ได้ในขณะนี้ (อาจติดเครือข่ายหรือ CORS) ลองใช้แท็บ Prompt Bridge หรือออฟไลน์แทนได้ครับ',
      );
    }
    throw err;
  } finally {
    cleanup();
  }
}
