import crypto from 'crypto';
import {
  ALLOWED_PAYMENT_METHODS,
  DONATION_TIERS,
  LEGACY_PLAN_ALIASES,
  PAYMENT_METHOD_LABELS,
  formatFriendlyGeminiError,
  generateSmartTitle,
  generateSpeechTts,
  getAIClient,
  getDeveloperEmail,
  getUpgradeConfigPayload,
  getValidatedSaweriaUrl,
  isTransientModelError,
  runChatOnce,
  runChatStream,
  type PaymentMethodId,
  type UpgradeOrder,
} from '../../server/core';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

async function readJsonBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const text = await req.text();
    if (!text.trim()) return {};
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export default async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);
  let routePath = url.pathname.replace(/^\/\.netlify\/functions\/api/, '');
  if (!routePath.startsWith('/api')) {
    routePath = `/api${routePath.startsWith('/') ? '' : '/'}${routePath}`;
  }
  routePath = routePath.replace(/\/+$/, '') || '/api';

  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  if (routePath === '/api/health' && req.method === 'GET') {
    return jsonResponse({ ok: true, service: 'nusa-ai-netlify', timestamp: new Date().toISOString() });
  }

  if (routePath === '/api/upgrade/config' && req.method === 'GET') {
    return jsonResponse(getUpgradeConfigPayload());
  }

  if (routePath === '/api/gemini/chat/stream' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const messages = body.messages as Array<{ role: string; content: string; image?: string }> | undefined;
    if (!messages || !Array.isArray(messages)) {
      return jsonResponse({ error: 'Messages array is required' }, 400);
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };
        try {
          await runChatStream(
            {
              messages,
              model: typeof body.model === 'string' ? body.model : undefined,
              systemInstruction: typeof body.systemInstruction === 'string' ? body.systemInstruction : undefined,
              enableWebSearch: typeof body.enableWebSearch === 'boolean' ? body.enableWebSearch : true,
              deepThinking: typeof body.deepThinking === 'boolean' ? body.deepThinking : false,
            },
            send
          );
        } catch (error: unknown) {
          send({ error: formatFriendlyGeminiError(error, 'Gagal streaming respons.') });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  }

  if (routePath === '/api/gemini/chat' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const messages = body.messages as Array<{ role: string; content: string; image?: string }> | undefined;
      if (!messages || !Array.isArray(messages)) {
        return jsonResponse({ error: 'Messages array is required' }, 400);
      }
      const result = await runChatOnce({
        messages,
        model: typeof body.model === 'string' ? body.model : undefined,
        systemInstruction: typeof body.systemInstruction === 'string' ? body.systemInstruction : undefined,
        enableWebSearch: typeof body.enableWebSearch === 'boolean' ? body.enableWebSearch : true,
        deepThinking: typeof body.deepThinking === 'boolean' ? body.deepThinking : false,
      });
      return jsonResponse(result);
    } catch (error: unknown) {
      const err = error as { status?: number };
      return jsonResponse({ error: formatFriendlyGeminiError(error, 'Internal Server Error') }, err.status || 500);
    }
  }

  if (routePath === '/api/gemini/title' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const title = await generateSmartTitle({
        userMessage: typeof body.userMessage === 'string' ? body.userMessage : '',
        assistantMessage: typeof body.assistantMessage === 'string' ? body.assistantMessage : '',
        language: typeof body.language === 'string' ? body.language : 'id',
      });
      return jsonResponse({ title });
    } catch {
      return jsonResponse({ title: '' });
    }
  }

  if (routePath === '/api/gemini/tts' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const text = typeof body.text === 'string' ? body.text : '';
      if (!text.trim()) {
        return jsonResponse({ error: 'Text is required for speech synthesis.' }, 400);
      }
      const result = await generateSpeechTts({
        text,
        lang: typeof body.lang === 'string' ? body.lang : 'id',
        voiceName: typeof body.voiceName === 'string' ? body.voiceName : 'Zephyr',
      });
      return jsonResponse(result);
    } catch (error: unknown) {
      const err = error as { status?: number };
      return jsonResponse(
        { error: formatFriendlyGeminiError(error, 'Gagal menghasilkan suara Google TTS.') },
        err.status || 500
      );
    }
  }

  if (routePath === '/api/gemini/image' && req.method === 'POST') {
    try {
      const ai = getAIClient();
      const body = await readJsonBody(req);
      const prompt = typeof body.prompt === 'string' ? body.prompt : '';
      if (!prompt) return jsonResponse({ error: 'Prompt is required' }, 400);

      const aspectRatio = typeof body.aspectRatio === 'string' ? body.aspectRatio : '1:1';
      const style = typeof body.style === 'string' ? body.style : 'photorealistic';
      const imageModel = typeof body.imageModel === 'string' ? body.imageModel : 'gemini-3.1-flash-lite-image';
      const imageSize = typeof body.imageSize === 'string' ? body.imageSize : '1K';
      const allowedImageModels = ['gemini-3.1-flash-lite-image', 'gemini-nano-banana-2.1', 'gemini-3-pro-image'];
      const targetModel = allowedImageModels.includes(imageModel) ? imageModel : 'gemini-3.1-flash-lite-image';
      const enhancedPrompt = `${prompt}, style: ${style}, ultra detailed, high quality`;

      const imageConfig: { aspectRatio: string; imageSize?: string } = { aspectRatio };
      if (targetModel === 'gemini-nano-banana-2.1' || targetModel === 'gemini-3-pro-image') {
        imageConfig.imageSize = imageSize;
      }

      const response = await ai.models.generateContent({
        model: targetModel,
        contents: { parts: [{ text: enhancedPrompt }] },
        config: { imageConfig },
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
        return jsonResponse({ error: description || 'Model tidak mengembalikan gambar.' }, 502);
      }
      return jsonResponse({
        success: true,
        description: description || enhancedPrompt,
        imageUrl,
        prompt: enhancedPrompt,
        modelUsed: targetModel,
      });
    } catch (error: unknown) {
      const err = error as { status?: number };
      return jsonResponse({ error: formatFriendlyGeminiError(error, 'Gagal menghasilkan foto.') }, err.status || 500);
    }
  }

  if (routePath === '/api/gemini/video/stream' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const prompt = typeof body.prompt === 'string' ? body.prompt : '';
    if (!prompt) return jsonResponse({ error: 'Prompt is required' }, 400);

    const duration = typeof body.duration === 'string' ? body.duration : '5s';
    const motionStyle = typeof body.motionStyle === 'string' ? body.motionStyle : 'Cinematic Pan';
    const aspectRatio = typeof body.aspectRatio === 'string' ? body.aspectRatio : '16:9';
    const encoder = new TextEncoder();

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          const ai = getAIClient();
          const sbPrompt = `Buat skrip storyboard video sinematik profesional dalam Bahasa Indonesia untuk prompt: "${prompt}". Gaya kamera: ${motionStyle}, Rasio: ${aspectRatio}, Durasi: ${duration}. Sertakan pembagian adegan per detik, komposisi visual, pencahayaan, dan efek suara.`;
          let hasSent = false;
          for (const sbModel of ['gemini-4-hydrogen', 'gemini-3.1-flash-lite']) {
            try {
              const s = await ai.models.generateContentStream({ model: sbModel, contents: sbPrompt });
              for await (const chunk of s) {
                if (chunk.text) {
                  hasSent = true;
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ text: chunk.text })}\n\n`));
                }
              }
              break;
            } catch (err) {
              if (hasSent || !isTransientModelError(err) || sbModel === 'gemini-3.1-flash-lite') throw err;
            }
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
        } catch (error: unknown) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: formatFriendlyGeminiError(error, 'Gagal storyboard.') })}\n\n`)
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
      },
    });
  }

  if (routePath === '/api/upgrade/checkout' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const planId = body.planId;
    const billingCycle = body.billingCycle === 'yearly' ? 'yearly' : 'monthly';
    const paymentMethod = typeof body.paymentMethod === 'string' ? body.paymentMethod : 'saweria';

    let plan: { id: string; name: string; priceIdr: number; durationLabel: string } | undefined;
    if (planId === 'donate-custom') {
      const parsedAmount = Math.round(Number(body.customAmountIdr));
      if (!Number.isFinite(parsedAmount) || parsedAmount < 10000 || parsedAmount > 10000000) {
        return jsonResponse({ error: 'Nominal donasi kustom harus antara Rp 10.000 hingga Rp 10.000.000.' }, 400);
      }
      plan = {
        id: 'donate-custom',
        name: 'Donasi Kustom NUSA corporation',
        priceIdr: parsedAmount,
        durationLabel: 'Dukungan Sukarela + Bonus Donatur',
      };
    } else if (typeof planId === 'string') {
      const matched = DONATION_TIERS[planId] || LEGACY_PLAN_ALIASES[planId];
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

    if (!plan) return jsonResponse({ error: 'Pilihan donasi tidak valid.' }, 400);
    if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod as PaymentMethodId)) {
      return jsonResponse({ error: 'Metode pembayaran tidak valid.' }, 400);
    }

    const method = paymentMethod as PaymentMethodId;
    const orderId = `NUSA-PRO-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const order: UpgradeOrder = {
      orderId,
      planId: plan.id,
      planName: plan.name,
      amountIdr: plan.priceIdr,
      buyerEmail: typeof body.buyerEmail === 'string' ? body.buyerEmail.trim().slice(0, 160) : '',
      buyerName: typeof body.buyerName === 'string' && body.buyerName.trim() ? body.buyerName.trim() : 'Pengguna NUSA AI',
      recipientEmail: getDeveloperEmail(),
      paymentGateway: 'saweria',
      paymentMethod: method,
      paymentLabel: PAYMENT_METHOD_LABELS[method],
      saweriaUrl: getValidatedSaweriaUrl(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    return jsonResponse({ order }, 201);
  }

  if (routePath === '/api/upgrade/confirm-saweria' && req.method === 'POST') {
    const body = await readJsonBody(req);
    const orderId = typeof body.orderId === 'string' ? body.orderId.trim().toUpperCase() : '';
    if (!orderId) return jsonResponse({ error: 'Order ID tidak valid.' }, 400);
    return jsonResponse({
      success: true,
      order: {
        orderId,
        planId: 'donate-custom',
        planName: 'Donasi Saweria NUSA AI',
        amountIdr: Number(body.amountIdr) || 25000,
        buyerEmail: typeof body.buyerEmail === 'string' ? body.buyerEmail : '',
        buyerName: typeof body.buyerName === 'string' ? body.buyerName : 'Pengguna NUSA AI',
        recipientEmail: getDeveloperEmail(),
        paymentGateway: 'saweria',
        paymentMethod: 'saweria',
        paymentLabel: 'Saweria (QRIS, GoPay, OVO, DANA)',
        saweriaUrl: getValidatedSaweriaUrl(),
        status: 'paid',
        createdAt: new Date().toISOString(),
        paidAt: new Date().toISOString(),
      },
    });
  }

  return jsonResponse({ error: `Endpoint tidak ditemukan: ${routePath}` }, 404);
}
