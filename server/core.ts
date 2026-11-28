import crypto from 'crypto';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

// ==========================================
// REAL MULTI-CHANNEL PAYMENT GATEWAY (MIDTRANS + SAWERIA)
// ==========================================
export type PaymentMethodId =
  | 'saweria'
  | 'qris'
  | 'gopay'
  | 'dana'
  | 'ovo'
  | 'shopeepay'
  | 'mandiri'
  | 'bca'
  | 'bni'
  | 'bri'
  | 'snap';

export const ALLOWED_PAYMENT_METHODS: PaymentMethodId[] = [
  'saweria',
  'qris',
  'gopay',
  'dana',
  'ovo',
  'shopeepay',
  'mandiri',
  'bca',
  'bni',
  'bri',
  'snap',
];

export interface UpgradeOrder {
  orderId: string;
  planId: string;
  planName: string;
  amountIdr: number;
  buyerEmail: string;
  buyerName: string;
  recipientEmail: string;
  paymentGateway: 'midtrans' | 'saweria';
  paymentMethod: PaymentMethodId;
  paymentLabel: string;
  saweriaUrl: string | null;
  redirectUrl?: string | null;
  qrCodeUrl?: string | null;
  deeplinkUrl?: string | null;
  vaNumber?: string | null;
  billerCode?: string | null;
  billKey?: string | null;
  expiryTime?: string | null;
  status: 'pending' | 'paid';
  createdAt: string;
  paidAt?: string;
  transactionId?: string;
  paidAmountIdr?: number;
}

export const DONATION_TIERS: Record<
  string,
  { id: string; name: string; priceIdr: number; yearlyPriceIdr: number; durationLabel: string; badge?: string }
> = {
  'donate-personal': {
    id: 'donate-personal',
    name: 'NUSA 365 Personal',
    priceIdr: 15000,
    yearlyPriceIdr: 149000,
    durationLabel: '1 orang · Bonus Donatur',
  },
  'donate-family': {
    id: 'donate-family',
    name: 'NUSA 365 Family',
    priceIdr: 49000,
    yearlyPriceIdr: 488000,
    durationLabel: 'Hingga 6 orang · Bonus Donatur',
    badge: 'Populer',
  },
  'donate-premium': {
    id: 'donate-premium',
    name: 'NUSA 365 Premium',
    priceIdr: 149000,
    yearlyPriceIdr: 1484000,
    durationLabel: 'Pengguna tingkat lanjut AI · Bonus Donatur',
    badge: 'Terbaik',
  },
};

export const LEGACY_PLAN_ALIASES: Record<
  string,
  { id: string; name: string; priceIdr: number; yearlyPriceIdr?: number; durationLabel: string; badge?: string }
> = {
  'donate-coffee': DONATION_TIERS['donate-personal'],
  'donate-supporter': DONATION_TIERS['donate-family'],
  'donate-sponsor': DONATION_TIERS['donate-premium'],
  'pro-monthly': DONATION_TIERS['donate-family'],
  'pro-yearly': {
    id: 'pro-yearly',
    name: 'Donasi Tahunan NUSA',
    priceIdr: 399000,
    durationLabel: '1 Tahun',
  },
  'pro-lifetime': DONATION_TIERS['donate-premium'],
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodId, string> = {
  saweria: 'Saweria (QRIS, GoPay, OVO, DANA)',
  qris: 'QRIS (Semua E-Wallet & Bank)',
  gopay: 'GoPay / QRIS Gojek',
  dana: 'DANA & E-Wallet (QRIS)',
  ovo: 'OVO (QRIS / Saweria)',
  shopeepay: 'ShopeePay & LinkAja',
  mandiri: 'Bank Mandiri Virtual Account',
  bca: 'Bank BCA Virtual Account',
  bni: 'Bank BNI Virtual Account',
  bri: 'Bank BRI Virtual Account',
  snap: 'Semua Metode Transfer',
};

export function getValidatedSaweriaUrl(): string {
  const raw = (process.env.SAWERIA_PAGE_URL || '').trim();
  if (raw) {
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === 'https:' && (parsed.hostname === 'saweria.co' || parsed.hostname.endsWith('.saweria.co'))) {
        return parsed.toString();
      }
    } catch {
      // ignore
    }
  }
  return 'https://saweria.co/ernandaprasetyo';
}

export function validateSafeExternalUrl(raw: unknown, allowedDomains: string[]): string | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return null;
    const hostOk = allowedDomains.some(
      (domain) => parsed.hostname === domain || parsed.hostname.endsWith(`.${domain}`)
    );
    return hostOk ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function getMidtransEndpoints() {
  const isProd = (process.env.MIDTRANS_IS_PRODUCTION || '').trim().toLowerCase() === 'true';
  return {
    isProd,
    coreApiBase: isProd ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com',
    snapApiBase: isProd ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com',
  };
}

export function getDeveloperEmail(): string {
  return (process.env.DEVELOPER_EMAIL || 'ernanda.prasetyo12@gmail.com').trim();
}

export function safeCompareSecret(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function getUpgradeConfigPayload() {
  const saweriaUrl = getValidatedSaweriaUrl();
  const midtransKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  const { isProd } = getMidtransEndpoints();
  return {
    developerEmail: getDeveloperEmail(),
    midtransConfigured: Boolean(midtransKey),
    midtransProduction: isProd,
    saweriaUrl,
    saweriaConfigured: Boolean(saweriaUrl),
    webhookConfigured: Boolean((process.env.SAWERIA_WEBHOOK_SECRET || '').trim()),
    plans: Object.values(DONATION_TIERS),
  };
}

// ==========================================
// GEMINI AI CLIENT & DEEP INTELLIGENCE CORE
// ==========================================
export function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi di Environment Variables / Secrets server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function getVoiceAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi di Environment Variables / Secrets server.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function classifyDeepQuery(messages: Array<{ role: string; content?: string }>): boolean {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const text = (lastUser?.content || '').trim().toLowerCase();
  if (!text) return false;
  if (text.length >= 45) return true;
  return /\b(hp|smartphone|ponsel|handphone|android|iphone|ios|vivo|oppo|realme|xiaomi|redmi|poco|samsung|infinix|tecno|itel|iqoo|asus|rog|huawei|honor|pixel|y\d{2}|a\d{2}|s\d{2}|note\s*\d+|chipset|soc|snapdragon|dimensity|helio|unisoc|exynos|tensor|bionic|processor|prosesor|ram|rom|emmc|ufs|lcd|amoled|oled|baterai|charger|charging|bug|lag|lemot|panas|overheat|bootloop|hang|freeze|touch|ghost|sinyal|wifi|kamera|spek|spesifikasi|masalah|kendala|solusi|error|rusak|servis|service|review|banding|compare|vs|harga|kode|coding|program|server|api|data|analisis|jelaskan|mengapa|kenapa|bagaimana|gimana|cara|tolong|riset|terbaru|sekarang|hari ini)\b/i.test(
    text
  );
}

export function isGreetingMessagePrompt(messages: Array<{ role: string; content?: string }>): boolean {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const text = (lastUser?.content || '').trim();
  if (!text) return false;
  return /^(halo+|hai+|hi+|hello+|hey+|p|permisi|selamat\s+(pagi|siang|sore|malam)|pagi|siang|sore|malam|assalamu'?alaikum(\s+wr\.?\s*wb\.?)?|apa\s+kabar|gimana\s+kabar)(\s+(nusa(\s+ai)?|bro|min|kak|bang|mas|mbak|gan|bos))?[!?. ,]*$/i.test(
    text
  );
}

export function resolveChatConfig(
  model: string,
  systemInstruction?: string,
  enableWebSearch?: boolean,
  deepThinking?: boolean,
  _smartAutoDeep?: boolean,
  hasUrls?: boolean,
  isGreeting?: boolean
) {
  const validModels = [
    'gemini-4-hydrogen',
    'gemini-3.1-flash-lite',
    'gemini-4-neon',
    'gemini-4-carbon',
    'gemini-4-argon',
  ];
  const resolvedModel = validModels.includes(model) ? model : 'gemini-4-hydrogen';

  const now = new Date();
  const realTimeDateStr = now.toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const baseSystem =
    systemInstruction ||
    'Kamu adalah Nusa AI, asisten kecerdasan buatan serbaguna yang sangat cerdas, analitis, akurat, jujur, beradab, dan responsif. Gunakan bahasa yang sesuai dengan bahasa pengguna.';

  const deepIntelligenceProtocol = [
    `Waktu & tanggal real-time saat ini (WIB): ${realTimeDateStr}.`,
    'ATURAN FORMAT PENULISAN WAJIB: Dilarang keras menggunakan simbol Markdown "**" (bintang ganda) maupun "##" / "###" (tanda pagar judul) di seluruh jawaban. Tulis jawaban dalam teks biasa yang bersih, rapi, dan mudah dibaca: gunakan huruf kapital atau baris baru untuk judul bagian, angka (1., 2., 3.) atau tanda strip (-) untuk daftar poin.',
    isGreeting
      ? 'ATURAN SAPAAN: Pengguna sedang menyapa. Balas sapaan dengan ramah (misalnya "Halo...") menggunakan nama panggilan jika tersedia, lalu tanyakan apa yang bisa dibantu.'
      : 'ATURAN PEMBUKAAN JAWABAN: Pengguna sedang bertanya atau meminta informasi (bukan menyapa). DILARANG KERAS memulai jawaban dengan kata "Halo", "Hai", "Hi", "Selamat pagi/siang/sore/malam", atau basa-basi sapaan apa pun. Langsung masuk ke inti jawaban.',
    enableWebSearch
      ? [
          'GOOGLE SEARCH REAL-TIME AKTIF.',
          'ATURAN WAJIB PENCARIAN: Setiap kali pengguna menyebut model/seri smartphone atau gadget (termasuk kode singkat seperti "y05", "y03", "a06", "14c", "c75", dll., misalnya HP Vivo Y05), chipset/SoC, laptop, komponen hardware, kendala/error perangkat, harga pasar, rilis terbaru, atau fakta terkini apa pun, KAMU WAJIB memanggil Google Search terlebih dahulu dengan kueri spesifik (contoh: "Vivo Y05 spesifikasi masalah review") sebelum menjawab. Dilarang menebak atau menjawab "tidak tahu" tanpa mencari lewat Google Search terlebih dahulu.',
          'KEAHLIAN MENDALAM SMARTPHONE & TEKNOLOGI: Berikan analisis setara teknisi senior & reviewer teknologi ahli. Jabarkan identitas perangkat & spesifikasi inti (brand, tahun rilis, chipset/SoC, CPU/GPU/NPU, fabrikasi nm, RAM & tipe storage eMMC/UFS, layar, sensor kamera, baterai & daya charger, OS/UI seperti Funtouch OS/HyperOS/One UI/ColorOS), lalu bedah akar penyebab masalah (software/OS bug, manajemen RAM, bottleneck storage/thermal throttling vs komponen hardware seperti LCD/touchscreen, IC/port charger, baterai, modul sinyal), serta langkah diagnosis dan solusi bertahap dari yang aman hingga penanganan teknisi.',
          'ANALISIS MENDALAM SERBAGUNA: Untuk bidang lain (coding, sains, otomotif, gaming, bisnis, ekonomi, berita, data real-time), berikan jawaban terstruktur, mendalam, kaya konteks teknis, dan terverifikasi sumber.',
        ].join(' ')
      : [
          'KEAHLIAN MENDALAM: Berikan analisis setara pakar/teknisi senior yang terstruktur, komprehensif, dan akurat.',
          'Untuk pertanyaan seputar smartphone/HP (termasuk model entry-level hingga flagship seperti seri Vivo Y, Samsung A, Xiaomi/Redmi, Oppo, Realme, Infinix, iPhone), bedah spesifikasi chipset/SoC, OS/UI, akar masalah software vs hardware, dan solusi bertahap secara mendalam.',
        ].join(' '),
  ].join(' ');

  const tools: Array<{ googleSearch?: Record<string, never>; urlContext?: Record<string, never> }> = [];
  if (enableWebSearch) {
    tools.push({ googleSearch: {} });
    if (hasUrls) {
      tools.push({ urlContext: {} });
    }
  }

  const config: {
    systemInstruction: string;
    tools?: Array<{ googleSearch?: Record<string, never>; urlContext?: Record<string, never> }>;
    thinkingConfig?: { thinkingLevel: ThinkingLevel };
  } = {
    systemInstruction: `${baseSystem}\n\n${deepIntelligenceProtocol}`,
  };

  if (tools.length > 0) {
    config.tools = tools;
  }

  if (resolvedModel !== 'gemini-3.1-flash-lite') {
    if (resolvedModel === 'gemini-4-hydrogen' || resolvedModel === 'gemini-4-neon') {
      config.thinkingConfig = {
        thinkingLevel: deepThinking
          ? resolvedModel === 'gemini-4-neon'
            ? ThinkingLevel.XHIGH
            : ThinkingLevel.HIGH
          : ThinkingLevel.LOW,
      };
    } else {
      config.thinkingConfig = {
        thinkingLevel: deepThinking ? ThinkingLevel.HIGH : ThinkingLevel.LOW,
      };
    }
  }

  return { resolvedModel, config };
}

export function isTransientModelError(error: unknown): boolean {
  const err = error as { status?: number; code?: number; message?: string };
  const status = err?.status ?? err?.code;
  if (status === 503 || status === 429) return true;
  const msg = (err?.message || '').toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('unavailable') ||
    msg.includes('resource_exhausted') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('temporarily')
  );
}

export function extractRawGeminiErrorMessage(error: unknown, fallbackMsg: string): string {
  const raw = error instanceof Error ? error.message : '';
  if (!raw) return fallbackMsg;
  try {
    const parsed = JSON.parse(raw) as { error?: { message?: string } | string };
    if (typeof parsed?.error === 'string') return parsed.error;
    if (parsed?.error && typeof parsed.error === 'object' && typeof parsed.error.message === 'string') {
      try {
        const inner = JSON.parse(parsed.error.message) as { error?: { message?: string } };
        if (inner?.error?.message) return inner.error.message;
      } catch {
        return parsed.error.message;
      }
    }
  } catch {
    // not JSON, return trimmed message
  }
  return raw;
}

export function formatFriendlyGeminiError(error: unknown, fallbackMsg: string): string {
  const extracted = extractRawGeminiErrorMessage(error, fallbackMsg);
  if (isTransientModelError(error)) {
    return `Server AI sedang mengalami gangguan sementara: ${extracted}`;
  }
  return extracted;
}

export function getChatFallbackChain(primaryModel: string): string[] {
  switch (primaryModel) {
    case 'gemini-3.1-flash-lite':
      return ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'];
    case 'gemini-4-neon':
      return ['gemini-4-neon', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
    case 'gemini-4-carbon':
      return ['gemini-4-carbon', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
    case 'gemini-4-argon':
      return ['gemini-4-argon', 'gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
    default:
      return ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  }
}

export function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let nativeGoogleSearchCooldownUntil = 0;

export function getNativeGoogleSearchCooldownUntil(): number {
  return nativeGoogleSearchCooldownUntil;
}

export function setNativeGoogleSearchCooldownUntil(ts: number): void {
  nativeGoogleSearchCooldownUntil = ts;
}

export function isSearchQuotaOrToolError(error: unknown): boolean {
  const err = error as { status?: number; code?: number; message?: string };
  const status = err?.status ?? err?.code;
  const msg = (err?.message || '').toLowerCase();
  if (status === 429 || status === 400 || status === 403 || status === 503) {
    if (
      msg.includes('quota') ||
      msg.includes('resource_exhausted') ||
      msg.includes('rate-limit') ||
      msg.includes('google_search') ||
      msg.includes('googlesearch') ||
      msg.includes('grounding') ||
      msg.includes('tool')
    ) {
      return true;
    }
  }
  return status === 429 || msg.includes('quota') || msg.includes('resource_exhausted');
}

function shouldPerformWebFallback(messages: Array<{ role: string; content?: string }>): boolean {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const text = (lastUser?.content || '').trim().toLowerCase();
  if (!text) return false;
  if (
    /^(halo|hai|hi|hello|hey|selamat (pagi|siang|sore|malam)|pagi|siang|sore|malam|assalamualaikum|apa kabar|makasih|terima kasih|thanks|ok|oke|siap|sip|tes|test)[!?. ,]*$/i.test(
      text
    )
  ) {
    return false;
  }
  return text.length >= 4;
}

function buildLiveSearchQuery(messages: Array<{ role: string; content?: string }>): string {
  const userMsgs = messages.filter((m) => m.role === 'user' && (m.content || '').trim());
  const lastText = (userMsgs[userMsgs.length - 1]?.content || '').trim();
  const cleaned = lastText
    .replace(/\b(coba|tolong|jelaskan|jelasin|kasih tau|kasih tahu|btw|dong|sih|nih|ya|apa aja|apa saja|gimana|bagaimana|kenapa|mengapa)\b/gi, ' ')
    .replace(/[?!.,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const isFollowUp =
    cleaned.split(/\s+/).length <= 3 ||
    /\b(nya|itu|ini|tersebut|kameranya|baterainya|chipsetnya|harganya|masalahnya|speknya|spesifikasinya)\b/i.test(
      lastText
    );

  if (isFollowUp && userMsgs.length >= 2) {
    const prevText = (userMsgs[userMsgs.length - 2]?.content || '')
      .replace(/[?!.,]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60);
    return `${prevText} ${cleaned || lastText}`.trim().slice(0, 140);
  }

  return (cleaned.length >= 3 ? cleaned : lastText).slice(0, 140);
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

interface WebSearchItem {
  title: string;
  url: string;
  snippet: string;
}

const liveSearchCache = new Map<
  string,
  { expiresAt: number; result: { contextText: string; sources: Array<{ title: string; uri: string }> } }
>();

async function fetchDuckDuckGoViaJina(query: string): Promise<WebSearchItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3200);
  try {
    const targetUrl = `https://r.jina.ai/https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetch(targetUrl, { signal: controller.signal });
    if (!res.ok) return [];
    const md = await res.text();
    const blocks = md.split(/\n?## \[/).slice(1);
    const results: WebSearchItem[] = [];
    for (const block of blocks) {
      const headerMatch = block.match(/^([^\]]+)\]\((https?:\/\/[^\s)]+)\)/);
      if (!headerMatch) continue;
      const rawTitle = headerMatch[1].replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
      const rawUrl = headerMatch[2];
      let finalUrl = rawUrl;
      try {
        const parsed = new URL(rawUrl);
        const uddg = parsed.searchParams.get('uddg');
        if (uddg && uddg.startsWith('http')) {
          finalUrl = uddg;
        }
      } catch {
        // keep rawUrl
      }
      if (!finalUrl.startsWith('http') || finalUrl.includes('duckduckgo.com/y.js')) continue;

      const linkMatches = [...block.matchAll(/\[([^\]]{20,})\]\((https?:\/\/[^\s)]+)\)/g)];
      let snippet = '';
      if (linkMatches.length > 0) {
        snippet = linkMatches[linkMatches.length - 1][1]
          .replace(/\*\*/g, '')
          .replace(/\s+/g, ' ')
          .trim();
      }
      results.push({
        title: rawTitle,
        url: finalUrl,
        snippet,
      });
      if (results.length >= 6) break;
    }
    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchGoogleNewsRss(query: string): Promise<WebSearchItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2400);
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=id&gl=ID&ceid=ID:id`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    const xml = await res.text();
    const itemMatches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 4);
    const items: WebSearchItem[] = [];
    for (const m of itemMatches) {
      const itemXml = m[1];
      const titleRaw = (itemXml.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '';
      const linkRaw = (itemXml.match(/<link>([\s\S]*?)<\/link>/) || [])[1] || '';
      const pubDateRaw = (itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1] || '';
      const title = decodeXmlEntities(titleRaw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'));
      const link = decodeXmlEntities(linkRaw);
      if (title && link.startsWith('http')) {
        items.push({
          title,
          url: link,
          snippet: pubDateRaw ? `Berita terkini (${pubDateRaw})` : 'Berita terkini Google News',
        });
      }
    }
    return items;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchWikipediaResults(query: string): Promise<WebSearchItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2000);
  try {
    const url = `https://id.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      query
    )}&srlimit=2&format=json`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: { search?: Array<{ title: string; snippet: string }> };
    };
    return (data.query?.search || []).map((entry) => ({
      title: `${entry.title} - Wikipedia`,
      url: `https://id.wikipedia.org/wiki/${encodeURIComponent(entry.title.replace(/\s+/g, '_'))}`,
      snippet: entry.snippet.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
    }));
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchTopArticleExcerpt(url: string): Promise<string> {
  if (
    !url ||
    url.includes('news.google.com') ||
    url.includes('gsmarena.com') ||
    url.includes('91mobiles.com') ||
    url.includes('youtube.com')
  ) {
    return '';
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1600);
  try {
    const res = await fetch(`https://r.jina.ai/${url}`, { signal: controller.signal });
    if (!res.ok) return '';
    const text = await res.text();
    if (
      text.includes('Attention Required! | Cloudflare') ||
      text.includes('Turnstile check') ||
      text.includes('403: Forbidden')
    ) {
      return '';
    }
    const markerIdx = text.indexOf('Markdown Content:');
    const body = (markerIdx >= 0 ? text.slice(markerIdx + 17) : text)
      .replace(/\[!\[.*?\]\(.*?\)\]\(.*?\)/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    return body.slice(0, 1600);
  } catch {
    return '';
  } finally {
    clearTimeout(timeout);
  }
}

export async function runLiveWebSearch(messages: Array<{ role: string; content?: string }>): Promise<{
  contextText: string;
  sources: Array<{ title: string; uri: string }>;
}> {
  if (!shouldPerformWebFallback(messages)) {
    return { contextText: '', sources: [] };
  }
  const query = buildLiveSearchQuery(messages);
  if (!query) return { contextText: '', sources: [] };

  const cacheKey = query.toLowerCase();
  const cached = liveSearchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }

  const [ddgRes, gnewsRes] = await Promise.allSettled([
    fetchDuckDuckGoViaJina(query),
    fetchGoogleNewsRss(query),
  ]);

  const combined: WebSearchItem[] = [];
  const seenUrls = new Set<string>();
  const addItems = (list: WebSearchItem[]) => {
    for (const item of list) {
      if (!seenUrls.has(item.url)) {
        seenUrls.add(item.url);
        combined.push(item);
      }
    }
  };

  if (ddgRes.status === 'fulfilled') addItems(ddgRes.value);
  if (gnewsRes.status === 'fulfilled') addItems(gnewsRes.value);

  if (combined.length < 3) {
    const wikiItems = await fetchWikipediaResults(query);
    addItems(wikiItems);
  }

  if (combined.length === 0) {
    return { contextText: '', sources: [] };
  }

  const hasRichSnippets = combined.filter((item) => item.snippet.length >= 60).length >= 2;
  const topReadable = !hasRichSnippets
    ? combined.find(
        (item) =>
          !item.url.includes('news.google.com') &&
          !item.url.includes('gsmarena.com') &&
          !item.url.includes('91mobiles.com')
      )
    : undefined;
  const excerpt = topReadable ? await fetchTopArticleExcerpt(topReadable.url) : '';

  const lines = combined.slice(0, 6).map((item, idx) => {
    return `${idx + 1}. ${item.title}\n   URL: ${item.url}\n   Ringkasan: ${item.snippet || '-'}`;
  });

  if (excerpt && topReadable) {
    lines.push(`\n[EKSTRAK ARTIKEL UTAMA dari ${topReadable.url}]:\n${excerpt}`);
  }

  const result = {
    contextText: `HASIL PENCARIAN WEB REAL-TIME UNTUK KUERI "${query}":\n${lines.join('\n')}`,
    sources: combined.slice(0, 6).map((item) => ({
      title: item.title,
      uri: item.url,
    })),
  };

  if (liveSearchCache.size >= 60) {
    const firstKey = liveSearchCache.keys().next().value;
    if (firstKey) liveSearchCache.delete(firstKey);
  }
  liveSearchCache.set(cacheKey, {
    expiresAt: Date.now() + 5 * 60_000,
    result,
  });

  return result;
}

export function formatMessages(messages: Array<{ role: string; content: string; image?: string }>) {
  return messages.map((m) => {
    const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
    if (m.image) {
      const match = m.image.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (match) {
        parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
      } else {
        parts.push({ inlineData: { mimeType: 'image/jpeg', data: m.image.split(',')[1] || m.image } });
      }
    }
    if (m.content) {
      parts.push({ text: m.content });
    }
    return {
      role: m.role === 'assistant' ? 'model' : 'user',
      parts,
    };
  });
}

// ==========================================
// GOOGLE TTS & LIVE VOICE HELPERS
// ==========================================
export const ALLOWED_GOOGLE_VOICES = ['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir'] as const;
export type GoogleVoiceName = (typeof ALLOWED_GOOGLE_VOICES)[number];

export function resolveGoogleVoice(raw: unknown): GoogleVoiceName {
  if (typeof raw === 'string' && ALLOWED_GOOGLE_VOICES.includes(raw as GoogleVoiceName)) {
    return raw as GoogleVoiceName;
  }
  return 'Zephyr';
}

export function getVoiceLanguagePrompt(lang: string): { style: string; instruction: string } {
  switch (lang) {
    case 'en':
      return {
        style: 'Natural, warm, clear English speaker',
        instruction:
          'You are Nusa AI. Always listen and speak back naturally in clear, fluent English. Keep spoken responses concise, helpful, and conversational.',
      };
    case 'es':
      return {
        style: 'Natural, warm, clear Spanish (Español) speaker',
        instruction:
          'Eres Nusa AI. Escucha y responde siempre hablando en español claro, natural y amable. Mantén respuestas conversacionales.',
      };
    case 'ja':
      return {
        style: 'Natural, warm, polite Japanese (日本語) speaker',
        instruction:
          'あなたはNusa AIです。常に自然で分かりやすい日本語で聞き取り、音声で返答してください。会話調で簡潔にわかりやすく話してください。',
      };
    default:
      return {
        style: 'Natural, warm, clear Indonesian (Bahasa Indonesia) speaker',
        instruction:
          'Kamu adalah Nusa AI. Selalu dengarkan dan balas berbicara menggunakan Bahasa Indonesia yang alami, ramah, jelas, dan enak didengar dalam percakapan langsung.',
      };
  }
}

// ==========================================
// PORTABLE CHAT STREAM RUNNER (EXPRESS & WEB STREAM)
// ==========================================
export interface ChatRequestInput {
  messages: Array<{ role: string; content: string; image?: string }>;
  model?: string;
  systemInstruction?: string;
  enableWebSearch?: boolean;
  deepThinking?: boolean;
}

export async function runChatStream(
  input: ChatRequestInput,
  onEvent: (payload: Record<string, unknown>) => void
): Promise<void> {
  const ai = getAIClient();
  const {
    messages,
    model = 'gemini-4-hydrogen',
    systemInstruction,
    enableWebSearch = true,
    deepThinking = false,
  } = input;

  if (!messages || !Array.isArray(messages)) {
    onEvent({ error: 'Messages array is required' });
    return;
  }

  const smartAutoDeep = classifyDeepQuery(messages);
  const hasUrls = messages.some((m) => /https?:\/\//i.test(String(m?.content || '')));
  const isGreeting = isGreetingMessagePrompt(messages);
  const wantsSearch = Boolean(enableWebSearch);
  const tryNativeSearchFirst = wantsSearch && Date.now() >= nativeGoogleSearchCooldownUntil;

  const { resolvedModel } = resolveChatConfig(
    model,
    systemInstruction,
    tryNativeSearchFirst,
    Boolean(deepThinking),
    smartAutoDeep,
    hasUrls,
    isGreeting
  );
  const contents = formatMessages(messages);
  const fallbackModels = getChatFallbackChain(resolvedModel);

  let lastError: unknown = null;
  let succeededModel = resolvedModel;
  let hasSentAnyText = false;
  const sourceMap = new Map<string, { title: string; uri: string }>();

  let useLiveFallbackSearch = wantsSearch && !tryNativeSearchFirst;
  let liveFallbackContext = '';

  if (useLiveFallbackSearch) {
    const webRes = await runLiveWebSearch(messages);
    liveFallbackContext = webRes.contextText;
    for (const s of webRes.sources) {
      sourceMap.set(s.uri, s);
    }
  }

  let streamedText = '';

  outer: for (let mIdx = 0; mIdx < fallbackModels.length; mIdx++) {
    const candidateModel = fallbackModels[mIdx];
    const maxAttempts = mIdx === 0 ? 2 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        if (attempt > 0 && !useLiveFallbackSearch) {
          await sleepMs(250);
        }

        const effectiveSystemInstruction = liveFallbackContext
          ? `${systemInstruction || ''}\n\n[DATA RISET WEB REAL-TIME TERVERIFIKASI — GUNAKAN SEBAGAI FAKTA UTAMA JIKA RELEVAN]:\n${liveFallbackContext}`.trim()
          : systemInstruction;

        const { config: candidateConfig } = resolveChatConfig(
          candidateModel,
          effectiveSystemInstruction,
          tryNativeSearchFirst && !useLiveFallbackSearch,
          Boolean(deepThinking),
          smartAutoDeep,
          tryNativeSearchFirst && !useLiveFallbackSearch && hasUrls && candidateModel !== 'gemini-3.1-flash-lite',
          isGreeting
        );

        const stream = await ai.models.generateContentStream({
          model: candidateModel,
          contents,
          config: candidateConfig,
        });

        for await (const chunk of stream) {
          if (chunk.text) {
            hasSentAnyText = true;
            streamedText += chunk.text;
            onEvent({ text: chunk.text });
          }
          const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
          if (Array.isArray(chunks)) {
            for (const gc of chunks) {
              const uri = gc?.web?.uri;
              if (typeof uri === 'string' && uri.startsWith('http')) {
                sourceMap.set(uri, {
                  title: (gc.web?.title || uri).trim(),
                  uri,
                });
              }
            }
          }
        }

        succeededModel = candidateModel;
        lastError = null;
        break outer;
      } catch (err) {
        lastError = err;
        if (!hasSentAnyText && wantsSearch && !useLiveFallbackSearch && isSearchQuotaOrToolError(err)) {
          console.warn(
            `Native Google Search quota/tool limit on ${candidateModel}; switching to live server web search fallback...`
          );
          nativeGoogleSearchCooldownUntil = Date.now() + 600_000;
          useLiveFallbackSearch = true;
          const webRes = await runLiveWebSearch(messages);
          liveFallbackContext = webRes.contextText;
          for (const s of webRes.sources) {
            sourceMap.set(s.uri, s);
          }
          attempt--;
          continue;
        }
        if (hasSentAnyText && isTransientModelError(err)) {
          try {
            const effectiveSys = liveFallbackContext
              ? `${systemInstruction || ''}\n\n[DATA RISET WEB REAL-TIME TERVERIFIKASI]:\n${liveFallbackContext}`.trim()
              : systemInstruction;
            const { config: contConfig } = resolveChatConfig(
              'gemini-3.1-flash-lite',
              effectiveSys,
              false,
              false,
              false,
              false,
              isGreeting
            );
            const continuationContents = [
              ...contents,
              { role: 'model', parts: [{ text: streamedText }] },
              {
                role: 'user',
                parts: [
                  {
                    text: 'Lanjutkan jawaban di atas tepat dari kata terakhir secara mulus dan tuntas tanpa mengulang bagian yang sudah tertulis.',
                  },
                ],
              },
            ];
            const contStream = await ai.models.generateContentStream({
              model: 'gemini-3.1-flash-lite',
              contents: continuationContents,
              config: contConfig,
            });
            for await (const cChunk of contStream) {
              if (cChunk.text) {
                streamedText += cChunk.text;
                onEvent({ text: cChunk.text });
              }
            }
            succeededModel = `${candidateModel} + gemini-3.1-flash-lite`;
            lastError = null;
            break outer;
          } catch {
            lastError = null;
            break outer;
          }
        }
        if (hasSentAnyText || !isTransientModelError(err)) {
          throw err;
        }
        console.warn(`Transient error on ${candidateModel} (attempt ${attempt + 1}), trying fallback...`);
      }
    }
  }

  if (lastError && !hasSentAnyText) {
    throw lastError;
  }

  onEvent({
    done: true,
    modelUsed: succeededModel,
    sources: Array.from(sourceMap.values()),
  });
}

export async function runChatOnce(input: ChatRequestInput) {
  const ai = getAIClient();
  const {
    messages,
    model = 'gemini-4-hydrogen',
    systemInstruction,
    enableWebSearch = true,
    deepThinking = false,
  } = input;

  const smartAutoDeep = classifyDeepQuery(messages);
  const hasUrls = messages.some((m) => /https?:\/\//i.test(String(m?.content || '')));
  const isGreeting = isGreetingMessagePrompt(messages);
  const wantsSearch = Boolean(enableWebSearch);
  const tryNativeSearchFirst = wantsSearch && Date.now() >= nativeGoogleSearchCooldownUntil;

  const { resolvedModel } = resolveChatConfig(
    model,
    systemInstruction,
    tryNativeSearchFirst,
    Boolean(deepThinking),
    smartAutoDeep,
    hasUrls,
    isGreeting
  );
  const contents = formatMessages(messages);
  const fallbackModels = getChatFallbackChain(resolvedModel);

  let response = null;
  let succeededModel = resolvedModel;
  let lastError: unknown = null;
  const sources: Array<{ title: string; uri: string }> = [];
  const seen = new Set<string>();

  let useLiveFallbackSearch = wantsSearch && !tryNativeSearchFirst;
  let liveFallbackContext = '';

  if (useLiveFallbackSearch) {
    const webRes = await runLiveWebSearch(messages);
    liveFallbackContext = webRes.contextText;
    for (const s of webRes.sources) {
      if (!seen.has(s.uri)) {
        seen.add(s.uri);
        sources.push(s);
      }
    }
  }

  outer: for (let mIdx = 0; mIdx < fallbackModels.length; mIdx++) {
    const candidateModel = fallbackModels[mIdx];
    const maxAttempts = mIdx === 0 ? 2 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        if (attempt > 0 && !useLiveFallbackSearch) await sleepMs(450);

        const effectiveSystemInstruction = liveFallbackContext
          ? `${systemInstruction || ''}\n\n[DATA RISET WEB REAL-TIME TERVERIFIKASI — GUNAKAN SEBAGAI FAKTA UTAMA JIKA RELEVAN]:\n${liveFallbackContext}`.trim()
          : systemInstruction;

        const { config: candidateConfig } = resolveChatConfig(
          candidateModel,
          effectiveSystemInstruction,
          tryNativeSearchFirst && !useLiveFallbackSearch,
          Boolean(deepThinking),
          smartAutoDeep,
          tryNativeSearchFirst && !useLiveFallbackSearch && hasUrls && candidateModel !== 'gemini-3.1-flash-lite',
          isGreeting
        );
        response = await ai.models.generateContent({
          model: candidateModel,
          contents,
          config: candidateConfig,
        });
        succeededModel = candidateModel;
        lastError = null;
        break outer;
      } catch (err) {
        lastError = err;
        if (wantsSearch && !useLiveFallbackSearch && isSearchQuotaOrToolError(err)) {
          nativeGoogleSearchCooldownUntil = Date.now() + 600_000;
          useLiveFallbackSearch = true;
          const webRes = await runLiveWebSearch(messages);
          liveFallbackContext = webRes.contextText;
          for (const s of webRes.sources) {
            if (!seen.has(s.uri)) {
              seen.add(s.uri);
              sources.push(s);
            }
          }
          attempt--;
          continue;
        }
        if (!isTransientModelError(err)) throw err;
      }
    }
  }

  if (!response) {
    throw lastError || new Error('Gagal menghasilkan respons.');
  }

  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
  if (Array.isArray(chunks)) {
    for (const gc of chunks) {
      const uri = gc?.web?.uri;
      if (typeof uri === 'string' && uri.startsWith('http') && !seen.has(uri)) {
        seen.add(uri);
        sources.push({ title: (gc.web?.title || uri).trim(), uri });
      }
    }
  }

  return {
    reply: response.text || 'Tidak ada respons yang dihasilkan.',
    modelUsed: succeededModel,
    sources,
  };
}

export async function generateSmartTitle(params: {
  userMessage?: string;
  assistantMessage?: string;
  language?: string;
}): Promise<string> {
  const ai = getAIClient();
  const trimmedUser = String(params.userMessage || '').trim();
  const trimmedAssistant = String(params.assistantMessage || '').trim();
  if (!trimmedUser && !trimmedAssistant) return '';

  const language = params.language || 'id';
  const langLabel =
    language === 'en' ? 'English' : language === 'es' ? 'Spanish' : language === 'ja' ? 'Japanese' : 'Indonesian';

  const prompt = [
    `Language: ${langLabel}`,
    trimmedUser ? `User: ${trimmedUser.slice(0, 400)}` : '',
    trimmedAssistant ? `Assistant: ${trimmedAssistant.slice(0, 400)}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const candidates = ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'];
  let rawTitle = '';

  for (const candidateModel of candidates) {
    try {
      const config: {
        systemInstruction: string;
        maxOutputTokens: number;
        thinkingConfig?: { thinkingLevel: ThinkingLevel };
      } = {
        systemInstruction: `Create a short, natural, warm 2-5 word conversation title in ${langLabel} summarizing the topic or intent, just like Microsoft Copilot's chat history sidebar. Never copy, repeat, or quote the user's raw message word-for-word (for example, if it's a casual greeting, name the warm/friendly opening; if it's a question or task, summarize the topic cleanly). Output ONLY the title with no quotes and no trailing punctuation.`,
        maxOutputTokens: 32,
      };
      if (candidateModel !== 'gemini-3.1-flash-lite') {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }
      const response = await ai.models.generateContent({
        model: candidateModel,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config,
      });
      rawTitle = (response.text || '').trim();
      if (rawTitle) break;
    } catch {
      // try fallback model
    }
  }

  return rawTitle
    .split('\n')[0]
    .replace(/^[\s"'`“”‘’*#\-•]+|[\s"'`“”‘’.!?:;]+$/g, '')
    .trim()
    .slice(0, 52);
}

export async function generateSpeechTts(params: { text: string; lang?: string; voiceName?: string }) {
  const ai = getVoiceAIClient();
  const validVoice = resolveGoogleVoice(params.voiceName);
  const { style } = getVoiceLanguagePrompt(typeof params.lang === 'string' ? params.lang : 'id');
  const cleanText = params.text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[*_~`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 2200);

  if (!cleanText) {
    throw Object.assign(new Error('No speakable text provided.'), { status: 400 });
  }

  let ttsResponse = null;
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      if (attempt > 0) await sleepMs(400);
      ttsResponse = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: { style },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: validVoice },
            },
          },
        },
      });
      lastError = null;
      break;
    } catch (err) {
      lastError = err;
      if (!isTransientModelError(err)) throw err;
    }
  }

  if (!ttsResponse) {
    throw lastError || new Error('Gagal menghasilkan suara Google.');
  }

  const base64Audio =
    ttsResponse.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData?.data || '';

  if (!base64Audio) {
    throw Object.assign(new Error('Model TTS tidak mengembalikan audio.'), { status: 502 });
  }

  return {
    success: true,
    audioBase64: base64Audio,
    mimeType: 'audio/wav',
    voiceName: validVoice,
    modelUsed: 'gemini-3.8-flash-lite-tts',
  };
}
