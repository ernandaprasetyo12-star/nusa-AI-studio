import express from 'express';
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
  getMidtransEndpoints,
  getUpgradeConfigPayload,
  getValidatedSaweriaUrl,
  isTransientModelError,
  runChatOnce,
  runChatStream,
  safeCompareSecret,
  validateSafeExternalUrl,
  type PaymentMethodId,
  type UpgradeOrder,
} from './core';

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  const upgradeOrders = new Map<string, UpgradeOrder>();
  const orderListeners = new Map<string, Set<express.Response>>();

  function notifyOrderListeners(order: UpgradeOrder) {
    const listeners = orderListeners.get(order.orderId);
    if (!listeners) return;
    const payload = `data: ${JSON.stringify(order)}\n\n`;
    for (const clientRes of listeners) {
      clientRes.write(payload);
    }
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'nusa-ai', timestamp: new Date().toISOString() });
  });

  // Real-time SSE Streaming Chat API endpoint
  app.post('/api/gemini/chat/stream', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    try {
      const { messages, model, systemInstruction, enableWebSearch, deepThinking } = req.body || {};
      await runChatStream(
        { messages, model, systemInstruction, enableWebSearch, deepThinking },
        (payload) => {
          res.write(`data: ${JSON.stringify(payload)}\n\n`);
        }
      );
      res.end();
    } catch (error: unknown) {
      console.error('Chat Stream API Error:', error);
      const friendlyMsg = formatFriendlyGeminiError(error, 'Gagal streaming respons.');
      res.write(`data: ${JSON.stringify({ error: friendlyMsg })}\n\n`);
      res.end();
    }
  });

  // Standard Chat API endpoint
  app.post('/api/gemini/chat', async (req, res) => {
    try {
      const { messages, model, systemInstruction, enableWebSearch, deepThinking } = req.body || {};
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: 'Messages array is required' });
      }
      const result = await runChatOnce({ messages, model, systemInstruction, enableWebSearch, deepThinking });
      res.json(result);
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
      const { userMessage = '', assistantMessage = '', language = 'id' } = (req.body || {}) as {
        userMessage?: string;
        assistantMessage?: string;
        language?: string;
      };
      const title = await generateSmartTitle({ userMessage, assistantMessage, language });
      return res.json({ title });
    } catch (error) {
      console.error('Title API Error:', error);
      return res.json({ title: '' });
    }
  });

  // Image Generation API endpoint
  app.post('/api/gemini/image', async (req, res) => {
    try {
      const ai = getAIClient();
      const {
        prompt,
        aspectRatio = '1:1',
        style = 'photorealistic',
        imageModel = 'gemini-3.1-flash-lite-image',
        imageSize = '1K',
      } = req.body || {};

      if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
      }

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
        return res.status(502).json({
          error:
            description || 'Model tidak mengembalikan gambar. Pastikan API Key di Secrets mendukung model gambar.',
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

  // Video Generation / Real-Time Storyboard API endpoint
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
      } = req.body || {};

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

      const sbPrompt = `Buat skrip storyboard video sinematik profesional dalam Bahasa Indonesia untuk prompt: "${prompt}". Gaya kamera: ${motionStyle}, Rasio: ${aspectRatio}, Durasi: ${duration}. Sertakan pembagian adegan per detik, pencahayaan, dan audio.`;
      let sbResponse;
      let sbModel = 'gemini-4-hydrogen';
      try {
        sbResponse = await ai.models.generateContent({ model: 'gemini-4-hydrogen', contents: sbPrompt });
      } catch (err) {
        if (!isTransientModelError(err)) throw err;
        sbModel = 'gemini-3.1-flash-lite';
        sbResponse = await ai.models.generateContent({ model: 'gemini-3.1-flash-lite', contents: sbPrompt });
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

  // Real-time SSE Streaming Storyboard endpoint
  app.post('/api/gemini/video/stream', async (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      const ai = getAIClient();
      const { prompt, duration = '5s', motionStyle = 'Cinematic Pan', aspectRatio = '16:9' } = req.body || {};

      if (!prompt) {
        res.write(`data: ${JSON.stringify({ error: 'Prompt is required' })}\n\n`);
        return res.end();
      }

      const sbPrompt = `Buat skrip storyboard video sinematik profesional dalam Bahasa Indonesia untuk prompt: "${prompt}". Gaya kamera: ${motionStyle}, Rasio: ${aspectRatio}, Durasi: ${duration}. Sertakan pembagian adegan per detik, komposisi visual, pencahayaan, dan efek suara.`;
      let hasSent = false;

      for (const sbModel of ['gemini-4-hydrogen', 'gemini-3.1-flash-lite']) {
        try {
          const stream = await ai.models.generateContentStream({ model: sbModel, contents: sbPrompt });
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
        `data: ${JSON.stringify({ error: formatFriendlyGeminiError(error, 'Gagal streaming storyboard.') })}\n\n`
      );
      res.end();
    }
  });

  // Google TTS Endpoint
  app.post('/api/gemini/tts', async (req, res) => {
    try {
      const { text, lang = 'id', voiceName = 'Zephyr' } = req.body || {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Text is required for speech synthesis.' });
      }
      const result = await generateSpeechTts({ text, lang, voiceName });
      return res.json(result);
    } catch (error: unknown) {
      const err = error as { status?: number };
      console.error('TTS API Error:', error);
      return res.status(err.status || 500).json({
        error: formatFriendlyGeminiError(error, 'Gagal menghasilkan suara Google TTS.'),
      });
    }
  });

  // Upgrade Payment Config & Checkout Endpoints
  app.get('/api/upgrade/config', (_req, res) => {
    res.json(getUpgradeConfigPayload());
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
        // ignore transient status poll errors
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

  return app;
}
