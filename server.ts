import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import { Modality, type LiveServerMessage } from '@google/genai';
import { createApiApp } from './server/app';
import {
  formatFriendlyGeminiError,
  getAIClient,
  getVoiceAIClient,
  getVoiceLanguagePrompt,
  resolveGoogleVoice,
} from './server/core';

async function startServer() {
  const app = createApiApp();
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

  const distDir = path.resolve(process.cwd(), 'dist');
  const distIndex = path.join(distDir, 'index.html');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distIndex);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(distIndex);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${port}`);
  });
}

startServer();
