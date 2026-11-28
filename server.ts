import express from 'express';
import http from 'http';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, ThinkingLevel, Modality, type LiveServerMessage } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(express.json({ limit: '50mb' }));

// ==========================================
// REAL MULTI-CHANNEL PAYMENT GATEWAY (MIDTRANS + SAWERIA)
// ==========================================
type PaymentMethodId =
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

const ALLOWED_PAYMENT_METHODS: PaymentMethodId[] = [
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

interface UpgradeOrder {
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

const DONATION_TIERS: Record<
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

const LEGACY_PLAN_ALIASES: Record<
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

const PAYMENT_METHOD_LABELS: Record<PaymentMethodId, string> = {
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

const upgradeOrders = new Map<string, UpgradeOrder>();
const orderListeners = new Map<string, Set<express.Response>>();

function getValidatedSaweriaUrl(): string {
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

function validateSafeExternalUrl(raw: unknown, allowedDomains: string[]): string | null {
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

function getMidtransEndpoints() {
  const isProd = (process.env.MIDTRANS_IS_PRODUCTION || '').trim().toLowerCase() === 'true';
  return {
    isProd,
    coreApiBase: isProd ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com',
    snapApiBase: isProd ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com',
  };
}

function getDeveloperEmail(): string {
  return (process.env.DEVELOPER_EMAIL || 'ernanda.prasetyo12@gmail.com').trim();
}

function safeCompareSecret(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function notifyOrderListeners(order: UpgradeOrder) {
  const listeners = orderListeners.get(order.orderId);
  if (!listeners) return;
  const payload = `data: ${JSON.stringify(order)}\n\n`;
  for (const clientRes of listeners) {
    clientRes.write(payload);
  }
}

function getAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi di Settings > Secrets.');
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

function getVoiceAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi di Settings > Secrets.');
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

function classifyDeepQuery(messages: Array<{ role: string; content?: string }>): boolean {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const text = (lastUser?.content || '').trim().toLowerCase();
  if (!text) return false;
  if (text.length >= 45) return true;
  return /\b(hp|smartphone|ponsel|handphone|android|iphone|ios|vivo|oppo|realme|xiaomi|redmi|poco|samsung|infinix|tecno|itel|iqoo|asus|rog|huawei|honor|pixel|y\d{2}|a\d{2}|s\d{2}|note\s*\d+|chipset|soc|snapdragon|dimensity|helio|unisoc|exynos|tensor|bionic|processor|prosesor|ram|rom|emmc|ufs|lcd|amoled|oled|baterai|charger|charging|bug|lag|lemot|panas|overheat|bootloop|hang|freeze|touch|ghost|sinyal|wifi|kamera|kamera|spek|spesifikasi|masalah|kendala|solusi|error|rusak|servis|service|review|banding|compare|vs|harga|kode|coding|program|server|api|data|analisis|jelaskan|mengapa|kenapa|bagaimana|gimana|cara|tolong|riset|terbaru|sekarang|hari ini)\b/i.test(
    text
  );
}

function isGreetingMessagePrompt(messages: Array<{ role: string; content?: string }>): boolean {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const text = (lastUser?.content || '').trim();
  if (!text) return false;
  return /^(halo+|hai+|hi+|hello+|hey+|p|permisi|selamat\s+(pagi|siang|sore|malam)|pagi|siang|sore|malam|assalamu'?alaikum(\s+wr\.?\s*wb\.?)?|apa\s+kabar|gimana\s+kabar)(\s+(nusa(\s+ai)?|bro|min|kak|bang|mas|mbak|gan|bos))?[!?. ,]*$/i.test(
    text
  );
}

function resolveChatConfig(
  model: string,
  systemInstruction?: string,
  enableWebSearch?: boolean,
  deepThinking?: boolean,
  smartAutoDeep?: boolean,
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

function isTransientModelError(error: unknown): boolean {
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

function extractRawGeminiErrorMessage(error: unknown, fallbackMsg: string): string {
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

function formatFriendlyGeminiError(error: unknown, fallbackMsg: string): string {
  const extracted = extractRawGeminiErrorMessage(error, fallbackMsg);
  if (isTransientModelError(error)) {
    return `Server AI sedang mengalami gangguan sementara: ${extracted}`;
  }
  return extracted;
}

function getChatFallbackChain(primaryModel: string): string[] {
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

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let nativeGoogleSearchCooldownUntil = 0;

function isSearchQuotaOrToolError(error: unknown): boolean {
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

async function runLiveWebSearch(messages: Array<{ role: string; content?: string }>): Promise<{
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

function formatMessages(messages: Array<{ role: string; content: string; image?: string }>) {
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

// Real-time SSE Streaming Chat API endpoint (with Google Search grounding + live web search fallback)
app.post('/api/gemini/chat/stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  try {
    const ai = getAIClient();
    const {
      messages,
      model = 'gemini-4-hydrogen',
      systemInstruction,
      enableWebSearch = true,
      deepThinking = false,
    } = req.body;

    if (!messages || !Array.isArray(messages)) {
      res.write(`data: ${JSON.stringify({ error: 'Messages array is required' })}\n\n`);
      return res.end();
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

    // Track whether we already fell back from native Google Search tool to live server web search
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
              res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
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
            // Retry immediately on the same candidateModel with live web search context instead of native tool
            attempt--;
            continue;
          }
          if (hasSentAnyText && isTransientModelError(err)) {
            // Seamlessly finish interrupted stream using gemini-3.1-flash-lite so the user never gets a mid-sentence crash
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
                false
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
                  res.write(`data: ${JSON.stringify({ text: cChunk.text })}\n\n`);
                }
              }
              succeededModel = `${candidateModel} + gemini-3.1-flash-lite`;
              lastError = null;
              break outer;
            } catch {
              // If continuation also fails, still finish cleanly with what was already streamed
              lastError = null;
              break outer;
            }
          }
          if (hasSentAnyText || !isTransientModelError(err)) {
            throw err;
          }
          console.warn(
            `Transient error on ${candidateModel} (attempt ${attempt + 1}), trying fallback...`
          );
        }
      }
    }

    if (lastError && !hasSentAnyText) {
      throw lastError;
    }

    res.write(
      `data: ${JSON.stringify({
        done: true,
        modelUsed: succeededModel,
        sources: Array.from(sourceMap.values()),
      })}\n\n`
    );
    res.end();
  } catch (error: unknown) {
    console.error('Chat Stream API Error:', error);
    const friendlyMsg = formatFriendlyGeminiError(error, 'Gagal streaming respons.');
    res.write(`data: ${JSON.stringify({ error: friendlyMsg })}\n\n`);
    res.end();
  }
});

// Standard Chat API endpoint (with Google Search grounding + live web search fallback)
app.post('/api/gemini/chat', async (req, res) => {
  try {
    const ai = getAIClient();
    const {
      messages,
      model = 'gemini-4-hydrogen',
      systemInstruction,
      enableWebSearch = true,
      deepThinking = false,
    } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Messages array is required' });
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
            console.warn(
              `Native Google Search quota/tool limit on ${candidateModel}; switching to live server web search fallback...`
            );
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

    res.json({
      reply: response.text || 'Tidak ada respons yang dihasilkan.',
      modelUsed: succeededModel,
      sources,
    });
  } catch (error: unknown) {
    const err = error as { status?: number };
    console.error('Chat API Error:', error);
    res.status(err.status || 500).json({
      error: formatFriendlyGeminiError(error, 'Internal Server Error'),
    });
  }
});

// Concise Copilot-style Conversation Title Generator
app.post('/api/gemini/title', async (req, res) => {
  try {
    const ai = getAIClient();
    const { userMessage = '', assistantMessage = '', language = 'id' } = req.body as {
      userMessage?: string;
      assistantMessage?: string;
      language?: string;
    };

    const trimmedUser = String(userMessage || '').trim();
    const trimmedAssistant = String(assistantMessage || '').trim();
    if (!trimmedUser && !trimmedAssistant) {
      return res.json({ title: '' });
    }

    const langLabel =
      language === 'en'
        ? 'English'
        : language === 'es'
        ? 'Spanish'
        : language === 'ja'
        ? 'Japanese'
        : 'Indonesian';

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
          systemInstruction:
            `Create a short, natural, warm 2-5 word conversation title in ${langLabel} summarizing the topic or intent, just like Microsoft Copilot's chat history sidebar. Never copy, repeat, or quote the user's raw message word-for-word (for example, if it's a casual greeting, name the warm/friendly opening; if it's a question or task, summarize the topic cleanly). Output ONLY the title with no quotes and no trailing punctuation.`,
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

    const cleaned = rawTitle
      .split('\n')[0]
      .replace(/^[\s"'`“”‘’*#\-•]+|[\s"'`“”‘’.!?:;]+$/g, '')
      .trim()
      .slice(0, 52);

    return res.json({ title: cleaned });
  } catch (error) {
    console.error('Title API Error:', error);
    return res.json({ title: '' });
  }
});

// Image Generation API endpoint (supports Nano Banana, Nano Banana 2.1, Pro Image)
app.post('/api/gemini/image', async (req, res) => {
  try {
    const ai = getAIClient();
    const {
      prompt,
      aspectRatio = '1:1',
      style = 'photorealistic',
      imageModel = 'gemini-3.1-flash-lite-image',
      imageSize = '1K',
    } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const allowedImageModels = ['gemini-3.1-flash-lite-image', 'gemini-nano-banana-2.1', 'gemini-3-pro-image'];
    const targetModel = allowedImageModels.includes(imageModel) ? imageModel : 'gemini-3.1-flash-lite-image';
    const enhancedPrompt = `${prompt}, style: ${style}, ultra detailed, high quality`;

    const imageConfig: { aspectRatio: string; imageSize?: string } = {
      aspectRatio,
    };
    if (targetModel === 'gemini-nano-banana-2.1' || targetModel === 'gemini-3-pro-image') {
      imageConfig.imageSize = imageSize;
    }

    const response = await ai.models.generateContent({
      model: targetModel,
      contents: {
        parts: [{ text: enhancedPrompt }],
      },
      config: {
        imageConfig,
      },
    });

    let imageUrl = '';
    let description = '';

    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        const mime = part.inlineData.mimeType ?? 'image/png';
        imageUrl = `data:${mime};base64,${part.inlineData.data}`;
      } else if (part.text) {
        description += part.text;
      }
    }

    if (!imageUrl) {
      return res.status(502).json({
        error: description || 'Model tidak mengembalikan gambar. Pastikan API Key di Settings > Secrets mendukung model gambar.',
      });
    }

    res.json({
      success: true,
      description: description || enhancedPrompt,
      imageUrl,
      prompt: enhancedPrompt,
      modelUsed: targetModel,
    });
  } catch (error: unknown) {
    const err = error as { status?: number };
    console.error('Image API Error:', error);
    res.status(err.status || 500).json({
      error: formatFriendlyGeminiError(
        error,
        'Gagal menghasilkan foto. Periksa kuota atau API Key di Settings > Secrets.'
      ),
    });
  }
});

// Video Generation / Real-Time Storyboard API endpoint (Omni / Veo & Storyboard Stream)
app.post('/api/gemini/video', async (req, res) => {
  try {
    const ai = getAIClient();
    const {
      prompt,
      duration = '5s',
      motionStyle = 'Cinematic Pan',
      aspectRatio = '16:9',
      mode = 'omni',
      referenceImage,
    } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    if (mode === 'omni' || mode === 'veo' || mode === 'render') {
      const inputPayload = referenceImage
        ? [
            {
              type: 'image' as const,
              mime_type: 'image/png',
              data: referenceImage.includes(',') ? referenceImage.split(',')[1] : referenceImage,
            },
            {
              type: 'text' as const,
              text: `${prompt}. Camera motion: ${motionStyle}.`,
            },
          ]
        : `${prompt}. Camera motion: ${motionStyle}.`;

      const interaction = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: inputPayload,
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: aspectRatio as '16:9' | '9:16',
            duration: duration as '5s' | '10s' | '15s',
            resolution: '720p',
          },
        },
        { timeout: 300000 }
      );

      const videoPart = interaction.output_video;
      if (videoPart && videoPart.data) {
        const mime = videoPart.mime_type || 'video/mp4';
        return res.json({
          success: true,
          previewVideoUrl: `data:${mime};base64,${videoPart.data}`,
          storyboard: `Video selesai dirender dengan Gemini Omni / Veo (${duration}, ${motionStyle}, ${aspectRatio}).`,
          duration,
          motionStyle,
          modelUsed: 'gemini-omni-1.2-flash',
        });
      }
    }

    // Real-time Storyboard mode with fallback
    const sbPrompt = `Buat skrip storyboard video sinematik profesional dalam Bahasa Indonesia untuk prompt: "${prompt}". Gaya kamera: ${motionStyle}, Rasio: ${aspectRatio}, Durasi: ${duration}. Sertakan pembagian adegan per detik, pencahayaan, dan audio.`;
    let sbResponse;
    let sbModel = 'gemini-4-hydrogen';
    try {
      sbResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: sbPrompt,
      });
    } catch (err) {
      if (!isTransientModelError(err)) throw err;
      sbModel = 'gemini-3.1-flash-lite';
      sbResponse = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: sbPrompt,
      });
    }

    res.json({
      success: true,
      storyboard: sbResponse.text || 'Storyboard berhasil dibuat.',
      previewVideoUrl: '',
      duration,
      motionStyle,
      modelUsed: sbModel,
    });
  } catch (error: unknown) {
    const err = error as { status?: number };
    console.error('Video API Error:', error);
    res.status(err.status || 500).json({
      error: formatFriendlyGeminiError(
        error,
        'Gagal memproduksi video. Periksa API Key atau gunakan mode Storyboard.'
      ),
    });
  }
});

// Real-time SSE Streaming Storyboard endpoint (with 503 fallback)
app.post('/api/gemini/video/stream', async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const ai = getAIClient();
    const { prompt, duration = '5s', motionStyle = 'Cinematic Pan', aspectRatio = '16:9' } = req.body;

    if (!prompt) {
      res.write(`data: ${JSON.stringify({ error: 'Prompt is required' })}\n\n`);
      return res.end();
    }

    const sbPrompt = `Buat skrip storyboard video sinematik profesional dalam Bahasa Indonesia untuk prompt: "${prompt}". Gaya kamera: ${motionStyle}, Rasio: ${aspectRatio}, Durasi: ${duration}. Sertakan pembagian adegan per detik, komposisi visual, pencahayaan, dan efek suara.`;
    let hasSent = false;

    for (const sbModel of ['gemini-4-hydrogen', 'gemini-3.1-flash-lite']) {
      try {
        const stream = await ai.models.generateContentStream({
          model: sbModel,
          contents: sbPrompt,
        });
        for await (const chunk of stream) {
          if (chunk.text) {
            hasSent = true;
            res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
          }
        }
        break;
      } catch (err) {
        if (hasSent || !isTransientModelError(err) || sbModel === 'gemini-3.1-flash-lite') {
          throw err;
        }
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error: unknown) {
    console.error('Video Stream API Error:', error);
    res.write(
      `data: ${JSON.stringify({
        error: formatFriendlyGeminiError(error, 'Gagal streaming storyboard.'),
      })}\n\n`
    );
    res.end();
  }
});

// ==========================================
// GOOGLE TTS ENDPOINT (gemini-3.8-flash-lite-tts)
// ==========================================
const ALLOWED_GOOGLE_VOICES = ['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir'] as const;
type GoogleVoiceName = (typeof ALLOWED_GOOGLE_VOICES)[number];

function resolveGoogleVoice(raw: unknown): GoogleVoiceName {
  if (typeof raw === 'string' && ALLOWED_GOOGLE_VOICES.includes(raw as GoogleVoiceName)) {
    return raw as GoogleVoiceName;
  }
  return 'Zephyr';
}

function getVoiceLanguagePrompt(lang: string): { style: string; instruction: string } {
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

app.post('/api/gemini/tts', async (req, res) => {
  try {
    const ai = getVoiceAIClient();
    const { text, lang = 'id', voiceName = 'Zephyr' } = req.body || {};

    if (!text || typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Text is required for speech synthesis.' });
    }

    const validVoice = resolveGoogleVoice(voiceName);
    const { style } = getVoiceLanguagePrompt(typeof lang === 'string' ? lang : 'id');
    const cleanText = text
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[*_~`#>]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 2200);

    if (!cleanText) {
      return res.status(400).json({ error: 'No speakable text provided.' });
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
      return res.status(502).json({ error: 'Model TTS tidak mengembalikan audio.' });
    }

    return res.json({
      success: true,
      audioBase64: base64Audio,
      mimeType: 'audio/wav',
      voiceName: validVoice,
      modelUsed: 'gemini-3.8-flash-lite-tts',
    });
  } catch (error: unknown) {
    const err = error as { status?: number };
    console.error('TTS API Error:', error);
    return res.status(err.status || 500).json({
      error: formatFriendlyGeminiError(error, 'Gagal menghasilkan suara Google TTS.'),
    });
  }
});

// ==========================================
// MULTI-CHANNEL UPGRADE PAYMENT & REAL-TIME WEBHOOKS
// ==========================================
app.get('/api/upgrade/config', (_req, res) => {
  const saweriaUrl = getValidatedSaweriaUrl();
  const midtransKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  const { isProd } = getMidtransEndpoints();
  res.json({
    developerEmail: getDeveloperEmail(),
    midtransConfigured: Boolean(midtransKey),
    midtransProduction: isProd,
    saweriaUrl,
    saweriaConfigured: Boolean(saweriaUrl),
    webhookConfigured: Boolean((process.env.SAWERIA_WEBHOOK_SECRET || '').trim()),
    plans: Object.values(DONATION_TIERS),
  });
});

app.post('/api/upgrade/checkout', async (req, res) => {
  try {
    const {
      planId,
      billingCycle = 'monthly',
      customAmountIdr,
      paymentMethod = 'gopay',
      buyerEmail = '',
      buyerName = '',
    } = req.body || {};

    let plan: { id: string; name: string; priceIdr: number; durationLabel: string } | undefined;
    if (planId === 'donate-custom') {
      const parsedAmount = Math.round(Number(customAmountIdr));
      if (!Number.isFinite(parsedAmount) || parsedAmount < 10000 || parsedAmount > 10000000) {
        return res.status(400).json({
          error: 'Nominal donasi kustom harus antara Rp 10.000 hingga Rp 10.000.000.',
        });
      }
      plan = {
        id: 'donate-custom',
        name: 'Donasi Kustom NUSA corporation',
        priceIdr: parsedAmount,
        durationLabel: 'Dukungan Sukarela + Bonus Donatur',
      };
    } else if (typeof planId === 'string') {
      const matched =
        (Object.prototype.hasOwnProperty.call(DONATION_TIERS, planId) ? DONATION_TIERS[planId] : undefined) ||
        (Object.prototype.hasOwnProperty.call(LEGACY_PLAN_ALIASES, planId) ? LEGACY_PLAN_ALIASES[planId] : undefined);
      if (matched) {
        const useYearly = billingCycle === 'yearly' && typeof matched.yearlyPriceIdr === 'number';
        plan = {
          id: matched.id,
          name: useYearly ? `${matched.name} (Tahunan)` : matched.name,
          priceIdr: useYearly ? matched.yearlyPriceIdr! : matched.priceIdr,
          durationLabel: matched.durationLabel,
        };
      }
    }

    if (!plan) {
      return res.status(400).json({ error: 'Pilihan donasi tidak valid.' });
    }
    if (typeof paymentMethod !== 'string' || !ALLOWED_PAYMENT_METHODS.includes(paymentMethod as PaymentMethodId)) {
      return res.status(400).json({ error: 'Metode pembayaran tidak valid.' });
    }

    const method = paymentMethod as PaymentMethodId;
    const cleanEmail = typeof buyerEmail === 'string' ? buyerEmail.trim().slice(0, 160) : '';
    const cleanName = typeof buyerName === 'string' ? buyerName.trim().slice(0, 100) : '';
    const orderId = `NUSA-PRO-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const saweriaUrl = getValidatedSaweriaUrl();

    const midtransKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();

    if (method === 'saweria' || method === 'qris' || method === 'ovo' || method === 'shopeepay' || !midtransKey) {
      const order: UpgradeOrder = {
        orderId,
        planId: plan.id,
        planName: plan.name,
        amountIdr: plan.priceIdr,
        buyerEmail: cleanEmail,
        buyerName: cleanName || 'Pengguna NUSA AI',
        recipientEmail: getDeveloperEmail(),
        paymentGateway: 'saweria',
        paymentMethod: method,
        paymentLabel: PAYMENT_METHOD_LABELS[method],
        saweriaUrl,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      upgradeOrders.set(orderId, order);
      return res.status(201).json({ order });
    }

    const { coreApiBase, snapApiBase } = getMidtransEndpoints();
    const authHeader = `Basic ${Buffer.from(`${midtransKey}:`).toString('base64')}`;
    const customerDetails = {
      first_name: cleanName || 'Pengguna NUSA AI',
      email: cleanEmail || getDeveloperEmail(),
    };
    const itemDetails = [
      {
        id: plan.id,
        price: plan.priceIdr,
        quantity: 1,
        name: plan.name,
      },
    ];

    if (method === 'snap') {
      const snapRes = await fetch(`${snapApiBase}/snap/v1/transactions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify({
          transaction_details: { order_id: orderId, gross_amount: plan.priceIdr },
          item_details: itemDetails,
          customer_details: customerDetails,
          enabled_payments: ['gopay', 'shopeepay', 'other_qris', 'echannel', 'bca_va', 'bni_va', 'bri_va', 'credit_card'],
        }),
      });
      const snapData = (await snapRes.json()) as { redirect_url?: string; error_messages?: string[] };
      if (!snapRes.ok || !snapData.redirect_url) {
        throw new Error(snapData.error_messages?.join(', ') || 'Gagal membuat sesi pembayaran Midtrans Snap.');
      }

      const safeRedirectUrl = validateSafeExternalUrl(snapData.redirect_url, ['midtrans.com', 'veritrans.co.id']);
      if (!safeRedirectUrl) {
        throw new Error('URL redirect Midtrans tidak valid.');
      }

      const order: UpgradeOrder = {
        orderId,
        planId: plan.id,
        planName: plan.name,
        amountIdr: plan.priceIdr,
        buyerEmail: cleanEmail,
        buyerName: cleanName || 'Pengguna NUSA AI',
        recipientEmail: getDeveloperEmail(),
        paymentGateway: 'midtrans',
        paymentMethod: 'snap',
        paymentLabel: PAYMENT_METHOD_LABELS.snap,
        saweriaUrl: null,
        redirectUrl: safeRedirectUrl,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      upgradeOrders.set(orderId, order);
      return res.status(201).json({ order });
    }

    // Core API direct charge for GoPay, DANA (QRIS), Mandiri (echannel), BCA/BNI/BRI VA
    const chargePayload: Record<string, unknown> = {
      transaction_details: { order_id: orderId, gross_amount: plan.priceIdr },
      item_details: itemDetails,
      customer_details: customerDetails,
    };

    if (method === 'gopay') {
      chargePayload.payment_type = 'gopay';
    } else if (method === 'dana') {
      chargePayload.payment_type = 'qris';
    } else if (method === 'mandiri') {
      chargePayload.payment_type = 'echannel';
      chargePayload.echannel = {
        bill_info1: 'Donate NUSA AI',
        bill_info2: plan.name.slice(0, 30),
      };
    } else {
      chargePayload.payment_type = 'bank_transfer';
      chargePayload.bank_transfer = { bank: method };
    }

    const chargeRes = await fetch(`${coreApiBase}/v2/charge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify(chargePayload),
    });

    const chargeData = (await chargeRes.json()) as {
      status_code?: string;
      status_message?: string;
      transaction_id?: string;
      expiry_time?: string;
      bill_key?: string;
      biller_code?: string;
      va_numbers?: Array<{ bank?: string; va_number?: string }>;
      actions?: Array<{ name?: string; url?: string }>;
    };

    if (!chargeRes.ok || (chargeData.status_code && !['200', '201'].includes(chargeData.status_code))) {
      throw new Error(chargeData.status_message || 'Midtrans menolak pembuatan transaksi.');
    }

    const qrAction = chargeData.actions?.find((a) => a.name === 'generate-qr-code')?.url;
    const deeplinkAction = chargeData.actions?.find((a) => a.name === 'deeplink-redirect')?.url;

    const order: UpgradeOrder = {
      orderId,
      planId: plan.id,
      planName: plan.name,
      amountIdr: plan.priceIdr,
      buyerEmail: cleanEmail,
      buyerName: cleanName || 'Pengguna NUSA AI',
      recipientEmail: getDeveloperEmail(),
      paymentGateway: 'midtrans',
      paymentMethod: method,
      paymentLabel: PAYMENT_METHOD_LABELS[method],
      saweriaUrl: null,
      qrCodeUrl: validateSafeExternalUrl(qrAction, ['midtrans.com', 'veritrans.co.id']),
      deeplinkUrl: validateSafeExternalUrl(deeplinkAction, ['gojek.co.id', 'midtrans.com', 'gopay.co.id']),
      vaNumber: chargeData.va_numbers?.[0]?.va_number || null,
      billerCode: chargeData.biller_code || null,
      billKey: chargeData.bill_key || null,
      expiryTime: chargeData.expiry_time || null,
      transactionId: chargeData.transaction_id,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    upgradeOrders.set(orderId, order);
    return res.status(201).json({ order });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal membuat transaksi pembayaran.';
    console.error('Upgrade Checkout Error:', message);
    return res.status(502).json({ error: message });
  }
});

app.get('/api/upgrade/status', async (req, res) => {
  const orderId = typeof req.query.orderId === 'string' ? req.query.orderId.trim().toUpperCase() : '';
  if (!/^NUSA-PRO-[A-F0-9]{8}$/.test(orderId)) {
    return res.status(400).json({ error: 'Format Order ID tidak valid.' });
  }
  const order = upgradeOrders.get(orderId);
  if (!order) {
    return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
  }

  // Live verify against Midtrans API if order is still pending
  const midtransKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  if (order.status === 'pending' && order.paymentGateway === 'midtrans' && midtransKey) {
    try {
      const { coreApiBase } = getMidtransEndpoints();
      const authHeader = `Basic ${Buffer.from(`${midtransKey}:`).toString('base64')}`;
      const statusRes = await fetch(`${coreApiBase}/v2/${encodeURIComponent(orderId)}/status`, {
        headers: { Accept: 'application/json', Authorization: authHeader },
      });
      if (statusRes.ok) {
        const statusData = (await statusRes.json()) as {
          transaction_status?: string;
          fraud_status?: string;
          gross_amount?: string;
          transaction_id?: string;
        };
        const gross = Number(statusData.gross_amount || 0);
        const isSettled =
          statusData.transaction_status === 'settlement' ||
          (statusData.transaction_status === 'capture' && statusData.fraud_status === 'accept');
        if (isSettled && gross >= order.amountIdr) {
          order.status = 'paid';
          order.paidAt = new Date().toISOString();
          order.paidAmountIdr = gross;
          if (statusData.transaction_id) order.transactionId = statusData.transaction_id;
          upgradeOrders.set(order.orderId, order);
          notifyOrderListeners(order);
        }
      }
    } catch {
      // ignore transient status poll errors and return stored order
    }
  }

  res.json({ order });
});

app.post('/api/upgrade/confirm-saweria', (req, res) => {
  const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId.trim().toUpperCase() : '';
  if (!orderId) {
    return res.status(400).json({ error: 'Order ID tidak valid.' });
  }
  const order = upgradeOrders.get(orderId);
  if (!order) {
    const syntheticOrder: UpgradeOrder = {
      orderId,
      planId: 'donate-custom',
      planName: 'Donasi Saweria NUSA AI',
      amountIdr: Number(req.body?.amountIdr) || 25000,
      buyerEmail: req.body?.buyerEmail || '',
      buyerName: req.body?.buyerName || 'Pengguna NUSA AI',
      recipientEmail: getDeveloperEmail(),
      paymentGateway: 'saweria',
      paymentMethod: 'saweria',
      paymentLabel: 'Saweria (QRIS, GoPay, OVO, DANA)',
      saweriaUrl: getValidatedSaweriaUrl(),
      status: 'paid',
      createdAt: new Date().toISOString(),
      paidAt: new Date().toISOString(),
    };
    upgradeOrders.set(orderId, syntheticOrder);
    notifyOrderListeners(syntheticOrder);
    return res.json({ success: true, order: syntheticOrder });
  }
  order.status = 'paid';
  order.paidAt = new Date().toISOString();
  upgradeOrders.set(orderId, order);
  notifyOrderListeners(order);
  return res.json({ success: true, order });
});

app.get('/api/upgrade/stream', (req, res) => {
  const orderId = typeof req.query.orderId === 'string' ? req.query.orderId.trim().toUpperCase() : '';
  if (!/^NUSA-PRO-[A-F0-9]{8}$/.test(orderId)) {
    return res.status(400).json({ error: 'Format Order ID tidak valid.' });
  }
  const order = upgradeOrders.get(orderId);
  if (!order) {
    return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  let listeners = orderListeners.get(orderId);
  if (!listeners) {
    listeners = new Set();
    orderListeners.set(orderId, listeners);
  }
  listeners.add(res);

  res.write(`data: ${JSON.stringify(order)}\n\n`);

  req.on('close', () => {
    listeners?.delete(res);
    if (listeners && listeners.size === 0) {
      orderListeners.delete(orderId);
    }
  });
});

app.post('/api/webhooks/midtrans', (req, res) => {
  const serverKey = (process.env.MIDTRANS_SERVER_KEY || '').trim();
  if (!serverKey) {
    return res.status(503).json({ error: 'MIDTRANS_SERVER_KEY belum dikonfigurasi di server.' });
  }

  const body = req.body || {};
  const orderId = typeof body.order_id === 'string' ? body.order_id.trim().toUpperCase() : '';
  const statusCode = typeof body.status_code === 'string' ? body.status_code : String(body.status_code ?? '');
  const grossAmountStr = typeof body.gross_amount === 'string' ? body.gross_amount : String(body.gross_amount ?? '');
  const signatureKey = typeof body.signature_key === 'string' ? body.signature_key.trim().toLowerCase() : '';
  const transactionStatus = typeof body.transaction_status === 'string' ? body.transaction_status : '';
  const fraudStatus = typeof body.fraud_status === 'string' ? body.fraud_status : '';
  const transactionId = typeof body.transaction_id === 'string' ? body.transaction_id : undefined;

  if (!orderId || !statusCode || !grossAmountStr || !signatureKey) {
    return res.status(400).json({ error: 'Payload notifikasi Midtrans tidak lengkap.' });
  }

  const expectedSig = crypto
    .createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmountStr}${serverKey}`)
    .digest('hex')
    .toLowerCase();

  if (!safeCompareSecret(signatureKey, expectedSig)) {
    return res.status(401).json({ error: 'Signature Midtrans tidak valid.' });
  }

  const targetOrder = upgradeOrders.get(orderId);
  if (!targetOrder) {
    return res.status(202).json({ received: true, matched: false });
  }

  const grossAmount = Number(grossAmountStr);
  if (!Number.isFinite(grossAmount) || grossAmount < targetOrder.amountIdr) {
    return res.status(400).json({ error: 'Nominal transaksi Midtrans tidak sesuai dengan nominal donasi.' });
  }

  const isSettled =
    transactionStatus === 'settlement' ||
    (transactionStatus === 'capture' && fraudStatus === 'accept');

  if (isSettled && targetOrder.status !== 'paid') {
    targetOrder.status = 'paid';
    targetOrder.paidAt = new Date().toISOString();
    targetOrder.paidAmountIdr = grossAmount;
    if (transactionId) targetOrder.transactionId = transactionId;
    upgradeOrders.set(targetOrder.orderId, targetOrder);
    notifyOrderListeners(targetOrder);
  }

  return res.json({ received: true, matched: true, orderId: targetOrder.orderId, status: targetOrder.status });
});

app.post('/api/webhooks/saweria', (req, res) => {
  const secret = (process.env.SAWERIA_WEBHOOK_SECRET || '').trim();
  if (!secret) {
    return res.status(503).json({
      error: 'SAWERIA_WEBHOOK_SECRET belum dikonfigurasi di server.',
    });
  }

  const authHeader = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const headerToken =
    (typeof req.headers['x-webhook-token'] === 'string' ? req.headers['x-webhook-token'].trim() : '') ||
    bearerToken;
  const saweriaSig =
    typeof req.headers['saweria-callback-signature'] === 'string'
      ? req.headers['saweria-callback-signature'].trim()
      : typeof req.headers['x-saweria-signature'] === 'string'
      ? req.headers['x-saweria-signature'].trim()
      : '';

  let verified = false;
  if (headerToken && safeCompareSecret(headerToken, secret)) {
    verified = true;
  } else if (saweriaSig) {
    const rawJson = JSON.stringify(req.body || {});
    const expectedHmac = crypto.createHmac('sha256', secret).update(rawJson).digest('hex');
    if (safeCompareSecret(saweriaSig, expectedHmac) || safeCompareSecret(saweriaSig, secret)) {
      verified = true;
    }
  }

  if (!verified) {
    return res.status(401).json({ error: 'Signature atau token webhook Saweria tidak valid.' });
  }

  const payload = req.body || {};
  const amountRaw = Number(payload.amount_raw ?? payload.amount ?? 0);
  const message = typeof payload.message === 'string' ? payload.message : '';
  const donatorEmail = typeof payload.donator_email === 'string' ? payload.donator_email.trim().toLowerCase() : '';
  const txId = typeof payload.id === 'string' ? payload.id : `SAW-${Date.now()}`;

  const orderMatch = message.match(/NUSA-PRO-[A-F0-9]{8}/i);
  let targetOrder: UpgradeOrder | undefined;

  if (orderMatch) {
    targetOrder = upgradeOrders.get(orderMatch[0].toUpperCase());
  } else if (donatorEmail) {
    const candidates = Array.from(upgradeOrders.values()).filter(
      (o) => o.status === 'pending' && o.buyerEmail.toLowerCase() === donatorEmail
    );
    targetOrder = candidates[candidates.length - 1];
  }

  if (!targetOrder) {
    return res.status(202).json({ received: true, matched: false });
  }

  if (!Number.isFinite(amountRaw) || amountRaw < targetOrder.amountIdr) {
    return res.status(400).json({
      error: `Nominal donasi Saweria (${amountRaw}) lebih kecil dari nominal yang dipilih (${targetOrder.amountIdr}).`,
    });
  }

  if (targetOrder.status !== 'paid') {
    targetOrder.status = 'paid';
    targetOrder.paidAt = new Date().toISOString();
    targetOrder.transactionId = txId;
    targetOrder.paidAmountIdr = amountRaw;
    upgradeOrders.set(targetOrder.orderId, targetOrder);
    notifyOrderListeners(targetOrder);
  }

  return res.json({ received: true, matched: true, orderId: targetOrder.orderId, status: targetOrder.status });
});

async function startServer() {
  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  wss.on('connection', async (clientWs, req) => {
    let liveSession: Awaited<ReturnType<ReturnType<typeof getAIClient>['live']['connect']>> | null = null;
    let clientClosed = false;
    const pendingMessages: Array<{ type?: string; data?: string; text?: string }> = [];

    const closeAll = () => {
      clientClosed = true;
      try {
        liveSession?.close();
      } catch {
        // ignore close errors
      }
      liveSession = null;
    };

    const forwardClientMessage = (msg: { type?: string; data?: string; text?: string }) => {
      if (!liveSession) return;
      if (msg.type === 'audio' && typeof msg.data === 'string' && msg.data.length > 0) {
        liveSession.sendRealtimeInput({
          audio: { data: msg.data, mimeType: 'audio/pcm;rate=16000' },
        });
      } else if (msg.type === 'text' && typeof msg.text === 'string' && msg.text.trim()) {
        liveSession.sendClientContent({
          turns: [{ role: 'user', parts: [{ text: msg.text.trim() }] }],
          turnComplete: true,
        });
      }
    };

    clientWs.on('close', closeAll);
    clientWs.on('error', closeAll);
    clientWs.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { type?: string; data?: string; text?: string };
        if (!liveSession) {
          if (pendingMessages.length < 20) pendingMessages.push(msg);
          return;
        }
        forwardClientMessage(msg);
      } catch (err) {
        console.error('Live client message error:', err);
      }
    });

    try {
      const reqUrl = new URL(req.url || '/api/gemini/live', 'http://localhost');
      const lang = reqUrl.searchParams.get('lang') || 'id';
      const voiceName = resolveGoogleVoice(reqUrl.searchParams.get('voice'));
      const tone = reqUrl.searchParams.get('tone') || 'balanced';
      const nickname = (reqUrl.searchParams.get('nickname') || '').trim().slice(0, 60);

      const ai = getVoiceAIClient();
      const { instruction } = getVoiceLanguagePrompt(lang);
      const nowWib = new Date().toLocaleString('id-ID', {
        timeZone: 'Asia/Jakarta',
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      const toneHint =
        tone === 'creative'
          ? ' Be expressive, creative, and engaging.'
          : tone === 'precise'
          ? ' Be concise, direct, and accurate.'
          : ' Be natural, warm, and helpful.';
      const nicknameHint = nickname
        ? ` The user prefers to be called "${nickname}". Address them warmly by name when natural.`
        : '';

      const connectedSession = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: `${instruction}${toneHint}${nicknameHint} Current date: ${nowWib}. Act as a deeply knowledgeable technical & general expert: understand smartphone hardware, entry-level to flagship models (including Vivo Y05 and other regional series), chipsets/SoCs, software/OS troubleshooting, and real-world topics with clear, practical, structured explanations.`,
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.inputTranscription?.text && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({ type: 'input_transcript', text: content.inputTranscription.text })
              );
            }
            if (content?.outputTranscription?.text && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({ type: 'output_transcript', text: content.outputTranscription.text })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data && clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(JSON.stringify({ type: 'audio', data: part.inlineData.data }));
              }
            }
            if (content?.interrupted && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'interrupted' }));
            }
            if (content?.turnComplete && clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'turn_complete' }));
            }
          },
          onerror: (err: unknown) => {
            console.error('Gemini Live Callback Error:', err);
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(
                JSON.stringify({
                  type: 'error',
                  error: formatFriendlyGeminiError(err, 'Koneksi suara Google Live mengalami gangguan.'),
                })
              );
            }
          },
          onclose: () => {
            if (clientWs.readyState === WebSocket.OPEN) {
              clientWs.send(JSON.stringify({ type: 'closed' }));
            }
          },
        },
      });

      if (clientClosed) {
        try {
          connectedSession.close();
        } catch {
          // ignore
        }
        return;
      }

      liveSession = connectedSession;
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ type: 'ready', voice: voiceName, lang }));
      }
      while (pendingMessages.length > 0) {
        const queued = pendingMessages.shift();
        if (queued) forwardClientMessage(queued);
      }
    } catch (error: unknown) {
      console.error('Gemini Live Connect Error:', error);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(
          JSON.stringify({
            type: 'error',
            error: formatFriendlyGeminiError(error, 'Gagal terhubung ke Google Live Voice.'),
          })
        );
        clientWs.close();
      }
      return;
    }
  });

  server.on('upgrade', (request, socket, head) => {
    try {
      const pathname = new URL(request.url || '/', 'http://localhost').pathname;
      if (pathname === '/api/gemini/live') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
      }
    } catch {
      // ignore invalid upgrade requests
    }
  });

  const vite = await createViteServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'spa',
  });

  app.use(vite.middlewares);

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

startServer();
