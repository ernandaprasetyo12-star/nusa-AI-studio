import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';

const CAPTCHA_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateCaptchaCode(length = 5): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    const idx = Math.floor(Math.random() * CAPTCHA_CHARS.length);
    code += CAPTCHA_CHARS[idx];
  }
  return code;
}

export interface NusaCaptchaChallengeProps {
  verified: boolean;
  onVerifyChange: (verified: boolean) => void;
  errorHighlight?: boolean;
  resetSignal?: number;
}

export const NusaCaptchaChallenge: React.FC<NusaCaptchaChallengeProps> = ({
  verified,
  onVerifyChange,
  errorHighlight = false,
  resetSignal = 0,
}) => {
  const [code, setCode] = useState<string>(() => generateCaptchaCode(5));
  const [inputValue, setInputValue] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [canvasFailed, setCanvasFailed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const regenerate = () => {
    setCode(generateCaptchaCode(5));
    setInputValue('');
    setErrorMsg('');
    onVerifyChange(false);
  };

  useEffect(() => {
    if (resetSignal > 0) {
      regenerate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        setCanvasFailed(true);
        return;
      }
      setCanvasFailed(false);
      const w = canvas.width;
      const h = canvas.height;

      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, '#181a24');
      bgGrad.addColorStop(0.5, '#1f2333');
      bgGrad.addColorStop(1, '#161822');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle interference lines
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(99, 102, 241, 0.35)' : 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(Math.random() * w, Math.random() * h);
        ctx.bezierCurveTo(
          Math.random() * w,
          Math.random() * h,
          Math.random() * w,
          Math.random() * h,
          Math.random() * w,
          Math.random() * h
        );
        ctx.stroke();
      }

      // Noise dots
      for (let i = 0; i < 36; i++) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.beginPath();
        ctx.arc(Math.random() * w, Math.random() * h, 1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw each character with slight rotation and vertical offset
      const charSpacing = w / (code.length + 1);
      for (let i = 0; i < code.length; i++) {
        const ch = code[i];
        const x = charSpacing * (i + 0.75);
        const y = h / 2 + (Math.random() * 8 - 4);
        const angle = (Math.random() - 0.5) * 0.42;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.font = 'bold 21px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
        ctx.fillStyle = i % 2 === 0 ? '#e0e7ff' : '#c7d2fe';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      }
    } catch {
      setCanvasFailed(true);
    }
  }, [code]);

  const handleCheck = () => {
    const clean = inputValue.trim().toUpperCase();
    if (!clean) {
      setErrorMsg('Masukkan kode CAPTCHA terlebih dahulu.');
      onVerifyChange(false);
      return;
    }
    if (clean === code) {
      setErrorMsg('');
      onVerifyChange(true);
    } else {
      setErrorMsg('Kode CAPTCHA tidak cocok. Kode baru telah dibuat.');
      setCode(generateCaptchaCode(5));
      setInputValue('');
      onVerifyChange(false);
    }
  };

  return (
    <div
      className={`rounded-xl p-3 border transition ${
        verified
          ? 'bg-emerald-500/10 border-emerald-500/35'
          : errorHighlight || errorMsg
          ? 'bg-rose-500/10 border-rose-500/45'
          : 'bg-white/[0.03] border-white/[0.12]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-gray-200">
          {verified ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />
          )}
          <span>{verified ? 'Verifikasi CAPTCHA berhasil' : 'Verifikasi Keamanan (CAPTCHA)'}</span>
        </div>
        {!verified && (
          <button
            type="button"
            onClick={regenerate}
            className="text-[11px] text-gray-400 hover:text-white flex items-center gap-1 transition cursor-pointer"
            title="Muat ulang kode CAPTCHA"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Ganti kode</span>
          </button>
        )}
      </div>

      {verified ? (
        <p className="text-[11px] text-emerald-300/90">
          Verifikasi manusia selesai. Anda sekarang dapat masuk atau melanjutkan ke Nusa AI.
        </p>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {canvasFailed ? (
              <div className="h-[42px] px-3 rounded-lg bg-[#161822] border border-white/10 flex items-center justify-center tracking-[0.28em] font-mono font-bold text-indigo-200 text-base select-none">
                {code}
              </div>
            ) : (
              <canvas
                ref={canvasRef}
                width={156}
                height={42}
                className="rounded-lg border border-white/10 shrink-0 select-none"
                aria-label="Kode gambar CAPTCHA"
              />
            )}
            <input
              type="text"
              value={inputValue}
              onChange={(e) => {
                const next = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
                setInputValue(next);
                if (errorMsg) setErrorMsg('');
                if (next === code) {
                  setErrorMsg('');
                  onVerifyChange(true);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCheck();
                }
              }}
              placeholder="Ketik 5 karakter"
              autoComplete="off"
              spellCheck={false}
              className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#18181a] border border-white/15 text-xs font-mono tracking-wider text-white placeholder-gray-500 focus:outline-none focus:border-indigo-400"
            />
            <button
              type="button"
              onClick={handleCheck}
              className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white transition cursor-pointer shrink-0"
            >
              Cek
            </button>
          </div>
          {errorMsg && <p className="text-[11px] text-rose-400">{errorMsg}</p>}
        </div>
      )}
    </div>
  );
};
