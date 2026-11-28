import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare, Image as ImageIcon, Video, Sparkles, Settings, History,
  User, Send, Plus, Trash2, Download, Copy, Check, RefreshCw, ChevronDown,
  ChevronRight, HelpCircle, MessageSquarePlus,
  Search, Play, Mic, MoreHorizontal, PanelLeft, Library, GraduationCap,
  BookMarked, Palette, Wallpaper, Globe, Shield, ArrowLeft, Eye, EyeOff,
  ExternalLink, X, Cloud,
  ListFilter, LayoutGrid, List, SquarePen, Flame, FolderPlus, Lock, Cpu, Heart,
  MicOff, PhoneOff, Volume2, Square, ThumbsUp, ThumbsDown, Pencil, LogOut, Upload,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TRANSLATIONS, type LanguageCode } from './i18n';
import { NusaOnboardingScreen, type NusaUserPersona } from './components/NusaOnboardingScreen';
import { NusaCaptchaChallenge } from './components/NusaCaptchaChallenge';

const NUSA_LOGO = `${import.meta.env.BASE_URL}assets/aistudio/Gemini_Generated_Image_gkkgfpgkkgfpgkkg-removebg-preview_ba72d517.png`;

function resolveApiUrl(apiPath: string): string {
  const configuredBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  const normalizedPath = apiPath.startsWith('/') ? apiPath : `/${apiPath}`;
  return configuredBase ? `${configuredBase}${normalizedPath}` : normalizedPath;
}

function isHtmlOrMissingApiResponse(res: Response): boolean {
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (ct.includes('text/html')) return true;
  return !res.ok && (res.status === 404 || res.status === 405);
}

async function parseJsonApiResponse<T = any>(res: Response): Promise<T> {
  if (isHtmlOrMissingApiResponse(res)) {
    throw new Error(
      'Layanan API AI belum aktif di hosting statis ini (GitHub Pages / Firebase Hosting). Gunakan Vercel, Netlify, Cloud Run, atau atur VITE_API_BASE_URL.'
    );
  }
  return (await res.json()) as T;
}

function safeStorageSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore storage quota or private mode restrictions
  }
}

function safeStorageRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore private mode restrictions
  }
}

const wallpapers = [
  { id: 'none', name: 'Nusa Minimal Solid', url: '' },
  { id: 'sequoia', name: 'Abstract Dark Silk', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1920&auto=format&fit=crop' },
  { id: 'aurora', name: 'Nordic Aurora', url: 'https://images.unsplash.com/photo-1531306728370-e2ebd9d7bb99?q=80&w=1920&auto=format&fit=crop' },
  { id: 'nebula', name: 'Deep Cosmos', url: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=1920&auto=format&fit=crop' },
];

const themes = [
  { id: 'indigo', name: 'Indigo', bg: 'bg-indigo-600', hover: 'hover:bg-indigo-500', text: 'text-indigo-400', ring: 'focus:ring-indigo-500', border: 'border-indigo-500' },
  { id: 'sky', name: 'Azure Sky', bg: 'bg-sky-600', hover: 'hover:bg-sky-500', text: 'text-sky-400', ring: 'focus:ring-sky-500', border: 'border-sky-500' },
  { id: 'emerald', name: 'Emerald', bg: 'bg-emerald-600', hover: 'hover:bg-emerald-500', text: 'text-emerald-400', ring: 'focus:ring-emerald-500', border: 'border-emerald-500' },
  { id: 'purple', name: 'Amethyst', bg: 'bg-purple-600', hover: 'hover:bg-purple-500', text: 'text-purple-400', ring: 'focus:ring-purple-500', border: 'border-purple-500' },
  { id: 'rose', name: 'Rose', bg: 'bg-rose-600', hover: 'hover:bg-rose-500', text: 'text-rose-400', ring: 'focus:ring-rose-500', border: 'border-rose-500' },
];

interface AccountUser {
  name: string;
  email: string;
  provider: 'microsoft' | 'google' | 'apple' | 'nusa';
  avatar?: string;
}

interface ChatSession {
  id: string;
  title: string;
  updatedAt: string;
  isTemporary?: boolean;
  messages: Array<{
    role: string;
    content: string;
    image?: string;
    modelBadge?: string;
    sources?: Array<{ title: string; uri: string }>;
  }>;
}

// Crisp SVG Icons for Microsoft, Apple, Google
const MicrosoftIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 21 21" fill="none">
    <rect x="1" y="1" width="9" height="9" fill="#F25022" />
    <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
    <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
    <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
  </svg>
);

const AppleIcon = () => (
  <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24">
    <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
  </svg>
);

const GoogleIcon = () => (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

const OutlookAppIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <rect x="7" y="3" width="14" height="17" rx="2.5" fill="#185ABD" />
    <path d="M7 8.5L14 13L21 8.5V18C21 19.1 20.1 20 19 20H9C7.9 20 7 19.1 7 18V8.5Z" fill="#28A8EA" />
    <path d="M7 7.5L14 12L21 7.5" stroke="#50D9FF" strokeWidth="1.2" />
    <rect x="2" y="7" width="10.5" height="10.5" rx="2" fill="#0F4C97" />
    <circle cx="7.25" cy="12.25" r="2.75" stroke="#FFFFFF" strokeWidth="1.6" />
  </svg>
);

const OneDriveAppIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <path
      d="M9.8 7.2C11.9 7.2 13.7 8.5 14.5 10.4C15.1 10.1 15.8 9.9 16.5 9.9C19 9.9 21 11.9 21 14.4C21 16.8 19.1 18.8 16.7 18.8H7.2C4.9 18.8 3 16.9 3 14.6C3 12.6 4.4 10.9 6.3 10.5C6.8 8.6 8.2 7.2 9.8 7.2Z"
      fill="#0364B8"
    />
    <path
      d="M14.5 10.4C15.1 10.1 15.8 9.9 16.5 9.9C19 9.9 21 11.9 21 14.4C21 16.8 19.1 18.8 16.7 18.8H10.5L14.5 10.4Z"
      fill="#0078D4"
    />
    <path
      d="M7.2 18.8C4.9 18.8 3 16.9 3 14.6C3 12.6 4.4 10.9 6.3 10.5C6.8 8.6 8.2 7.2 9.8 7.2C11.9 7.2 13.7 8.5 14.5 10.4L10.5 18.8H7.2Z"
      fill="#28A8EA"
    />
    <path d="M10.5 18.8H16.7C18.3 18.8 19.7 17.9 20.4 16.5L14.8 12.7L10.5 18.8Z" fill="#50D9FF" />
  </svg>
);

const WordAppIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <rect x="7" y="3.5" width="14" height="4.2" rx="1.2" fill="#41A5EE" />
    <rect x="7" y="7.7" width="14" height="4.2" fill="#2B7CD3" />
    <rect x="7" y="11.9" width="14" height="4.2" fill="#185ABD" />
    <rect x="7" y="16.1" width="14" height="4.4" rx="1.2" fill="#103F91" />
    <rect x="2" y="6.8" width="10.5" height="10.5" rx="2" fill="#185ABD" />
    <path d="M4.3 9.5L5.4 14.6H6.5L7.3 11.2L8.1 14.6H9.2L10.3 9.5H9.1L8.5 13L7.8 9.5H6.8L6.1 13L5.5 9.5H4.3Z" fill="#FFFFFF" />
  </svg>
);

const ExcelAppIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <rect x="7" y="3.5" width="7" height="4.2" rx="1" fill="#33C481" />
    <rect x="14" y="3.5" width="7" height="4.2" rx="1" fill="#21A366" />
    <rect x="7" y="7.7" width="7" height="4.2" fill="#21A366" />
    <rect x="14" y="7.7" width="7" height="4.2" fill="#107C41" />
    <rect x="7" y="11.9" width="7" height="4.2" fill="#107C41" />
    <rect x="14" y="11.9" width="7" height="4.2" fill="#185C37" />
    <rect x="7" y="16.1" width="14" height="4.4" rx="1.2" fill="#185C37" />
    <rect x="2" y="6.8" width="10.5" height="10.5" rx="2" fill="#107C41" />
    <path d="M5 9.5L7.25 12.1L5 14.6H6.35L7.85 12.8L9.35 14.6H10.7L8.45 12.1L10.65 9.5H9.3L7.85 11.3L6.4 9.5H5Z" fill="#FFFFFF" />
  </svg>
);

const PowerPointAppIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <circle cx="13" cy="12" r="8.5" fill="#D24726" />
    <path d="M13 3.5C17.7 3.5 21.5 7.3 21.5 12H13V3.5Z" fill="#FF8F6B" />
    <path d="M4.5 12C4.5 7.3 8.3 3.5 13 3.5V12H4.5Z" fill="#F36D4D" />
    <rect x="2" y="6.8" width="10.5" height="10.5" rx="2" fill="#C43E1C" />
    <path d="M5.4 14.6V9.5H7.7C8.9 9.5 9.7 10.2 9.7 11.3C9.7 12.4 8.9 13.1 7.7 13.1H6.6V14.6H5.4ZM6.6 12.1H7.6C8.2 12.1 8.5 11.8 8.5 11.3C8.5 10.8 8.2 10.5 7.6 10.5H6.6V12.1Z" fill="#FFFFFF" />
  </svg>
);

const BuatAppIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <circle cx="12.5" cy="9" r="5" fill="#A855F7" />
    <rect x="11" y="10.5" width="9.5" height="9.5" rx="2.5" fill="#FB923C" />
    <rect x="11" y="10.5" width="6" height="5.5" rx="1.8" fill="#EC4899" fillOpacity="0.65" />
    <path d="M5.2 4.5C6.5 4.5 7.3 5.7 7.3 7.5V14.5C7.3 15.6 6.7 16.5 5.9 16.5C5.1 16.5 4.5 15.6 4.5 14.5V7.5C4.5 5.7 4.7 4.5 5.2 4.5Z" fill="#F43F5E" />
    <path d="M5.9 16.5C6.8 16.5 7.4 17.6 6.8 19C6.4 19.9 5.3 20.3 4.8 19.5C4.3 18.6 4.9 16.5 5.9 16.5Z" fill="#EC4899" />
  </svg>
);

const TeamsAppIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <circle cx="17.5" cy="6.5" r="2.1" fill="#7B83EB" />
    <path d="M15.5 9.5H19.5C20.6 9.5 21.5 10.4 21.5 11.5V15.5C21.5 16.9 20.4 18 19 18H16.5V9.5H15.5Z" fill="#5059C9" />
    <circle cx="11.5" cy="6" r="2.6" fill="#7B83EB" />
    <rect x="7" y="9.5" width="10" height="10" rx="2.5" fill="#7B83EB" />
    <rect x="2.2" y="6.8" width="10.5" height="10.5" rx="2" fill="#4B53BC" />
    <path d="M5.1 10.4H9.8V11.6H8.1V15.4H6.8V11.6H5.1V10.4Z" fill="#FFFFFF" />
  </svg>
);

const OneNoteAppIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <rect x="7" y="3.5" width="14" height="17" rx="2" fill="#CA64EA" />
    <rect x="7" y="8" width="14" height="4.5" fill="#B242D4" />
    <rect x="7" y="12.5" width="14" height="4.2" fill="#9332BF" />
    <rect x="7" y="16.7" width="14" height="3.8" rx="1.2" fill="#7719AA" />
    <rect x="2" y="6.8" width="10.5" height="10.5" rx="2" fill="#7719AA" />
    <path d="M5.1 14.6V9.5H6.4L8.5 12.8V9.5H9.6V14.6H8.4L6.2 11.2V14.6H5.1Z" fill="#FFFFFF" />
  </svg>
);

const ClipchampAppIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none">
    <path d="M5.5 7.5C5.5 6.4 6.4 5.5 7.5 5.5H17.5C18.6 5.5 19.5 6.4 19.5 7.5C19.5 8.6 18.6 9.5 17.5 9.5H7.5C6.4 9.5 5.5 8.6 5.5 7.5Z" fill="#C084FC" />
    <path d="M4.5 12C4.5 10.9 5.4 10 6.5 10H16.5C17.6 10 18.5 10.9 18.5 12C18.5 13.1 17.6 14 16.5 14H6.5C5.4 14 4.5 13.1 4.5 12Z" fill="#9333EA" />
    <path d="M5.5 16.5C5.5 15.4 6.4 14.5 7.5 14.5H18.5C19.6 14.5 20.5 15.4 20.5 16.5C20.5 17.6 19.6 18.5 18.5 18.5H7.5C6.4 18.5 5.5 17.6 5.5 16.5Z" fill="#7E22CE" />
  </svg>
);

const MoreAppsLauncherIcon = ({ className = 'w-6 h-6' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
    <rect x="4" y="4.5" width="6.5" height="6.5" rx="1.2" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.2" />
    <rect x="13" y="13.5" width="6.5" height="6.5" rx="1.2" />
    <rect x="14.5" y="3.8" width="5.8" height="5.8" rx="1.1" transform="rotate(24 17.4 6.7)" />
  </svg>
);

const formatPlainAiText = (raw: string): string => {
  if (!raw) return '';
  return raw
    .replace(/^[ \t]*#{1,6}[ \t]*/gm, '')
    .replace(/#{2,}/g, '')
    .replace(/\*\*/g, '')
    .replace(/^[ \t]*\*[ \t]+/gm, '- ')
    .replace(/^[ \t]*---+[ \t]*$/gm, '')
    .replace(/\n{3,}/g, '\n\n');
};

const isGreetingInput = (text: string): boolean => {
  const clean = text.trim();
  if (!clean) return false;
  return /^(halo+|hai+|hi+|hello+|hey+|p|permisi|selamat\s+(pagi|siang|sore|malam)|pagi|siang|sore|malam|assalamu'?alaikum(\s+wr\.?\s*wb\.?)?|apa\s+kabar|gimana\s+kabar)(\s+(nusa(\s+ai)?|bro|min|kak|bang|mas|mbak|gan|bos))?[!?. ,]*$/i.test(
    clean
  );
};

const stripLeadingGreeting = (text: string): string => {
  if (!text) return '';
  const stripped = text.replace(
    /^\s*(?:halo+|hai+|hi+|hello+|selamat\s+(?:pagi|siang|sore|malam))(?:[\s,]+[A-Za-zÀ-ÿ'’.-]+){0,3}[!.,:;\-\s]*/i,
    ''
  );
  if (!stripped.trim()) return text;
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
};

// =====================================================================
// NUSA AI BOOT SPLASH SCREEN (EXACT SEQUENCE MATCHING VIDEO ATTACHMENT)
// Phase 1: Logo on left + NUSA AI WORKSPACE on right +
// typewriter "created by nusa intelegence corp".
// Phase 2: Centered logo + circular rotating spinner arc +
// typewriter "tunggu sebentar...".
// =====================================================================
const NusaBootScreen: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'intro' | 'loading'>('intro');
  const [introTyped, setIntroTyped] = useState('');
  const [loadingTyped, setLoadingTyped] = useState('');
  const [cursorVisible, setCursorVisible] = useState(true);

  const fullIntroText = 'created by nusa intelegence corp';
  const fullLoadingText = 'tunggu sebentar...';

  // Blinking cursor
  useEffect(() => {
    const cursorInterval = setInterval(() => {
      setCursorVisible((v) => !v);
    }, 450);
    return () => clearInterval(cursorInterval);
  }, []);

  // Phase 1: Typewriter for "created by nusa intelegence corp"
  useEffect(() => {
    let index = 0;
    const startDelay = setTimeout(() => {
      const typeInterval = setInterval(() => {
        index++;
        setIntroTyped(fullIntroText.slice(0, index));
        if (index >= fullIntroText.length) {
          clearInterval(typeInterval);
          // Pause after full typing before transitioning to Phase 2
          setTimeout(() => {
            setPhase('loading');
          }, 1600);
        }
      }, 50);
    }, 400);

    return () => {
      clearTimeout(startDelay);
    };
  }, []);

  // Phase 2: Typewriter for "tunggu sebentar..." + arc spinner
  useEffect(() => {
    if (phase !== 'loading') return;
    let index = 0;
    const loadStartDelay = setTimeout(() => {
      const loadTypeInterval = setInterval(() => {
        index++;
        setLoadingTyped(fullLoadingText.slice(0, index));
        if (index >= fullLoadingText.length) {
          clearInterval(loadTypeInterval);
          // Wait after loading text is typed out, then complete boot
          setTimeout(() => {
            onComplete();
          }, 2400);
        }
      }, 45);
    }, 250);

    return () => {
      clearTimeout(loadStartDelay);
    };
  }, [phase, onComplete]);

  // Keyboard shortcut (Escape / Space / Enter) or click to skip if needed
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        onComplete();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onComplete]);

  return (
    <div
      onClick={onComplete}
      className="fixed inset-0 z-50 min-h-[100dvh] w-full bg-black flex flex-col items-center justify-center select-none cursor-pointer overflow-hidden"
      title="Klik untuk langsung masuk"
    >
      <AnimatePresence mode="wait">
        {phase === 'intro' ? (
          <motion.div
            key="boot-intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="flex flex-col items-center justify-center w-full max-w-5xl px-6"
          >
            {/* Top row: Logo on left + NUSA AI WORKSPACE on right */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-9 md:gap-11">
              <img
                src={NUSA_LOGO}
                alt="Nusa AI"
                className="w-28 h-28 sm:w-36 sm:h-36 md:w-44 md:h-44 object-contain shrink-0 drop-shadow-[0_4px_24px_rgba(45,212,191,0.2)]"
              />
              <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-wider uppercase font-sans text-center sm:text-left">
                NUSA AI WORKSPACE
              </h1>
            </div>

            {/* Bottom text: typewriter "created by nusa intelegence corp" */}
            <div className="mt-14 sm:mt-20 md:mt-24 min-h-[44px] flex items-center justify-center">
              <p className="text-xl sm:text-2xl md:text-3xl font-bold text-white tracking-tight lowercase text-center font-sans">
                {introTyped}
                {introTyped.length < fullIntroText.length && cursorVisible && (
                  <span className="inline-block w-1.5 h-5 sm:h-7 bg-white ml-1.5 align-middle" />
                )}
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="boot-loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="flex flex-col items-center justify-center w-full max-w-xl px-6"
          >
            {/* Centered logo */}
            <img
              src={NUSA_LOGO}
              alt="Nusa AI"
              className="w-28 h-28 sm:w-36 sm:h-36 md:w-40 md:h-40 object-contain drop-shadow-[0_4px_24px_rgba(45,212,191,0.2)]"
            />

            {/* Circular rotating spinner arc */}
            <div className="mt-12 sm:mt-16 flex items-center justify-center">
              <svg className="w-8 h-8 nusa-boot-arc-spinner" viewBox="0 0 32 32" fill="none">
                <circle
                  cx="16"
                  cy="16"
                  r="12"
                  stroke="#ffffff"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeDasharray="18 57"
                />
              </svg>
            </div>

            {/* Directly below spinner: "tunggu sebentar..." */}
            <div className="mt-5 sm:mt-6 min-h-[40px] flex items-center justify-center">
              <p className="text-xl sm:text-2xl md:text-3xl font-bold text-white tracking-tight lowercase text-center font-sans">
                {loadingTyped || 'tunggu sebentar...'}
                {loadingTyped.length < fullLoadingText.length && cursorVisible && (
                  <span className="inline-block w-1.5 h-5 sm:h-7 bg-white ml-1.5 align-middle" />
                )}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function App() {
  // Auth & Login Screen State
  const [activeAccount, setActiveAccount] = useState<AccountUser | null>(() => {
    try {
      const saved = localStorage.getItem('nusa_active_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [sessionAccounts, setSessionAccounts] = useState<AccountUser[]>(() => {
    try {
      const saved = localStorage.getItem('nusa_session_accounts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [guestAvatar, setGuestAvatar] = useState<string>(() => {
    try {
      return localStorage.getItem('nusa_guest_avatar') || '';
    } catch {
      return '';
    }
  });
  const [isBooting, setIsBooting] = useState(true);
  const [showWelcomeScreen, setShowWelcomeScreen] = useState<boolean>(() => {
    try {
      const hasStarted = localStorage.getItem('nusa_has_started') === 'true';
      const hasActiveUser = Boolean(localStorage.getItem('nusa_active_user'));
      return !hasStarted && !hasActiveUser;
    } catch {
      return true;
    }
  });
  const [showLoginScreen, setShowLoginScreen] = useState<boolean>(() => {
    try {
      const hasStarted = localStorage.getItem('nusa_has_started') === 'true';
      const hasActiveUser = Boolean(localStorage.getItem('nusa_active_user'));
      return hasStarted && !hasActiveUser;
    } catch {
      return false;
    }
  });
  const [guestMode, setGuestMode] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [userPersona, setUserPersona] = useState<NusaUserPersona | null>(() => {
    try {
      const activeUserStr = localStorage.getItem('nusa_active_user');
      if (activeUserStr) {
        const user = JSON.parse(activeUserStr);
        if (user?.email) {
          const emailKey = String(user.email).trim().toLowerCase();
          const savedPerUser = localStorage.getItem('nusa_user_persona_' + emailKey);
          if (savedPerUser) return JSON.parse(savedPerUser);
        }
        const fallbackSaved = localStorage.getItem('nusa_user_persona');
        return fallbackSaved ? JSON.parse(fallbackSaved) : null;
      }
      return null;
    } catch {
      return null;
    }
  });

  // Login Card Sub-views: 'main' | 'sso-form' | 'create-account'
  const [loginView, setLoginView] = useState<'main' | 'sso-form' | 'create-account'>('main');
  const [pendingProvider, setPendingProvider] = useState<'microsoft' | 'google' | 'apple'>('microsoft');
  const [loginName, setLoginName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [captchaErrorHighlight, setCaptchaErrorHighlight] = useState(false);
  const [captchaResetSignal, setCaptchaResetSignal] = useState(0);
  const [legalModal, setLegalModal] = useState<'contact' | 'terms' | 'privacy' | null>(null);

  // Profile Flyout & Three-Dots Menu State
  const [showProfileFlyout, setShowProfileFlyout] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [moreModal, setMoreModal] = useState<'download' | 'help' | 'feedback' | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSent, setFeedbackSent] = useState(false);

  // Navigation & UI State
  const [activeTab, setActiveTab] = useState<'chat' | 'image' | 'video' | 'history' | 'search' | 'pustaka' | 'notebooks' | 'learn'>('chat');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showAppLauncher, setShowAppLauncher] = useState(false);
  const [showMoreAppsGrid, setShowMoreAppsGrid] = useState(false);
  const appLauncherRef = useRef<HTMLDivElement>(null);
  const [settingsSection, setSettingsSection] = useState<
    'umum' | 'personalisasi' | 'kontrol-data' | 'pemberitahuan' | 'penjelajahan-web' | 'tentang' | 'sumber' | 'command-center'
  >('umum');
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [selectedEngine, setSelectedEngine] = useState('auto');
  const [showEngineMenu, setShowEngineMenu] = useState(false);
  const engineMenuRef = useRef<HTMLDivElement>(null);
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const languageMenuRef = useRef<HTMLDivElement>(null);
  const [showToneMenu, setShowToneMenu] = useState(false);
  const toneMenuRef = useRef<HTMLDivElement>(null);
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState<string>(() => {
    try {
      return localStorage.getItem('nusa_ollama_url') || 'http://localhost:11434';
    } catch {
      return 'http://localhost:11434';
    }
  });
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [selectedOllamaModel, setSelectedOllamaModel] = useState<string>(() => {
    try {
      return localStorage.getItem('nusa_ollama_model') || '';
    } catch {
      return '';
    }
  });
  const [ollamaStatus, setOllamaStatus] = useState<'idle' | 'checking' | 'connected' | 'offline'>('idle');
  const [ollamaErrorMsg, setOllamaErrorMsg] = useState('');
  const [proPromptNotice, setProPromptNotice] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [searchPageQuery, setSearchPageQuery] = useState('');
  const [searchSourceFilter, setSearchSourceFilter] = useState<
    'all' | 'outlook' | 'onedrive' | 'word' | 'excel' | 'powerpoint'
  >('all');
  const [integratedFiles, setIntegratedFiles] = useState<
    Array<{
      id: string;
      name: string;
      source: 'outlook' | 'onedrive' | 'word' | 'excel' | 'powerpoint';
      sizeLabel: string;
      content: string;
      updatedAt: string;
    }>
  >(() => {
    try {
      const saved = localStorage.getItem('nusa_search_files');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [selectedSearchFileId, setSelectedSearchFileId] = useState<string | null>(null);
  const searchPageInputRef = useRef<HTMLInputElement>(null);
  const searchFileUploadRef = useRef<HTMLInputElement>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingPromptIdx, setEditingPromptIdx] = useState<number | null>(null);
  const [editingPromptText, setEditingPromptText] = useState('');

  // Multi-Channel Real Payment Upgrade State (Midtrans + Saweria)
  const [isProMember, setIsProMember] = useState<boolean>(() => {
    try {
      return localStorage.getItem('nusa_pro_active') === 'true';
    } catch {
      return false;
    }
  });
  const [upgradeConfig, setUpgradeConfig] = useState<{
    developerEmail: string;
    midtransConfigured: boolean;
    midtransProduction: boolean;
    saweriaUrl: string | null;
    saweriaConfigured: boolean;
    webhookConfigured: boolean;
    plans: Array<{ id: string; name: string; priceIdr: number; yearlyPriceIdr?: number; durationLabel: string; badge?: string }>;
  } | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<'donate-custom'>('donate-custom');
  const [businessPlanBannerOpen, setBusinessPlanBannerOpen] = useState(false);
  const [customDonationAmount, setCustomDonationAmount] = useState('25000');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<
    'saweria' | 'qris' | 'gopay' | 'dana' | 'ovo' | 'shopeepay' | 'mandiri' | 'bca' | 'bni' | 'bri' | 'snap'
  >('saweria');
  const [upgradeBuyerName, setUpgradeBuyerName] = useState('');
  const [upgradeBuyerEmail, setUpgradeBuyerEmail] = useState('');
  const [upgradeBuyerMessage, setUpgradeBuyerMessage] = useState('');
  const [isConfirmingSaweria, setIsConfirmingSaweria] = useState(false);
  const [activeUpgradeOrder, setActiveUpgradeOrder] = useState<{
    orderId: string;
    planId: string;
    planName: string;
    amountIdr: number;
    buyerEmail: string;
    buyerName?: string;
    recipientEmail: string;
    paymentGateway: 'midtrans' | 'saweria';
    paymentMethod: string;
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
    paidAt?: string;
    transactionId?: string;
  } | null>(null);
  const [isCreatingUpgradeOrder, setIsCreatingUpgradeOrder] = useState(false);
  const [upgradeError, setUpgradeError] = useState('');
  const [copiedOrderId, setCopiedOrderId] = useState(false);

  // Command Center & Admin Ban State (ernanda.prasetyo12@gmail.com)
  const [bannedEmails, setBannedEmails] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('nusa_banned_emails');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [abusiveLogs, setAbusiveLogs] = useState<Array<{
    id: string;
    email: string;
    name: string;
    message: string;
    timestamp: string;
    infractionType: 'abusive' | 'sexual';
  }>>(() => {
    try {
      const saved = localStorage.getItem('nusa_abusive_logs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [infractionCounts, setInfractionCounts] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem('nusa_infraction_counts');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('nusa_banned_emails', JSON.stringify(bannedEmails));
    } catch {}
  }, [bannedEmails]);

  useEffect(() => {
    try {
      localStorage.setItem('nusa_abusive_logs', JSON.stringify(abusiveLogs));
    } catch {}
  }, [abusiveLogs]);

  useEffect(() => {
    try {
      localStorage.setItem('nusa_infraction_counts', JSON.stringify(infractionCounts));
    } catch {}
  }, [infractionCounts]);

  const checkAbusiveOrSexual = (text: string): 'abusive' | 'sexual' | null => {
    const lower = text.toLowerCase();
    const sexualKeywords = ['sex', 'porno', 'kontol', 'memek', 'ngentot', 'puki', 'pantat', 'titit', 'naked', 'nsfw', 'erotic', 'bokep', 'hot girls', 'sexo'];
    const abusiveKeywords = ['anjing', 'babi', 'bangsat', 'tod', 'anjg', 'anjim', 'goblok', 'tolol', 'bastard', 'idiot', 'stupid', 'fuck', 'shit', 'puki', 'kampang'];
    for (const w of sexualKeywords) {
      if (lower.includes(w)) return 'sexual';
    }
    for (const w of abusiveKeywords) {
      if (lower.includes(w)) return 'abusive';
    }
    return null;
  };

  // Real-Time Google Live Voice Chat & Google TTS State
  const [showVoiceChatModal, setShowVoiceChatModal] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'connecting' | 'listening' | 'speaking' | 'error'>('idle');
  const [voiceError, setVoiceError] = useState('');
  const [selectedGoogleVoice, setSelectedGoogleVoice] = useState<'Zephyr' | 'Kore' | 'Puck' | 'Charon' | 'Fenrir'>(() => {
    try {
      const saved = localStorage.getItem('nusa_google_voice');
      if (saved === 'Zephyr' || saved === 'Kore' || saved === 'Puck' || saved === 'Charon' || saved === 'Fenrir') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'Zephyr';
  });
  const [isVoiceMuted, setIsVoiceMuted] = useState(false);
  const [voiceMicLevel, setVoiceMicLevel] = useState(0);
  const [voiceInputTranscript, setVoiceInputTranscript] = useState('');
  const [voiceOutputTranscript, setVoiceOutputTranscript] = useState('');
  const [voiceTurns, setVoiceTurns] = useState<
    Array<{ id: string; role: 'user' | 'assistant'; text: string; feedback?: 'up' | 'down' | null }>
  >([]);
  const [voiceTextInput, setVoiceTextInput] = useState('');
  const [playingTtsIdx, setPlayingTtsIdx] = useState<number | null>(null);
  const [ttsLoadingIdx, setTtsLoadingIdx] = useState<number | null>(null);
  const [ttsErrorMsg, setTtsErrorMsg] = useState('');

  const voiceWsRef = useRef<WebSocket | null>(null);
  const voiceInputCtxRef = useRef<AudioContext | null>(null);
  const voiceOutputCtxRef = useRef<AudioContext | null>(null);
  const voiceMediaStreamRef = useRef<MediaStream | null>(null);
  const voiceProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const voiceActiveSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const voiceNextStartTimeRef = useRef<number>(0);
  const voiceMutedRef = useRef<boolean>(false);
  const voiceLastLevelUpdateRef = useRef<number>(0);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const voiceTranscriptBufferRef = useRef<{ user: string; model: string }>({ user: '', model: '' });
  const voiceTranscriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (showVoiceChatModal) {
      voiceTranscriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [showVoiceChatModal, voiceTurns, voiceInputTranscript, voiceOutputTranscript]);

  // Pustaka (Library) State
  const [pustakaFilter, setPustakaFilter] = useState<'output' | 'terbaru' | 'dibagikan'>('output');
  const [pustakaViewMode, setPustakaViewMode] = useState<'grid' | 'list'>('grid');
  const [pustakaSearchOpen, setPustakaSearchOpen] = useState(false);
  const [pustakaSearchQuery, setPustakaSearchQuery] = useState('');
  const [pustakaCreateDropdown, setPustakaCreateDropdown] = useState(false);
  const [pustakaModalType, setPustakaModalType] = useState<'dokumen' | 'presentasi' | 'buku-kerja' | 'halaman' | null>(null);
  const [pustakaPrompt, setPustakaPrompt] = useState('');
  const [isCreatingPustaka, setIsCreatingPustaka] = useState(false);
  const [pustakaError, setPustakaError] = useState('');
  const [libraryItems, setLibraryItems] = useState<
    Array<{
      id: string;
      type: 'dokumen' | 'presentasi' | 'buku-kerja' | 'halaman' | 'gambar';
      title: string;
      content: string;
      imageUrl?: string;
      shared: boolean;
      createdAt: string;
    }>
  >([]);
  const [selectedLibraryItemId, setSelectedLibraryItemId] = useState<string | null>(null);

  // Buku Catatan (Notebooks) State
  const [notebookFilter, setNotebookFilter] = useState<'semua' | 'bersama' | 'hanya-anda'>('semua');
  const [notebookViewMode, setNotebookViewMode] = useState<'grid' | 'list'>('grid');
  const [notebookSearchOpen, setNotebookSearchOpen] = useState(false);
  const [notebookSearchQuery, setNotebookSearchQuery] = useState('');
  const [notebooks, setNotebooks] = useState<
    Array<{ id: string; title: string; content: string; scope: 'private' | 'shared'; updatedAt: string }>
  >([]);
  const [activeNotebookId, setActiveNotebookId] = useState<string | null>(null);
  const [isAssistingNotebook, setIsAssistingNotebook] = useState(false);

  // Learn State
  const [learnFilter, setLearnFilter] = useState<'alat' | 'video' | 'buku-catatan' | 'obrolan'>('alat');
  const [learnVideoCategory, setLearnVideoCategory] = useState<
    'teratas' | 'karier' | 'komunikasi' | 'motivasi' | 'kewirausahaan' | 'pertumbuhan' | 'ai'
  >('teratas');
  const [learnPrompt, setLearnPrompt] = useState('');
  const [learnAttachedImage, setLearnAttachedImage] = useState<string | null>(null);
  const learnVideoScrollRef = useRef<HTMLDivElement>(null);

  // Settings State (persisted so background wallpaper & theme preferences are always preserved)
  const [themeMode, setThemeMode] = useState<'system' | 'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('nusa_theme_mode');
      return saved === 'system' || saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [darkMode, setDarkMode] = useState(true);
  const [language, setLanguage] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('nusa_language');
      return saved === 'en' || saved === 'es' || saved === 'ja' || saved === 'id' ? saved : 'id';
    } catch {
      return 'id';
    }
  });
  const [currentWallpaper, setCurrentWallpaper] = useState<string>(() => {
    try {
      const activeUserStr = localStorage.getItem('nusa_active_user');
      if (activeUserStr) {
        const user = JSON.parse(activeUserStr);
        if (user?.email) {
          const emailKey = String(user.email).trim().toLowerCase();
          const userWp = localStorage.getItem('nusa_wallpaper_' + emailKey);
          if (userWp !== null && userWp !== undefined) return userWp;
        }
      }
      return '';
    } catch {
      return '';
    }
  });
  const [customWallpapers, setCustomWallpapers] = useState<Array<{ id: string; name: string; url: string }>>(() => {
    try {
      const activeUserStr = localStorage.getItem('nusa_active_user');
      if (activeUserStr) {
        const user = JSON.parse(activeUserStr);
        if (user?.email) {
          const emailKey = String(user.email).trim().toLowerCase();
          const saved = localStorage.getItem('nusa_custom_wallpapers_' + emailKey);
          return saved ? JSON.parse(saved) : [];
        }
      }
      return [];
    } catch {
      return [];
    }
  });
  const [currentThemeId, setCurrentThemeId] = useState<string>(() => {
    try {
      return localStorage.getItem('nusa_theme_id') || 'indigo';
    } catch {
      return 'indigo';
    }
  });
  const [pinnedTaskbar, setPinnedTaskbar] = useState(false);
  const [pinnedStart, setPinnedStart] = useState(false);
  const [shortcutCreated, setShortcutCreated] = useState(false);
  const [voiceWakeWord, setVoiceWakeWord] = useState(false);
  const [pageContextEnabled, setPageContextEnabled] = useState(true);
  const [videoTranscriptEnabled, setVideoTranscriptEnabled] = useState(false);
  const [bannerNotifications, setBannerNotifications] = useState(true);
  const [coworkEnabled, setCoworkEnabled] = useState(false);
  const [aiToneStyle, setAiToneStyle] = useState<'balanced' | 'creative' | 'precise'>(() => {
    try {
      const saved = localStorage.getItem('nusa_ai_tone');
      return saved === 'creative' || saved === 'precise' || saved === 'balanced' ? saved : 'balanced';
    } catch {
      return 'balanced';
    }
  });
  const [customizeAiEnabled, setCustomizeAiEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('nusa_customize_ai') === 'true';
    } catch {
      return false;
    }
  });
  const [customInstructions, setCustomInstructions] = useState<string>(() => {
    try {
      return localStorage.getItem('nusa_custom_instructions') || '';
    } catch {
      return '';
    }
  });
  const [manageCustomizeOpen, setManageCustomizeOpen] = useState(false);
  const [savedMemoryEnabled, setSavedMemoryEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('nusa_saved_memory_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [savedMemories, setSavedMemories] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('nusa_saved_memories');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === 'string');
      }
    } catch {
      // ignore invalid JSON
    }
    return [];
  });
  const [newMemoryInput, setNewMemoryInput] = useState('');
  const [manageMemoryOpen, setManageMemoryOpen] = useState(false);
  const [chatHistoryPersonalization, setChatHistoryPersonalization] = useState<boolean>(() => {
    try {
      return localStorage.getItem('nusa_chat_history_personalization') === 'true';
    } catch {
      return false;
    }
  });
  const [sharedExperienceEnabled, setSharedExperienceEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('nusa_shared_experience') === 'true';
    } catch {
      return false;
    }
  });
  const [adPersonalizationEnabled, setAdPersonalizationEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('nusa_ad_personalization') === 'true';
    } catch {
      return false;
    }
  });
  const [showAdvancedPersonalization, setShowAdvancedPersonalization] = useState(true);
  const [webSearchPersonalization, setWebSearchPersonalization] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('nusa_web_search_v2');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [settingsDetailNotice, setSettingsDetailNotice] = useState<string | null>(null);
  const activeTheme = themes.find((t) => t.id === currentThemeId) || themes[0];
  const hasWallpaper = Boolean(currentWallpaper);
  const glassSidebar = hasWallpaper
    ? darkMode
      ? 'bg-[#121216]/48 backdrop-blur-2xl border-white/15 shadow-[4px_0_32px_rgba(0,0,0,0.35)]'
      : 'bg-white/50 backdrop-blur-2xl border-white/60 shadow-[4px_0_32px_rgba(0,0,0,0.08)]'
    : darkMode
    ? 'bg-[#181818]/95 border-gray-800/80'
    : 'bg-white/95 border-gray-200';
  const glassHeader = hasWallpaper
    ? darkMode
      ? 'bg-[#121216]/38 backdrop-blur-2xl border-white/15'
      : 'bg-white/45 backdrop-blur-2xl border-white/60'
    : darkMode
    ? 'border-gray-800/40 bg-[#1e1e1e]/60 backdrop-blur-md'
    : 'border-gray-200 bg-white/70 backdrop-blur-md';
  const glassCard = hasWallpaper
    ? darkMode
      ? 'bg-[#18181d]/52 backdrop-blur-2xl border-white/15 shadow-[0_16px_44px_rgba(0,0,0,0.35)]'
      : 'bg-white/58 backdrop-blur-2xl border-white/65 shadow-lg'
    : darkMode
    ? 'bg-[#252527] border-white/[0.08]'
    : 'bg-white border-gray-200';
  const glassInput = hasWallpaper
    ? darkMode
      ? 'bg-[#18181d]/55 backdrop-blur-2xl border-white/20 text-white'
      : 'bg-white/65 backdrop-blur-2xl border-white/70 text-gray-900 shadow-lg'
    : darkMode
    ? 'bg-[#2b2b2b] border-gray-700/70'
    : 'bg-white border-gray-300';
  const glassSubtle = hasWallpaper
    ? darkMode
      ? 'bg-white/[0.08] hover:bg-white/[0.15] backdrop-blur-xl border-white/15 text-gray-100'
      : 'bg-white/55 hover:bg-white/75 backdrop-blur-xl border-white/65 text-gray-800'
    : darkMode
    ? 'bg-[#2a2a2a] hover:bg-[#353535] border-gray-700/60 text-gray-300'
    : 'bg-white hover:bg-gray-100 border-gray-300 text-gray-700';
  const glassModal = hasWallpaper
    ? darkMode
      ? 'bg-[#18181d]/76 backdrop-blur-2xl border-white/15'
      : 'bg-white/80 backdrop-blur-2xl border-white/70'
    : darkMode
    ? 'bg-[#202022] border-white/[0.09]'
    : 'bg-white border-gray-200';

  // Chat State
  const [chats, setChats] = useState<ChatSession[]>([
    {
      id: '1',
      title: 'Percakapan Baru',
      updatedAt: 'Baru saja',
      messages: [],
    },
  ]);
  const [activeChatId, setActiveChatId] = useState('1');
  const [renamingChatId, setRenamingChatId] = useState<string | null>(null);
  const [renameChatDraft, setRenameChatDraft] = useState('');
  const [inputMessage, setInputMessage] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const chatAbortControllerRef = useRef<AbortController | null>(null);
  const chatAbortedRef = useRef<boolean>(false);
  const chatWaitCancelRef = useRef<(() => void) | null>(null);
  const activeGenerateChatIdRef = useRef<string | null>(null);

  // Image Studio State
  const [imagePrompt, setImagePrompt] = useState('');
  const [imageStyle, setImageStyle] = useState('photorealistic');
  const [imageAspectRatio, setImageAspectRatio] = useState('1:1');
  const [imageModel, setImageModel] = useState<'gemini-3.1-flash-lite-image' | 'gemini-nano-banana-2.1' | 'gemini-3-pro-image'>('gemini-3.1-flash-lite-image');
  const [imageSize, setImageSize] = useState<'1K' | '2K' | '4K'>('1K');
  const [imageStatus, setImageStatus] = useState('');
  const [imageError, setImageError] = useState('');
  const [generatedImages, setGeneratedImages] = useState<Array<{ id: string; url: string; prompt: string; model?: string }>>([]);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);

  // Video Studio State
  const [videoPrompt, setVideoPrompt] = useState('');
  const [videoDuration, setVideoDuration] = useState('5s');
  const [videoMotion, setVideoMotion] = useState('Cinematic Pan');
  const [videoAspectRatio, setVideoAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [videoMode, setVideoMode] = useState<'omni' | 'veo' | 'storyboard'>('storyboard');
  const [videoRefImage, setVideoRefImage] = useState<string | null>(null);
  const [videoStatus, setVideoStatus] = useState('');
  const [videoError, setVideoError] = useState('');
  const [generatedVideos, setGeneratedVideos] = useState<Array<{ id: string; url: string; prompt: string; storyboard: string; model?: string }>>([]);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const langCode: LanguageCode =
    language === 'en' || language === 'es' || language === 'ja' ? language : 'id';
  const t = TRANSLATIONS[langCode];

  useEffect(() => {
    const bootStartedAt = performance.now();
    let cancelled = false;

    const isSlowFromBrowserApi = (): boolean => {
      if (typeof navigator === 'undefined') return false;
      if (navigator.onLine === false) return true;
      const nav = navigator as Navigator & {
        connection?: { effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean };
        mozConnection?: { effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean };
        webkitConnection?: { effectiveType?: string; downlink?: number; rtt?: number; saveData?: boolean };
      };
      const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
      if (!conn) return false;
      if (conn.saveData) return true;
      if (conn.effectiveType && ['slow-2g', '2g', '3g'].includes(conn.effectiveType)) return true;
      if (typeof conn.downlink === 'number' && conn.downlink > 0 && conn.downlink < 1.5) return true;
      if (typeof conn.rtt === 'number' && conn.rtt > 450) return true;
      return false;
    };

    let targetMs = isSlowFromBrowserApi() ? 20000 : 8500;
    let bootTimer = window.setTimeout(() => {
      if (!cancelled) setIsBooting(false);
    }, targetMs);

    const scheduleFinish = (nextTargetMs: number) => {
      if (cancelled || nextTargetMs === targetMs) return;
      targetMs = nextTargetMs;
      window.clearTimeout(bootTimer);
      const elapsed = performance.now() - bootStartedAt;
      const remaining = Math.max(0, targetMs - elapsed);
      bootTimer = window.setTimeout(() => {
        if (!cancelled) setIsBooting(false);
      }, remaining);
    };

    // Probe real network latency on startup
    const probeController = new AbortController();
    const probeTimeout = window.setTimeout(() => probeController.abort(), 1800);
    const probeStart = performance.now();

    fetch(resolveApiUrl('/api/upgrade/config'), { cache: 'no-store', signal: probeController.signal })
      .then((res) => {
        window.clearTimeout(probeTimeout);
        const latencyMs = performance.now() - probeStart;
        if (isHtmlOrMissingApiResponse(res)) {
          scheduleFinish(8500);
          return;
        }
        if (!res.ok || latencyMs >= 1000 || isSlowFromBrowserApi()) {
          scheduleFinish(20000);
        } else {
          scheduleFinish(8500);
        }
      })
      .catch(() => {
        window.clearTimeout(probeTimeout);
        scheduleFinish(8500);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(bootTimer);
      window.clearTimeout(probeTimeout);
      probeController.abort();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chats, activeChatId]);

  useEffect(() => {
    try {
      localStorage.setItem('nusa_theme_mode', themeMode);
    } catch {
      // ignore storage quota errors
    }
    if (themeMode === 'dark') {
      setDarkMode(true);
      return;
    }
    if (themeMode === 'light') {
      setDarkMode(false);
      return;
    }
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    setDarkMode(mq?.matches ?? true);
    const onSystemThemeChange = (ev: MediaQueryListEvent) => setDarkMode(ev.matches);
    mq?.addEventListener?.('change', onSystemThemeChange);
    return () => mq?.removeEventListener?.('change', onSystemThemeChange);
  }, [themeMode]);

  useEffect(() => {
    try {
      if (activeAccount?.email) {
        const emailKey = activeAccount.email.trim().toLowerCase();
        localStorage.setItem('nusa_wallpaper_' + emailKey, currentWallpaper);
      }
    } catch {
      // ignore storage quota errors
    }
  }, [currentWallpaper, activeAccount]);

  useEffect(() => {
    try {
      if (activeAccount?.email) {
        const emailKey = activeAccount.email.trim().toLowerCase();
        localStorage.setItem('nusa_custom_wallpapers_' + emailKey, JSON.stringify(customWallpapers));
      }
    } catch {
      // ignore storage quota errors
    }
  }, [customWallpapers, activeAccount]);

  useEffect(() => {
    try {
      localStorage.setItem('nusa_theme_id', currentThemeId);
    } catch {
      // ignore storage quota errors
    }
  }, [currentThemeId]);

  useEffect(() => {
    try {
      localStorage.setItem('nusa_language', language);
      localStorage.setItem('nusa_ai_tone', aiToneStyle);
      localStorage.setItem('nusa_customize_ai', String(customizeAiEnabled));
      localStorage.setItem('nusa_custom_instructions', customInstructions);
      localStorage.setItem('nusa_saved_memory_enabled', String(savedMemoryEnabled));
      localStorage.setItem('nusa_saved_memories', JSON.stringify(savedMemories));
      localStorage.setItem('nusa_chat_history_personalization', String(chatHistoryPersonalization));
      localStorage.setItem('nusa_shared_experience', String(sharedExperienceEnabled));
      localStorage.setItem('nusa_ad_personalization', String(adPersonalizationEnabled));
      localStorage.setItem('nusa_web_search_v2', String(webSearchPersonalization));
    } catch {
      // ignore storage quota errors
    }
  }, [
    language,
    aiToneStyle,
    customizeAiEnabled,
    customInstructions,
    savedMemoryEnabled,
    savedMemories,
    chatHistoryPersonalization,
    sharedExperienceEnabled,
    adPersonalizationEnabled,
    webSearchPersonalization,
  ]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setActiveTab('search');
        setTimeout(() => searchPageInputRef.current?.focus(), 60);
      } else if (e.key === 'Escape') {
        setShowEngineMenu(false);
        setShowAppLauncher(false);
        setShowThemeMenu(false);
        setShowLanguageMenu(false);
        setShowToneMenu(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (engineMenuRef.current && !engineMenuRef.current.contains(e.target as Node)) {
        setShowEngineMenu(false);
      }
      if (appLauncherRef.current && !appLauncherRef.current.contains(e.target as Node)) {
        setShowAppLauncher(false);
      }
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setShowThemeMenu(false);
      }
      if (languageMenuRef.current && !languageMenuRef.current.contains(e.target as Node)) {
        setShowLanguageMenu(false);
      }
      if (toneMenuRef.current && !toneMenuRef.current.contains(e.target as Node)) {
        setShowToneMenu(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (activeTab === 'search') {
      const timer = setTimeout(() => {
        searchPageInputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [activeTab]);

  useEffect(() => {
    if (!showUpgradeModal) return;
    setUpgradeError('');
    setBusinessPlanBannerOpen(false);
    if (activeAccount?.email && !upgradeBuyerEmail) {
      setUpgradeBuyerEmail(activeAccount.email);
    }
    if (activeAccount?.name && !upgradeBuyerName) {
      setUpgradeBuyerName(activeAccount.name);
    }
    fetch(resolveApiUrl('/api/upgrade/config'))
      .then((res) => {
        if (!res.ok || isHtmlOrMissingApiResponse(res)) {
          throw new Error('Static host fallback');
        }
        return res.json();
      })
      .then((data) => setUpgradeConfig(data))
      .catch(() => {
        setUpgradeConfig({
          developerEmail: 'ernanda.prasetyo12@gmail.com',
          midtransConfigured: false,
          midtransProduction: false,
          saweriaUrl: 'https://saweria.co/ernandaprasetyo',
          saweriaConfigured: true,
          webhookConfigured: false,
          plans: [],
        });
      });
  }, [showUpgradeModal, activeAccount]);

  useEffect(() => {
    if (!activeUpgradeOrder || activeUpgradeOrder.status === 'paid') return;

    const es = new EventSource(resolveApiUrl(`/api/upgrade/stream?orderId=${encodeURIComponent(activeUpgradeOrder.orderId)}`));
    es.onmessage = (event) => {
      try {
        const updatedOrder = JSON.parse(event.data);
        setActiveUpgradeOrder(updatedOrder);
        if (updatedOrder.status === 'paid') {
          setIsProMember(true);
          safeStorageSet('nusa_pro_active', 'true');
          es.close();
        }
      } catch {
        // ignore malformed SSE chunk
      }
    };
    es.onerror = () => {
      es.close();
    };
    return () => {
      es.close();
    };
  }, [activeUpgradeOrder?.orderId, activeUpgradeOrder?.status]);

  const handleCreateUpgradeOrder = async (overrideMethod?: string) => {
    if (isCreatingUpgradeOrder) return;
    const methodToUse = overrideMethod || selectedPaymentMethod;
    setIsCreatingUpgradeOrder(true);
    setUpgradeError('');
    try {
      const parsedAmount = Math.max(5000, Number(customDonationAmount) || 25000);
      const res = await fetch(resolveApiUrl('/api/upgrade/checkout'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: 'donate-custom',
          customAmountIdr: parsedAmount,
          paymentMethod: methodToUse,
          buyerEmail: upgradeBuyerEmail.trim() || activeAccount?.email || '',
          buyerName: upgradeBuyerName.trim() || activeAccount?.name || 'Teman NUSA',
          buyerMessage: upgradeBuyerMessage.trim(),
        }),
      });
      const data = await parseJsonApiResponse<{ order?: any; error?: string }>(res);
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memproses donasi transfer.');
      }
      setActiveUpgradeOrder(data.order);
      if ((methodToUse === 'saweria' || methodToUse === 'qris') && data.order?.saweriaUrl) {
        window.open(data.order.saweriaUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: unknown) {
      setUpgradeError(err instanceof Error ? err.message : 'Gagal membuat pesanan donasi.');
    } finally {
      setIsCreatingUpgradeOrder(false);
    }
  };

  const handleConfirmSaweriaTransfer = async () => {
    if (!activeUpgradeOrder || isConfirmingSaweria) return;
    setIsConfirmingSaweria(true);
    try {
      const res = await fetch(resolveApiUrl('/api/upgrade/confirm-saweria'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: activeUpgradeOrder.orderId,
          amountIdr: activeUpgradeOrder.amountIdr,
          buyerEmail: activeUpgradeOrder.buyerEmail || activeAccount?.email || '',
          buyerName: activeUpgradeOrder.buyerName || activeAccount?.name || 'Pengguna NUSA AI',
        }),
      });
      const data = await parseJsonApiResponse<{ order?: any }>(res);
      if (res.ok && data.order) {
        setActiveUpgradeOrder(data.order);
      } else {
        setActiveUpgradeOrder((prev) =>
          prev ? { ...prev, status: 'paid', paidAt: new Date().toISOString() } : null
        );
      }
      setIsProMember(true);
      safeStorageSet('nusa_pro_active', 'true');
    } catch {
      setIsProMember(true);
      safeStorageSet('nusa_pro_active', 'true');
      setActiveUpgradeOrder((prev) =>
        prev ? { ...prev, status: 'paid', paidAt: new Date().toISOString() } : null
      );
    } finally {
      setIsConfirmingSaweria(false);
    }
  };

  const handleCheckSaweriaStatus = async () => {
    if (!activeUpgradeOrder) return;
    try {
      const res = await fetch(resolveApiUrl(`/api/upgrade/status?orderId=${encodeURIComponent(activeUpgradeOrder.orderId)}`));
      const data = await parseJsonApiResponse<{ order?: any }>(res);
      if (res.ok && data.order) {
        setActiveUpgradeOrder(data.order);
        if (data.order.status === 'paid') {
          setIsProMember(true);
          safeStorageSet('nusa_pro_active', 'true');
        }
      }
    } catch {
      setUpgradeError('Gagal memeriksa status pembayaran.');
    }
  };

  // ==========================================
  // GOOGLE LIVE VOICE CHAT & GOOGLE TTS ENGINE
  // ==========================================
  const interruptVoicePlayback = () => {
    for (const src of voiceActiveSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already ended
      }
    }
    voiceActiveSourcesRef.current = [];
    voiceNextStartTimeRef.current = 0;
  };

  const stopVoiceChat = (keepModalOpen = false) => {
    interruptVoicePlayback();
    try {
      voiceProcessorRef.current?.disconnect();
    } catch {
      // ignore
    }
    voiceProcessorRef.current = null;

    if (voiceMediaStreamRef.current) {
      for (const track of voiceMediaStreamRef.current.getTracks()) {
        track.stop();
      }
      voiceMediaStreamRef.current = null;
    }

    if (voiceInputCtxRef.current) {
      voiceInputCtxRef.current.close().catch(() => {});
      voiceInputCtxRef.current = null;
    }
    if (voiceOutputCtxRef.current) {
      voiceOutputCtxRef.current.close().catch(() => {});
      voiceOutputCtxRef.current = null;
    }

    if (voiceWsRef.current) {
      try {
        voiceWsRef.current.close();
      } catch {
        // ignore
      }
      voiceWsRef.current = null;
    }

    voiceTranscriptBufferRef.current = { user: '', model: '' };
    setVoiceStatus('idle');
    setIsVoiceMuted(false);
    voiceMutedRef.current = false;
    if (!keepModalOpen) {
      setShowVoiceChatModal(false);
      setVoiceTurns([]);
      setVoiceInputTranscript('');
      setVoiceOutputTranscript('');
    }
  };

  const enqueueLivePcmAudio = (base64Pcm: string) => {
    try {
      const binaryString = atob(base64Pcm);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const int16 = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
      if (int16.length === 0) return;

      let outCtx = voiceOutputCtxRef.current;
      if (!outCtx || outCtx.state === 'closed') {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        outCtx = new AudioCtx({ sampleRate: 24000 });
        voiceOutputCtxRef.current = outCtx;
        voiceNextStartTimeRef.current = 0;
      }
      if (outCtx.state === 'suspended') {
        outCtx.resume().catch(() => {});
      }

      const audioBuffer = outCtx.createBuffer(1, int16.length, 24000);
      const channelData = audioBuffer.getChannelData(0);
      for (let i = 0; i < int16.length; i++) {
        channelData[i] = int16[i] / 32768.0;
      }

      const source = outCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(outCtx.destination);

      const startAt = Math.max(outCtx.currentTime + 0.02, voiceNextStartTimeRef.current);
      source.start(startAt);
      voiceNextStartTimeRef.current = startAt + audioBuffer.duration;
      voiceActiveSourcesRef.current.push(source);

      source.onended = () => {
        voiceActiveSourcesRef.current = voiceActiveSourcesRef.current.filter((s) => s !== source);
        if (voiceActiveSourcesRef.current.length === 0 && voiceWsRef.current?.readyState === WebSocket.OPEN) {
          setVoiceStatus('listening');
        }
      };
    } catch {
      // ignore malformed PCM packet
    }
  };

  const startVoiceChat = async (
    overrideLang?: LanguageCode,
    overrideVoice?: 'Zephyr' | 'Kore' | 'Puck' | 'Charon' | 'Fenrir',
    initialTextPrompt?: string
  ) => {
    // Stop any TTS playback first
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current = null;
    }
    setPlayingTtsIdx(null);

    stopVoiceChat(true);
    setShowVoiceChatModal(true);
    setVoiceStatus('connecting');
    setVoiceError('');
    setVoiceMicLevel(0);
    if (initialTextPrompt && initialTextPrompt.trim()) {
      const trimmed = initialTextPrompt.trim();
      voiceTranscriptBufferRef.current = { user: trimmed, model: '' };
      setVoiceInputTranscript(trimmed);
      setVoiceOutputTranscript('');
    } else {
      setVoiceInputTranscript('');
      setVoiceOutputTranscript('');
    }

    const targetLang = overrideLang || (language as LanguageCode);
    const targetVoice = overrideVoice || selectedGoogleVoice;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setVoiceStatus('error');
      setVoiceError('Browser Anda tidak mendukung akses mikrofon (getUserMedia). Gunakan Chrome/Edge/Safari versi terbaru melalui HTTPS.');
      return;
    }

    // Create & resume AudioContexts synchronously during user gesture so Android Chrome allows mic + audio playback
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    let inCtx: AudioContext | null = null;
    let outCtx: AudioContext | null = null;
    try {
      try {
        inCtx = new AudioCtx({ sampleRate: 16000 });
      } catch {
        inCtx = new AudioCtx();
      }
      if (inCtx.state === 'suspended') {
        inCtx.resume().catch(() => {});
      }

      try {
        outCtx = new AudioCtx({ sampleRate: 24000 });
      } catch {
        outCtx = new AudioCtx();
      }
      if (outCtx.state === 'suspended') {
        outCtx.resume().catch(() => {});
      }
    } catch {
      inCtx = null;
      outCtx = null;
    }

    let stream: MediaStream;
    try {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: { ideal: 1 },
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch (constraintErr: unknown) {
        if (constraintErr instanceof DOMException && constraintErr.name === 'OverconstrainedError') {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } else {
          throw constraintErr;
        }
      }
    } catch (err: unknown) {
      inCtx?.close().catch(() => {});
      outCtx?.close().catch(() => {});
      const errName = err instanceof DOMException ? err.name : '';
      setVoiceStatus('error');
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setVoiceError('Izin mikrofon ditolak. Aktifkan izin Mikrofon di pengaturan browser/Android Anda lalu klik "Izinkan Mikrofon & Coba Lagi".');
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        setVoiceError('Mikrofon tidak ditemukan. Pastikan mikrofon perangkat Anda aktif dan tidak sedang dipakai aplikasi lain.');
      } else {
        setVoiceError(t.voiceErrorMic);
      }
      return;
    }

    voiceMediaStreamRef.current = stream;

    try {
      if (!inCtx || inCtx.state === 'closed') {
        try {
          inCtx = new AudioCtx({ sampleRate: 16000 });
        } catch {
          inCtx = new AudioCtx();
        }
      }
      if (inCtx.state === 'suspended') {
        await inCtx.resume().catch(() => {});
      }
      voiceInputCtxRef.current = inCtx;

      if (!outCtx || outCtx.state === 'closed') {
        try {
          outCtx = new AudioCtx({ sampleRate: 24000 });
        } catch {
          outCtx = new AudioCtx();
        }
      }
      if (outCtx.state === 'suspended') {
        await outCtx.resume().catch(() => {});
      }
      voiceOutputCtxRef.current = outCtx;
      voiceNextStartTimeRef.current = 0;

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const activeNickname = (userPersona?.nickname || activeAccount?.name || '').trim();
      const wsUrl = `${wsProto}//${window.location.host}/api/gemini/live?lang=${encodeURIComponent(
        targetLang
      )}&voice=${encodeURIComponent(targetVoice)}&tone=${encodeURIComponent(
        aiToneStyle
      )}&nickname=${encodeURIComponent(activeNickname)}`;

      const ws = new WebSocket(wsUrl);
      voiceWsRef.current = ws;
      let receivedReady = false;

      const activeInCtx = inCtx;
      const sourceNode = activeInCtx.createMediaStreamSource(stream);
      const processor = activeInCtx.createScriptProcessor(2048, 1, 1);
      const silentGain = activeInCtx.createGain();
      silentGain.gain.value = 0;

      sourceNode.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(activeInCtx.destination);
      voiceProcessorRef.current = processor;

      processor.onaudioprocess = (ev) => {
        if (voiceMutedRef.current) {
          if (performance.now() - voiceLastLevelUpdateRef.current > 150) {
            voiceLastLevelUpdateRef.current = performance.now();
            setVoiceMicLevel(0);
          }
          return;
        }
        const activeWs = voiceWsRef.current;
        const inputFloat = ev.inputBuffer.getChannelData(0);

        // Compute RMS mic level for visual feedback
        let sumSq = 0;
        for (let i = 0; i < inputFloat.length; i++) {
          sumSq += inputFloat[i] * inputFloat[i];
        }
        const rms = Math.sqrt(sumSq / Math.max(1, inputFloat.length));
        const now = performance.now();
        if (now - voiceLastLevelUpdateRef.current > 90) {
          voiceLastLevelUpdateRef.current = now;
          setVoiceMicLevel(Math.min(1, rms * 6.5));
        }

        if (!activeWs || activeWs.readyState !== WebSocket.OPEN) return;

        const ratio = activeInCtx.sampleRate / 16000;
        const outLength = ratio > 1.01 ? Math.floor(inputFloat.length / ratio) : inputFloat.length;
        const pcm16 = new Int16Array(outLength);

        for (let i = 0; i < outLength; i++) {
          let sample = 0;
          if (ratio > 1.01) {
            const start = Math.floor(i * ratio);
            const end = Math.min(inputFloat.length, Math.floor((i + 1) * ratio));
            const count = Math.max(1, end - start);
            for (let j = start; j < end; j++) {
              sample += inputFloat[j];
            }
            sample /= count;
          } else {
            sample = inputFloat[i];
          }
          const clamped = Math.max(-1, Math.min(1, sample));
          pcm16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
        }

        const bytes = new Uint8Array(pcm16.buffer);
        let bin = '';
        for (let i = 0; i < bytes.length; i++) {
          bin += String.fromCharCode(bytes[i]);
        }
        activeWs.send(JSON.stringify({ type: 'audio', data: btoa(bin) }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            type?: string;
            data?: string;
            text?: string;
            error?: string;
          };
          if (msg.type === 'ready') {
            receivedReady = true;
            setVoiceStatus('listening');
            if (initialTextPrompt && initialTextPrompt.trim() && ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'text', text: initialTextPrompt.trim() }));
            }
          } else if (msg.type === 'audio' && msg.data) {
            setVoiceStatus('speaking');
            enqueueLivePcmAudio(msg.data);
          } else if (msg.type === 'input_transcript' && msg.text) {
            voiceTranscriptBufferRef.current.user += msg.text;
            setVoiceInputTranscript(voiceTranscriptBufferRef.current.user.trim());
          } else if (msg.type === 'output_transcript' && msg.text) {
            voiceTranscriptBufferRef.current.model += msg.text;
            setVoiceOutputTranscript(voiceTranscriptBufferRef.current.model.trim());
          } else if (msg.type === 'interrupted') {
            interruptVoicePlayback();
            const partialUser = voiceTranscriptBufferRef.current.user.trim();
            const partialModel = voiceTranscriptBufferRef.current.model.trim();
            if (partialUser || partialModel) {
              setVoiceTurns((prev) => [
                ...prev,
                ...(partialUser ? [{ id: `vu-${Date.now()}-${Math.random()}`, role: 'user' as const, text: partialUser }] : []),
                ...(partialModel ? [{ id: `va-${Date.now()}-${Math.random()}`, role: 'assistant' as const, text: partialModel, feedback: null }] : []),
              ]);
              voiceTranscriptBufferRef.current = { user: '', model: '' };
              setVoiceInputTranscript('');
              setVoiceOutputTranscript('');
            }
            setVoiceStatus('listening');
          } else if (msg.type === 'turn_complete') {
            const spokenUser = voiceTranscriptBufferRef.current.user.trim();
            const spokenModel = voiceTranscriptBufferRef.current.model.trim();
            if (spokenUser || spokenModel) {
              setVoiceTurns((prev) => [
                ...prev,
                ...(spokenUser ? [{ id: `vu-${Date.now()}-${Math.random()}`, role: 'user' as const, text: spokenUser }] : []),
                ...(spokenModel ? [{ id: `va-${Date.now()}-${Math.random()}`, role: 'assistant' as const, text: spokenModel, feedback: null }] : []),
              ]);
              const targetVoiceChat = chats.find((c) => c.id === activeChatId);
              const isFirstVoiceTurn = Boolean(targetVoiceChat && targetVoiceChat.messages.length === 0);
              setChats((prev) =>
                prev.map((c) => {
                  if (c.id !== activeChatId) return c;
                  const nextMsgs = [...c.messages];
                  if (spokenUser) {
                    nextMsgs.push({ role: 'user', content: spokenUser });
                  }
                  if (spokenModel) {
                    nextMsgs.push({
                      role: 'assistant',
                      content: spokenModel,
                      modelBadge: `Google Live (${targetVoice})`,
                    });
                  }
                  return {
                    ...c,
                    title: c.messages.length === 0 ? buildOptimisticChatTitle(spokenUser || spokenModel) : c.title,
                    updatedAt: t.justNow,
                    messages: nextMsgs,
                  };
                })
              );
              if (isFirstVoiceTurn && (spokenUser || spokenModel)) {
                generateSmartChatTitle(activeChatId, spokenUser, spokenModel);
              }
            }
            voiceTranscriptBufferRef.current = { user: '', model: '' };
            setVoiceInputTranscript('');
            setVoiceOutputTranscript('');
          } else if (msg.type === 'error') {
            setVoiceStatus('error');
            setVoiceError(msg.error || 'Koneksi suara Google Live terganggu.');
          }
        } catch {
          // ignore invalid frame
        }
      };

      ws.onerror = () => {
        if (voiceWsRef.current !== ws) return;
        setVoiceStatus('error');
        setVoiceError('Gagal terhubung ke layanan suara Google Live.');
      };

      ws.onclose = () => {
        if (voiceWsRef.current !== ws) return;
        if (!receivedReady) {
          setVoiceStatus('error');
          setVoiceError((prev) => prev || 'Koneksi suara Google Live terputus sebelum siap. Silakan coba lagi.');
          return;
        }
        setVoiceStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
      };
    } catch {
      setVoiceStatus('error');
      setVoiceError('Perangkat audio tidak mendukung Google Live Voice.');
    }
  };

  const toggleVoiceMute = () => {
    const next = !isVoiceMuted;
    setIsVoiceMuted(next);
    voiceMutedRef.current = next;
    if (voiceMediaStreamRef.current) {
      for (const track of voiceMediaStreamRef.current.getAudioTracks()) {
        track.enabled = !next;
      }
    }
    if (next) {
      setVoiceMicLevel(0);
    }
  };

  const sendVoiceTextPrompt = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = voiceTextInput.trim();
    if (!clean || !voiceWsRef.current || voiceWsRef.current.readyState !== WebSocket.OPEN) return;
    interruptVoicePlayback();
    voiceTranscriptBufferRef.current.user = clean;
    voiceTranscriptBufferRef.current.model = '';
    setVoiceInputTranscript(clean);
    setVoiceOutputTranscript('');
    voiceWsRef.current.send(JSON.stringify({ type: 'text', text: clean }));
    setVoiceTextInput('');
  };

  const handlePlayTts = async (text: string, idx: number) => {
    setTtsErrorMsg('');
    if (playingTtsIdx === idx) {
      ttsAudioRef.current?.pause();
      ttsAudioRef.current = null;
      setPlayingTtsIdx(null);
      return;
    }

    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      ttsAudioRef.current = null;
    }
    setPlayingTtsIdx(null);
    setTtsLoadingIdx(idx);

    try {
      const res = await fetch(resolveApiUrl('/api/gemini/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          lang: language,
          voiceName: selectedGoogleVoice,
        }),
      });
      const data = await parseJsonApiResponse<{ audioBase64?: string; mimeType?: string; error?: string }>(res);
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || 'Gagal memutar suara Google.');
      }

      const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
      ttsAudioRef.current = audio;
      setPlayingTtsIdx(idx);
      audio.onended = () => {
        setPlayingTtsIdx((cur) => (cur === idx ? null : cur));
        ttsAudioRef.current = null;
      };
      audio.onerror = () => {
        setPlayingTtsIdx(null);
        ttsAudioRef.current = null;
      };
      await audio.play();
    } catch (err: unknown) {
      setTtsErrorMsg(err instanceof Error ? err.message : 'Gagal menghasilkan suara Google.');
      setPlayingTtsIdx(null);
    } finally {
      setTtsLoadingIdx(null);
    }
  };

  useEffect(() => {
    return () => {
      stopVoiceChat(true);
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
      }
    };
  }, []);

  const handleUploadIntegratedFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const newFiles: Array<{
      id: string;
      name: string;
      source: 'outlook' | 'onedrive' | 'word' | 'excel' | 'powerpoint';
      sizeLabel: string;
      content: string;
      updatedAt: string;
    }> = [];

    for (const file of Array.from(fileList)) {
      const lower = file.name.toLowerCase();
      let source: 'outlook' | 'onedrive' | 'word' | 'excel' | 'powerpoint' =
        searchSourceFilter !== 'all' ? searchSourceFilter : 'onedrive';
      if (lower.endsWith('.doc') || lower.endsWith('.docx') || lower.endsWith('.rtf')) {
        source = 'word';
      } else if (lower.endsWith('.xls') || lower.endsWith('.xlsx') || lower.endsWith('.csv')) {
        source = 'excel';
      } else if (lower.endsWith('.ppt') || lower.endsWith('.pptx')) {
        source = 'powerpoint';
      } else if (lower.endsWith('.eml') || lower.endsWith('.msg')) {
        source = 'outlook';
      }

      const isTextReadable = /\.(txt|md|csv|json|eml|html|xml|log)$/i.test(lower) || file.type.startsWith('text/');
      let content = '';
      if (isTextReadable) {
        try {
          content = (await file.text()).slice(0, 12000);
        } catch {
          content = '';
        }
      }

      const kb = Math.max(1, Math.round(file.size / 1024));
      newFiles.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        source,
        sizeLabel: kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
        content,
        updatedAt: 'Baru saja',
      });
    }

    setIntegratedFiles((prev) => {
      const updated = [...newFiles, ...prev];
      localStorage.setItem('nusa_search_files', JSON.stringify(updated));
      return updated;
    });
    e.target.value = '';
  };

  // Persist signed-in account cleanly
  const completeSignIn = (account: AccountUser) => {
    if (activeAccount?.email) {
      const prevKey = activeAccount.email.trim().toLowerCase();
      safeStorageSet('nusa_wallpaper_' + prevKey, currentWallpaper);
      safeStorageSet('nusa_custom_wallpapers_' + prevKey, JSON.stringify(customWallpapers));
      if (userPersona) {
        safeStorageSet('nusa_user_persona_' + prevKey, JSON.stringify(userPersona));
      }
    }
    const nextKey = account.email.trim().toLowerCase();
    setActiveAccount(account);
    safeStorageSet('nusa_active_user', JSON.stringify(account));
    let savedWp: string | null = null;
    try {
      savedWp = localStorage.getItem('nusa_wallpaper_' + nextKey);
    } catch {
      savedWp = null;
    }
    setCurrentWallpaper(savedWp || '');
    try {
      const savedCustomRaw = localStorage.getItem('nusa_custom_wallpapers_' + nextKey);
      setCustomWallpapers(savedCustomRaw ? JSON.parse(savedCustomRaw) : []);
    } catch {
      setCustomWallpapers([]);
    }
    try {
      const savedPersonaRaw = localStorage.getItem('nusa_user_persona_' + nextKey);
      setUserPersona(savedPersonaRaw ? JSON.parse(savedPersonaRaw) : null);
    } catch {
      setUserPersona(null);
    }
    setSessionAccounts((prev) => {
      const exists = prev.some((a) => a.email === account.email && a.provider === account.provider);
      const updated = exists ? prev : [account, ...prev];
      safeStorageSet('nusa_session_accounts', JSON.stringify(updated));
      return updated;
    });
    setLoginView('main');
    setLoginEmail('');
    setLoginPassword('');
    setLoginName('');
    setLoginError('');
    safeStorageSet('nusa_has_started', 'true');
    setGuestMode(false);
    setShowLoginScreen(false);
    setShowWelcomeScreen(false);
    setShowOnboarding(true);
  };

  const currentProfileAvatar = activeAccount ? activeAccount.avatar || '' : guestAvatar;

  const handleUpdateProfileAvatar = (avatarDataUrl: string) => {
    if (activeAccount) {
      const updatedAccount: AccountUser = { ...activeAccount, avatar: avatarDataUrl || undefined };
      setActiveAccount(updatedAccount);
      safeStorageSet('nusa_active_user', JSON.stringify(updatedAccount));
      setSessionAccounts((prev) => {
        const updatedList = prev.map((a) =>
          a.email === activeAccount.email && a.provider === activeAccount.provider ? updatedAccount : a
        );
        safeStorageSet('nusa_session_accounts', JSON.stringify(updatedList));
        return updatedList;
      });
    } else {
      setGuestAvatar(avatarDataUrl);
      if (avatarDataUrl) {
        safeStorageSet('nusa_guest_avatar', avatarDataUrl);
      } else {
        safeStorageRemove('nusa_guest_avatar');
      }
    }
    setSettingsDetailNotice(
      avatarDataUrl ? 'Foto profil berhasil diperbarui.' : 'Foto profil dikembalikan ke bawaan.'
    );
  };

  const resetGuestWorkspace = () => {
    chatAbortedRef.current = true;
    if (chatWaitCancelRef.current) {
      chatWaitCancelRef.current();
      chatWaitCancelRef.current = null;
    }
    if (chatAbortControllerRef.current) {
      chatAbortControllerRef.current.abort();
      chatAbortControllerRef.current = null;
    }
    activeGenerateChatIdRef.current = null;
    setIsGenerating(false);
    stopVoiceChat(false);
    const freshId = String(Date.now());
    setChats([{ id: freshId, title: t.newConversationTitle, updatedAt: t.justNow, messages: [] }]);
    setActiveChatId(freshId);
    setRenamingChatId(null);
    setRenameChatDraft('');
    setInputMessage('');
    setAttachedImage(null);
    setHistorySearch('');
    setVoiceTurns([]);
    setVoiceInputTranscript('');
    setVoiceOutputTranscript('');
    setActiveTab('chat');
  };

  const handleExitGuestMode = () => {
    safeStorageSet('nusa_has_started', 'true');
    setCurrentWallpaper('');
    setCustomWallpapers([]);
    setUserPersona(null);
    resetGuestWorkspace();
    setShowProfileFlyout(false);
    setShowMoreMenu(false);
    setShowSettingsModal(false);
    setGuestMode(false);
    setLoginView('main');
    setCaptchaVerified(false);
    setCaptchaErrorHighlight(false);
    setCaptchaResetSignal((n) => n + 1);
    setLoginError('');
    setShowWelcomeScreen(false);
    setShowLoginScreen(true);
  };

  const handleRenameChat = (chatId: string, nextTitle: string) => {
    const cleaned = nextTitle.trim();
    if (cleaned) {
      setChats((prev) =>
        prev.map((c) => (c.id === chatId ? { ...c, title: cleaned } : c))
      );
    }
    setRenamingChatId(null);
    setRenameChatDraft('');
  };

  const handleDeleteChat = (chatId: string) => {
    if (renamingChatId === chatId) {
      setRenamingChatId(null);
      setRenameChatDraft('');
    }
    setChats((prev) => {
      const filtered = prev.filter((c) => c.id !== chatId);
      if (filtered.length === 0) {
        const freshId = String(Date.now());
        setActiveChatId(freshId);
        return [{ id: freshId, title: t.newConversationTitle, updatedAt: t.justNow, messages: [] }];
      }
      if (activeChatId === chatId) setActiveChatId(filtered[0].id);
      return filtered;
    });
  };

  const handleUploadCustomWallpaper = async (file: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          try {
            const maxDim = 1600;
            let { width, height } = img;
            if (width > maxDim || height > maxDim) {
              const scale = Math.min(maxDim / width, maxDim / height);
              width = Math.max(1, Math.round(width * scale));
              height = Math.max(1, Math.round(height * scale));
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              URL.revokeObjectURL(objectUrl);
              reject(new Error('Canvas context unavailable'));
              return;
            }
            ctx.drawImage(img, 0, 0, width, height);
            let output = canvas.toDataURL('image/jpeg', 0.84);
            if (output.length > 1_800_000) {
              output = canvas.toDataURL('image/jpeg', 0.7);
            }
            URL.revokeObjectURL(objectUrl);
            resolve(output);
          } catch (err) {
            URL.revokeObjectURL(objectUrl);
            reject(err);
          }
        };
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === 'string') resolve(reader.result);
            else reject(new Error('Failed to read image'));
          };
          reader.onerror = () => reject(new Error('Failed to read image'));
          reader.readAsDataURL(file);
        };
        img.src = objectUrl;
      });

      const baseName = file.name.replace(/\.[^/.]+$/, '').slice(0, 22) || t.customWallpaperLabel;
      const customEntry = {
        id: `custom-${Date.now()}`,
        name: baseName,
        url: dataUrl,
      };
      setCustomWallpapers((prev) => [customEntry, ...prev].slice(0, 4));
      setCurrentWallpaper(dataUrl);
      setSettingsDetailNotice(t.customWallpaperUpdated);
    } catch {
      setSettingsDetailNotice('Gagal memuat gambar wallpaper. Coba pilih gambar lain.');
    }
  };

  const handleSignOut = () => {
    safeStorageSet('nusa_has_started', 'true');
    if (activeAccount?.email) {
      const emailKey = activeAccount.email.trim().toLowerCase();
      safeStorageSet('nusa_wallpaper_' + emailKey, currentWallpaper);
      safeStorageSet('nusa_custom_wallpapers_' + emailKey, JSON.stringify(customWallpapers));
      if (userPersona) {
        safeStorageSet('nusa_user_persona_' + emailKey, JSON.stringify(userPersona));
      }
    }
    setActiveAccount(null);
    safeStorageRemove('nusa_active_user');
    setCurrentWallpaper('');
    setCustomWallpapers([]);
    setUserPersona(null);
    resetGuestWorkspace();
    setShowProfileFlyout(false);
    setShowMoreMenu(false);
    setShowSettingsModal(false);
    setGuestMode(false);
    setLoginView('main');
    setCaptchaVerified(false);
    setCaptchaErrorHighlight(false);
    setCaptchaResetSignal((n) => n + 1);
    setLoginError('');
    setShowWelcomeScreen(false);
    setShowLoginScreen(true);
  };

  const requireCaptchaBeforeProceed = (): boolean => {
    if (captchaVerified) return true;
    setCaptchaErrorHighlight(true);
    setLoginError('Selesaikan verifikasi CAPTCHA terlebih dahulu sebelum masuk.');
    return false;
  };

  const handleSsoClick = (provider: 'microsoft' | 'google' | 'apple') => {
    if (!requireCaptchaBeforeProceed()) return;
    setPendingProvider(provider);
    setLoginError('');
    setLoginName('');
    setLoginEmail('');
    setLoginView('sso-form');
  };

  const handleSsoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireCaptchaBeforeProceed()) return;
    if (!loginEmail.trim()) {
      setLoginError('Masukkan alamat email akun Anda.');
      return;
    }
    const displayName =
      loginName.trim() ||
      loginEmail
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    completeSignIn({
      name: displayName,
      email: loginEmail.trim(),
      provider: pendingProvider,
    });
  };

  const handleCreateAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireCaptchaBeforeProceed()) return;
    if (!loginName.trim() || !loginEmail.trim() || !loginPassword.trim()) {
      setLoginError('Lengkapi nama, email, dan kata sandi Anda.');
      return;
    }
    completeSignIn({
      name: loginName.trim(),
      email: loginEmail.trim(),
      provider: 'nusa',
    });
  };

  const detectOllamaModels = async (customUrl?: string) => {
    const cleanUrl = (customUrl ?? ollamaBaseUrl).trim().replace(/\/+$/, '');
    if (!cleanUrl || (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://'))) {
      setOllamaStatus('offline');
      setOllamaErrorMsg('URL Ollama harus diawali http:// atau https:// (contoh: http://localhost:11434).');
      return [] as string[];
    }
    setOllamaStatus('checking');
    setOllamaErrorMsg('');
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(`${cleanUrl}/api/tags`, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) {
        throw new Error(`Server lokal merespons status ${res.status}`);
      }
      const data = (await res.json()) as { models?: Array<{ name?: string }> };
      const names = (data.models || []).map((m) => m.name || '').filter(Boolean);
      setOllamaModels(names);
      if (names.length > 0) {
        setOllamaStatus('connected');
        if (!selectedOllamaModel || !names.includes(selectedOllamaModel)) {
          setSelectedOllamaModel(names[0]);
          localStorage.setItem('nusa_ollama_model', names[0]);
        }
      } else {
        setOllamaStatus('offline');
        setOllamaErrorMsg('Ollama aktif, tetapi belum ada model terpasang. Jalankan contoh: ollama pull llama3.2');
      }
      return names;
    } catch {
      setOllamaModels([]);
      setOllamaStatus('offline');
      setOllamaErrorMsg(
        `Tidak terhubung ke Ollama di ${cleanUrl}. Jalankan di perangkat Anda: OLLAMA_ORIGINS=* ollama serve`
      );
      return [] as string[];
    }
  };

  useEffect(() => {
    if (selectedEngine === 'local-ollama' && isProMember) {
      detectOllamaModels();
    }
  }, [selectedEngine, isProMember]);

  // Resolve authentic engine selection (zero fake/KW model spoofing)
  const resolveEngineParams = () => {
    switch (selectedEngine) {
      case 'flash-lite':
        return {
          mode: 'gemini' as const,
          model: 'gemini-3.1-flash-lite',
          label: 'Quick Response',
          deepThinking: false,
          isProOnly: false,
        };
      case 'think-deeper':
        return {
          mode: 'gemini' as const,
          model: 'gemini-4-hydrogen',
          label: 'Think Deeper',
          deepThinking: true,
          isProOnly: false,
        };
      case 'gemini-pro':
        return {
          mode: 'gemini' as const,
          model: 'gemini-4-neon',
          label: 'Gemini 4 Neon',
          deepThinking: false,
          isProOnly: true,
        };
      case 'gemini-deep':
        return {
          mode: 'gemini' as const,
          model: 'gemini-4-carbon',
          label: 'Gemini 4 Carbon',
          deepThinking: true,
          isProOnly: true,
        };
      case 'gemini-argon':
        return {
          mode: 'gemini' as const,
          model: 'gemini-4-argon',
          label: 'Gemini 4 Argon',
          deepThinking: true,
          isProOnly: true,
        };
      case 'local-ollama':
        return {
          mode: 'local' as const,
          model: selectedOllamaModel || 'ollama-local',
          label: selectedOllamaModel ? `AI Lokal · ${selectedOllamaModel}` : 'AI Lokal (Ollama)',
          deepThinking: false,
          isProOnly: true,
        };
      default:
        return {
          mode: 'gemini' as const,
          model: 'gemini-4-hydrogen',
          label: 'Auto',
          deepThinking: false,
          isProOnly: false,
        };
    }
  };

  const handleEngineSelectChange = (nextEngine: string) => {
    const proEngines = ['gemini-pro', 'gemini-deep', 'gemini-argon', 'local-ollama'];
    setShowEngineMenu(false);
    if (proEngines.includes(nextEngine) && !isProMember) {
      setProPromptNotice('Engine AI Pro & AI Lokal (Ollama) tersedia sebagai Bonus Donatur setelah berdonasi ke developer.');
      setShowUpgradeModal(true);
      return;
    }
    setProPromptNotice('');
    setSelectedEngine(nextEngine);
  };

  const buildOptimisticChatTitle = (rawMessage: string): string => {
    const clean = rawMessage.trim().toLowerCase();
    const isGreeting =
      /^(halo|hai|hi|hello|hey|selamat (pagi|siang|sore|malam)|pagi|siang|sore|malam|assalamualaikum|apa kabar|p|tes|test|yo|hola|konnichiwa|ohayou)[!?. ,]*$/i.test(
        clean
      );
    if (langCode === 'en') {
      return isGreeting ? 'Friendly opening chat' : 'New conversation';
    }
    if (langCode === 'es') {
      return isGreeting ? 'Saludo de apertura' : 'Nueva conversación';
    }
    if (langCode === 'ja') {
      return isGreeting ? '最初のあいさつ' : '新しい会話';
    }
    return isGreeting ? 'Percakapan pembuka' : 'Diskusi topik baru';
  };

  const generateSmartChatTitle = async (
    chatId: string,
    userMessage: string,
    assistantMessage = ''
  ) => {
    try {
      const res = await fetch(resolveApiUrl('/api/gemini/title'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userMessage,
          assistantMessage,
          language: langCode,
        }),
      });
      if (!res.ok || isHtmlOrMissingApiResponse(res)) return;
      const data = (await res.json()) as { title?: string };
      const generated = (data.title || '').trim();
      if (!generated) return;
      setChats((prev) =>
        prev.map((c) => (c.id === chatId ? { ...c, title: generated } : c))
      );
    } catch {
      // keep optimistic Copilot-style title
    }
  };

  const handleStopGeneration = () => {
    chatAbortedRef.current = true;
    try {
      chatAbortControllerRef.current?.abort();
    } catch {
      // ignore
    }
    chatAbortControllerRef.current = null;
    if (chatWaitCancelRef.current) {
      chatWaitCancelRef.current();
      chatWaitCancelRef.current = null;
    }

    const pausedLabel =
      langCode === 'en'
        ? 'Response paused.'
        : langCode === 'es'
        ? 'Respuesta pausada.'
        : langCode === 'ja'
        ? '応答を一時停止しました。'
        : 'Respon dijeda.';

    const targetId = activeGenerateChatIdRef.current || activeChatId;
    setChats((prev) =>
      prev.map((c) => {
        if (c.id !== targetId || c.messages.length === 0) return c;
        const msgs = [...c.messages];
        const last = msgs[msgs.length - 1];
        if (last?.role === 'assistant') {
          msgs[msgs.length - 1] = {
            ...last,
            content: last.content.trim()
              ? `${last.content}\n\n*(${pausedLabel})*`
              : `*(${pausedLabel})*`,
          };
        }
        return { ...c, messages: msgs };
      })
    );
    setIsGenerating(false);
  };

  const handleSendMessage = async (e?: React.FormEvent, customPrompt?: string, editFromIndex?: number) => {
    if (e) e.preventDefault();
    const promptToSend = customPrompt || inputMessage;
    if ((!promptToSend.trim() && !attachedImage && typeof editFromIndex !== 'number') || isGenerating) return;

    const userEmail = activeAccount?.email || 'guest@nusa.ai';
    if (bannedEmails.includes(userEmail.toLowerCase())) {
      setProPromptNotice('Akun Anda telah ditangguhkan secara permanen karena pelanggaran berulang terhadap kebijakan konten (kata kasar/seksual).');
      return;
    }

    const userMsg = promptToSend;
    const userImg = attachedImage;
    if (!customPrompt) setInputMessage('');
    setAttachedImage(null);
    if (typeof editFromIndex === 'number') {
      setEditingPromptIdx(null);
      setEditingPromptText('');
    }

    const infraction = checkAbusiveOrSexual(userMsg);
    if (infraction) {
      const newCount = (infractionCounts[userEmail.toLowerCase()] || 0) + 1;
      setInfractionCounts((prev) => ({ ...prev, [userEmail.toLowerCase()]: newCount }));

      const logEntry = {
        id: Math.random().toString(36).slice(2, 9),
        email: userEmail,
        name: activeAccount?.name || 'Tamu',
        message: userMsg,
        timestamp: new Date().toLocaleTimeString(),
        infractionType: infraction,
      };
      setAbusiveLogs((prev) => [logEntry, ...prev]);

      if (newCount >= 3) {
        if (!bannedEmails.includes(userEmail.toLowerCase())) {
          setBannedEmails((prev) => [...prev, userEmail.toLowerCase()]);
        }
      }
    }

    const engine = resolveEngineParams();
    if (engine.isProOnly && !isProMember) {
      setProPromptNotice('Berikan donasi ke developer untuk membuka engine AI Pro atau AI Lokal (Ollama).');
      setShowUpgradeModal(true);
      return;
    }

    const targetChatId = activeChatId;
    const currentChat = chats.find((c) => c.id === targetChatId);
    const isEditing = typeof editFromIndex === 'number' && editFromIndex >= 0;
    const isFirstTurn = isEditing
      ? editFromIndex === 0
      : Boolean(currentChat && currentChat.messages.length === 0);

    const updatedChats = chats.map((c) => {
      if (c.id === targetChatId) {
        const baseMessages = isEditing ? c.messages.slice(0, editFromIndex) : c.messages;
        const preservedImage =
          isEditing && !userImg ? c.messages[editFromIndex]?.image : userImg || undefined;
        return {
          ...c,
          title: baseMessages.length === 0 ? buildOptimisticChatTitle(userMsg) : c.title,
          updatedAt: 'Baru saja',
          messages: [
            ...baseMessages,
            { role: 'user', content: userMsg, image: preservedImage },
            { role: 'assistant', content: '', modelBadge: engine.label },
          ],
        };
      }
      return c;
    });
    setChats(updatedChats);
    setIsGenerating(true);
    chatAbortedRef.current = false;
    activeGenerateChatIdRef.current = targetChatId;
    const abortController = new AbortController();
    chatAbortControllerRef.current = abortController;

    if (isFirstTurn && userMsg.trim()) {
      generateSmartChatTitle(targetChatId, userMsg);
    }

    const requestStartedAt = performance.now();
    const navConn = (
      navigator as unknown as {
        connection?: { effectiveType?: string; rtt?: number; downlink?: number };
      }
    ).connection;
    const isBrowserSlow =
      !navigator.onLine ||
      navConn?.effectiveType === 'slow-2g' ||
      navConn?.effectiveType === '2g' ||
      navConn?.effectiveType === '3g' ||
      (typeof navConn?.rtt === 'number' && navConn.rtt >= 400) ||
      (typeof navConn?.downlink === 'number' && navConn.downlink > 0 && navConn.downlink < 1.5);
    let minWaitMs = 0;
    let hasRevealedResponse = false;

    const updateTargetWaitFromTtfb = (_ttfbMs: number) => {
      minWaitMs = 0;
    };

    const waitRemainingCancellable = async (ms: number): Promise<boolean> => {
      if (ms <= 0) return !chatAbortedRef.current;
      await new Promise<void>((resolve) => {
        const tId = window.setTimeout(() => {
          chatWaitCancelRef.current = null;
          resolve();
        }, ms);
        chatWaitCancelRef.current = () => {
          window.clearTimeout(tId);
          resolve();
        };
      });
      return !chatAbortedRef.current;
    };

    const userIsGreeting = isGreetingInput(userMsg);

    const commitAssistantMessage = (
      text: string,
      badge: string,
      msgSources?: Array<{ title: string; uri: string }>
    ) => {
      if (chatAbortedRef.current) return;
      let cleanText = formatPlainAiText(text);
      if (!userIsGreeting) {
        cleanText = stripLeadingGreeting(cleanText);
      }
      setChats((prev) =>
        prev.map((c) => {
          if (c.id === targetChatId) {
            const msgs = [...c.messages];
            msgs[msgs.length - 1] = {
              role: 'assistant',
              content: cleanText,
              modelBadge: badge,
              sources: msgSources && msgSources.length > 0 ? msgSources : undefined,
            };
            return { ...c, messages: msgs };
          }
          return c;
        })
      );
    };

    try {
      const activeChat = updatedChats.find((c) => c.id === targetChatId);
      const historyToSend = (activeChat?.messages || []).slice(0, -1);

      // Authentic Browser-Direct Local Ollama Streaming
      if (engine.mode === 'local') {
        const targetLocalModel = selectedOllamaModel || ollamaModels[0];
        if (!targetLocalModel) {
          throw new Error(
            `AI Lokal Ollama belum terhubung di ${ollamaBaseUrl}. Jalankan "OLLAMA_ORIGINS=* ollama serve" di perangkat Anda dan pastikan model sudah diunduh (misal: "ollama pull llama3.2").`
          );
        }

        const ollamaMessages = historyToSend.map((m) => {
          const entry: { role: string; content: string; images?: string[] } = {
            role: m.role === 'assistant' ? 'assistant' : 'user',
            content: m.content,
          };
          if (m.image) {
            entry.images = [m.image.includes(',') ? m.image.split(',')[1] : m.image];
          }
          return entry;
        });

        const cleanUrl = ollamaBaseUrl.trim().replace(/\/+$/, '');
        const res = await fetch(`${cleanUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: abortController.signal,
          body: JSON.stringify({
            model: targetLocalModel,
            messages: ollamaMessages,
            stream: true,
          }),
        });
        updateTargetWaitFromTtfb(performance.now() - requestStartedAt);

        if (!res.ok || !res.body) {
          throw new Error(`Gagal menjalankan model lokal "${targetLocalModel}" di ${cleanUrl} (Status ${res.status}).`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';
        const localBadge = `AI Lokal · ${targetLocalModel}`;

        while (!chatAbortedRef.current) {
          const { value, done } = await reader.read();
          if (done || chatAbortedRef.current) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            const parsed = JSON.parse(trimmed) as {
              message?: { content?: string };
              error?: string;
            };
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.message?.content) {
              accumulated += parsed.message.content;
              if (
                !chatAbortedRef.current &&
                performance.now() - requestStartedAt >= minWaitMs &&
                accumulated.trim().length > 0
              ) {
                hasRevealedResponse = true;
                commitAssistantMessage(accumulated, localBadge);
              }
            }
          }
        }

        if (chatAbortedRef.current) return;
        if (!accumulated) {
          throw new Error('Model lokal tidak mengembalikan teks.');
        }

        if (!hasRevealedResponse) {
          const remainingWait = Math.max(0, minWaitMs - (performance.now() - requestStartedAt));
          const ok = await waitRemainingCancellable(remainingWait);
          if (!ok) return;
        }
        commitAssistantMessage(accumulated, localBadge);
        if (isFirstTurn) {
          generateSmartChatTitle(targetChatId, userMsg, accumulated);
        }
        return;
      }

      // Authentic Cloud Gemini 4 / Flash Lite Streaming (+ Real-Time Google Search & Deep Domain Expertise)
      const instructionParts = [
        'Kamu adalah Nusa AI, asisten kecerdasan buatan serbaguna yang sangat cerdas, analitis, akurat, jujur, beradab, dan responsif.',
        t.aiLanguageHint,
        'Kamu terintegrasi langsung dengan Google Search real-time dan memiliki penalaran teknis mendalam. Jika pengguna menyebut seri/kode HP atau perangkat apa pun (termasuk kode singkat seperti "y05" untuk HP Vivo Y05, "y03", "a06", "14c", dll.), WAJIB gunakan Google Search terlebih dahulu untuk memverifikasi spesifikasi resmi (chipset/SoC, CPU/GPU, fabrikasi nm, RAM & tipe storage eMMC/UFS, layar, baterai, sensor kamera, OS/UI) serta keluhan nyata pengguna. Saat membahas masalah HP, bedah akar penyebab secara mendalam (bug OS/Funtouch/HyperOS/One UI, manajemen RAM/eMMC bottleneck, thermal throttling vs kerusakan hardware seperti LCD/touch, IC/port charger, baterai, modul sinyal) dan berikan solusi terstruktur dari tahap aman hingga teknis servis. Untuk topik lainnya (coding, sains, otomotif, gaming, bisnis, berita, data terkini), selalu berikan analisis komprehensif, mendalam, dan terverifikasi fakta. PENTING: Jangan pernah gunakan simbol "**" atau "##" / "###" dalam jawaban; tulis dalam teks biasa yang bersih dan rapi.',
        userIsGreeting
          ? 'Pengguna sedang menyapa. Balas sapaan dengan ramah menggunakan kata sapaan seperti Halo (beserta nama panggilan jika tersedia).'
          : 'Pengguna sedang bertanya atau meminta informasi (bukan menyapa). DILARANG memulai jawaban dengan kata "Halo", "Hai", "Hi", atau sapaan pembuka apa pun; langsung berikan inti jawaban.',
      ];
      if (activeAccount && userPersona) {
        const personaDetails = [
          userPersona.nickname ? `Nama panggilan pengguna: ${userPersona.nickname}` : '',
          userPersona.primaryGoal ? `Tujuan utama: ${userPersona.primaryGoal}` : '',
          userPersona.vibe ? `Gaya bahasa (vibe) yang disukai: ${userPersona.vibe}` : '',
          userPersona.language ? `Bahasa pilihan sehari-hari: ${userPersona.language}` : '',
          userPersona.interests?.length ? `Minat utama: ${userPersona.interests.join(', ')}` : '',
          userPersona.depth ? `Kedalaman jawaban: ${userPersona.depth}` : '',
          userPersona.role ? `Peran AI yang diinginkan: ${userPersona.role}` : '',
          userPersona.outputFormat ? `Format output favorit: ${userPersona.outputFormat}` : '',
          userPersona.activeTime ? `Kebiasaan waktu aktif: ${userPersona.activeTime}` : '',
        ].filter(Boolean);
        if (personaDetails.length > 0) {
          instructionParts.push(`Profil personalisasi pengguna: ${personaDetails.join(' | ')}.`);
        }
      } else if (activeAccount?.name) {
        instructionParts.push(`Nama pengguna: ${activeAccount.name}.`);
      }
      if (aiToneStyle === 'creative') {
        instructionParts.push('Gunakan gaya bahasa yang kreatif, ekspresif, dan kaya ide.');
      } else if (aiToneStyle === 'precise') {
        instructionParts.push('Berikan jawaban yang ringkas, langsung ke inti, dan presisi tinggi.');
      }
      if (customizeAiEnabled && customInstructions.trim()) {
        instructionParts.push(`Instruksi khusus pengguna: ${customInstructions.trim()}`);
      }
      if (savedMemoryEnabled && savedMemories.length > 0) {
        instructionParts.push(`Memori tersimpan tentang pengguna: ${savedMemories.join('; ')}`);
      }

      const res = await fetch(resolveApiUrl('/api/gemini/chat/stream'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: abortController.signal,
        body: JSON.stringify({
          messages: historyToSend,
          model: engine.model,
          enableWebSearch: webSearchPersonalization,
          deepThinking: engine.deepThinking,
          systemInstruction: instructionParts.join(' '),
        }),
      });
      updateTargetWaitFromTtfb(performance.now() - requestStartedAt);

      if (isHtmlOrMissingApiResponse(res)) {
        throw new Error(
          'Layanan API AI belum aktif di hosting statis ini (GitHub Pages / Firebase Hosting). Deploy dengan server/serverless (Vercel, Netlify, Cloud Run) atau atur VITE_API_BASE_URL.'
        );
      }
      if (!res.ok || !res.body) {
        throw new Error('Gagal terhubung ke stream real-time Nusa AI.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let accumulated = '';
      let sources: Array<{ title: string; uri: string }> = [];

      while (!chatAbortedRef.current) {
        const { value, done } = await reader.read();
        if (done || chatAbortedRef.current) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (chatAbortedRef.current) break;
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;
          const payload = JSON.parse(jsonStr);
          if (payload.error) throw new Error(payload.error);
          if (Array.isArray(payload.sources) && payload.sources.length > 0) {
            sources = payload.sources;
          }
          if (payload.text) {
            accumulated += payload.text;
          }
          if (
            !chatAbortedRef.current &&
            (payload.text || (Array.isArray(payload.sources) && payload.sources.length > 0)) &&
            performance.now() - requestStartedAt >= minWaitMs &&
            accumulated.trim().length > 0
          ) {
            hasRevealedResponse = true;
            commitAssistantMessage(accumulated, engine.label, sources);
          }
        }
      }

      if (chatAbortedRef.current) return;
      if (!accumulated) {
        throw new Error('Tidak ada respons yang diterima dari model.');
      }

      if (!hasRevealedResponse) {
        const remainingWait = Math.max(0, minWaitMs - (performance.now() - requestStartedAt));
        const ok = await waitRemainingCancellable(remainingWait);
        if (!ok) return;
      }
      commitAssistantMessage(accumulated, engine.label, sources);
      if (isFirstTurn) {
        generateSmartChatTitle(targetChatId, userMsg, accumulated);
      }
    } catch (err: unknown) {
      if (chatAbortedRef.current || (err instanceof DOMException && err.name === 'AbortError')) {
        return;
      }
      const errorMsg = err instanceof Error ? err.message : 'Gagal menghasilkan respons.';
      setChats((prev) =>
        prev.map((c) => {
          if (c.id === targetChatId) {
            const msgs = [...c.messages];
            msgs[msgs.length - 1] = { role: 'assistant', content: `⚠️ ${errorMsg}`, modelBadge: engine.label };
            return { ...c, messages: msgs };
          }
          return c;
        })
      );
    } finally {
      chatAbortControllerRef.current = null;
      chatWaitCancelRef.current = null;
      activeGenerateChatIdRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!imagePrompt.trim() || isGeneratingImage) return;
    setIsGeneratingImage(true);
    setImageError('');
    setImageStatus('Menghubungkan ke engine gambar secara real-time...');
    try {
      const statusTimer = setTimeout(() => setImageStatus('Merender detail visual dan pencahayaan...'), 1200);
      const res = await fetch(resolveApiUrl('/api/gemini/image'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imagePrompt,
          aspectRatio: imageAspectRatio,
          style: imageStyle,
          imageModel,
          imageSize,
        }),
      });
      clearTimeout(statusTimer);
      const data = await parseJsonApiResponse<{ success?: boolean; imageUrl?: string; modelUsed?: string; error?: string }>(res);
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Gagal menghasilkan foto.');
      }
      if (data.success && data.imageUrl) {
        const nextImageUrl = data.imageUrl;
        setGeneratedImages((prev) => [
          {
            id: 'img-' + Date.now(),
            url: nextImageUrl,
            prompt: imagePrompt,
            model: data.modelUsed || imageModel,
          },
          ...prev,
        ]);
        setImagePrompt('');
      }
    } catch (err: unknown) {
      setImageError(err instanceof Error ? err.message : 'Gagal membuat foto.');
    } finally {
      setIsGeneratingImage(false);
      setImageStatus('');
    }
  };

  // Real-Time Pustaka Document/Presentation/Workbook/Page Creation
  const handleCreatePustakaItem = async () => {
    if (!pustakaModalType || !pustakaPrompt.trim() || isCreatingPustaka) return;
    setIsCreatingPustaka(true);
    setPustakaError('');
    const typeLabels: Record<'dokumen' | 'presentasi' | 'buku-kerja' | 'halaman', string> = {
      dokumen: 'Dokumen terstruktur lengkap dengan judul, ringkasan, dan bagian isi',
      presentasi: 'Outline slide presentasi (Slide 1 sampai Slide 8) lengkap dengan poin utama dan catatan pembicara',
      'buku-kerja': 'Tabel buku kerja terstruktur (kolom, baris data, dan ringkasan perhitungan dalam format Markdown)',
      halaman: 'Halaman catatan kolaboratif yang rapi, terstruktur, dan siap dibagikan',
    };

    try {
      const res = await fetch(resolveApiUrl('/api/gemini/chat/stream'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gemini-4-hydrogen',
          provider: 'gemini',
          messages: [
            {
              role: 'user',
              content: `${t.aiLanguageHint}\nBuat ${typeLabels[pustakaModalType]} untuk topik: "${pustakaPrompt.trim()}". Mulai langsung dengan konten yang rapi.`,
            },
          ],
        }),
      });
      if (isHtmlOrMissingApiResponse(res)) {
        throw new Error('Layanan API AI memerlukan server/serverless aktif (Vercel, Netlify, atau Cloud Run).');
      }
      if (!res.ok || !res.body) throw new Error('Gagal membuat konten Pustaka.');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let content = '';
      const newId = 'lib-' + Date.now();
      const titleSnapshot = pustakaPrompt.trim().slice(0, 48);
      const typeSnapshot = pustakaModalType;

      setLibraryItems((prev) => [
        {
          id: newId,
          type: typeSnapshot,
          title: titleSnapshot,
          content: '',
          shared: false,
          createdAt: t.justNow,
        },
        ...prev,
      ]);
      setSelectedLibraryItemId(newId);
      setPustakaModalType(null);
      setPustakaPrompt('');

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = JSON.parse(line.slice(6).trim() || '{}');
          if (payload.error) throw new Error(payload.error);
          if (payload.text) {
            content += payload.text;
            const cleanContent = formatPlainAiText(content);
            setLibraryItems((prev) => prev.map((it) => (it.id === newId ? { ...it, content: cleanContent } : it)));
          }
        }
      }
    } catch (err: unknown) {
      setPustakaError(err instanceof Error ? err.message : 'Gagal membuat konten.');
    } finally {
      setIsCreatingPustaka(false);
    }
  };

  // Real-Time Buku Catatan AI Assistant
  const handleNotebookAiAssist = async (notebookId: string) => {
    const nb = notebooks.find((n) => n.id === notebookId);
    if (!nb || isAssistingNotebook) return;
    setIsAssistingNotebook(true);
    try {
      const res = await fetch(resolveApiUrl('/api/gemini/chat/stream'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gemini-4-hydrogen',
          provider: 'gemini',
          messages: [
            {
              role: 'user',
              content: nb.content.trim()
                ? `${t.aiLanguageHint}\nKembangkan dan rapikan catatan berjudul "${nb.title}" berikut ini dengan poin-poin penting:\n\n${nb.content}`
                : `${t.aiLanguageHint}\nBuat kerangka catatan awal yang terstruktur untuk topik "${nb.title}".`,
            },
          ],
        }),
      });
      if (isHtmlOrMissingApiResponse(res)) {
        throw new Error('Layanan API AI memerlukan server/serverless aktif (Vercel, Netlify, atau Cloud Run).');
      }
      if (!res.ok || !res.body) throw new Error('Gagal memanggil NUSA AI.');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let appended = nb.content.trim() ? `${nb.content.trim()}\n\n--- NUSA AI ---\n` : '';
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const payload = JSON.parse(line.slice(6).trim() || '{}');
          if (payload.text) {
            appended += payload.text;
            const cleanAppended = formatPlainAiText(appended);
            setNotebooks((prev) =>
              prev.map((n) => (n.id === notebookId ? { ...n, content: cleanAppended, updatedAt: t.justNow } : n))
            );
          }
        }
      }
    } finally {
      setIsAssistingNotebook(false);
    }
  };

  const handleStartLearnSession = (promptText: string) => {
    const newChatId = String(Date.now());
    setChats((prev) => [
      { id: newChatId, title: buildOptimisticChatTitle(promptText), updatedAt: t.justNow, messages: [] },
      ...prev,
    ]);
    setActiveChatId(newChatId);
    setActiveTab('chat');
    setTimeout(() => {
      handleSendMessage(undefined, promptText);
    }, 50);
  };

  const handleGenerateVideo = async () => {
    if (!videoPrompt.trim() || isGeneratingVideo) return;
    if ((videoMode === 'omni' || videoMode === 'veo') && !isProMember) {
      setProPromptNotice('Render video Omni & Veo HD tersedia sebagai Bonus Donatur. Mode Storyboard tetap gratis.');
      setShowUpgradeModal(true);
      return;
    }
    setIsGeneratingVideo(true);
    setVideoError('');

    if (videoMode === 'storyboard') {
      const newVidId = 'vid-' + Date.now();
      const promptSnapshot = videoPrompt;
      setVideoStatus('Streaming skrip storyboard secara real-time...');
      setGeneratedVideos((prev) => [
        {
          id: newVidId,
          url: '',
          prompt: promptSnapshot,
          storyboard: '',
          model: 'Gemini 4 Real-Time Storyboard',
        },
        ...prev,
      ]);
      setVideoPrompt('');

      try {
        const res = await fetch(resolveApiUrl('/api/gemini/video/stream'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: promptSnapshot,
            duration: videoDuration,
            motionStyle: videoMotion,
            aspectRatio: videoAspectRatio,
          }),
        });
        if (isHtmlOrMissingApiResponse(res)) {
          throw new Error('Layanan API AI memerlukan server/serverless aktif (Vercel, Netlify, atau Cloud Run).');
        }
        if (!res.ok || !res.body) throw new Error('Gagal memulai stream storyboard.');
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n\n');
          buffer = lines.pop() || '';
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const payload = JSON.parse(line.slice(6).trim() || '{}');
            if (payload.error) throw new Error(payload.error);
            if (payload.text) {
              accumulated += payload.text;
              setGeneratedVideos((prev) =>
                prev.map((v) => (v.id === newVidId ? { ...v, storyboard: accumulated } : v))
              );
            }
          }
        }
      } catch (err: unknown) {
        setVideoError(err instanceof Error ? err.message : 'Gagal membuat storyboard.');
      } finally {
        setIsGeneratingVideo(false);
        setVideoStatus('');
      }
      return;
    }

    // Omni / Veo Real-Time Video Render
    let elapsed = 0;
    setVideoStatus(`Memproses video ${videoMode.toUpperCase()} secara real-time (0d)...`);
    const timer = setInterval(() => {
      elapsed += 1;
      setVideoStatus(`Merender frame ${videoMode.toUpperCase()} (${elapsed}d)...`);
    }, 1000);

    try {
      const res = await fetch(resolveApiUrl('/api/gemini/video'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: videoPrompt,
          duration: videoDuration,
          motionStyle: videoMotion,
          aspectRatio: videoAspectRatio,
          mode: videoMode,
          referenceImage: videoRefImage,
        }),
      });
      const data = await parseJsonApiResponse<{ success?: boolean; previewVideoUrl?: string; storyboard?: string; modelUsed?: string; error?: string }>(res);
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Gagal menghasilkan video.');
      }
      if (data.success) {
        setGeneratedVideos((prev) => [
          {
            id: 'vid-' + Date.now(),
            url: data.previewVideoUrl || '',
            prompt: videoPrompt,
            storyboard: data.storyboard || '',
            model: data.modelUsed || 'gemini-omni-1.2-flash',
          },
          ...prev,
        ]);
        setVideoPrompt('');
        setVideoRefImage(null);
      }
    } catch (err: unknown) {
      setVideoError(err instanceof Error ? err.message : 'Gagal membuat video.');
    } finally {
      clearInterval(timer);
      setIsGeneratingVideo(false);
      setVideoStatus('');
    }
  };

  const activeChat = chats.find((c) => c.id === activeChatId) || chats[0];

  // =====================================================================
  // 0. BOOT SPLASH SCREEN (EXACT SEQUENCE MATCHING VIDEO ATTACHMENT)
  // =====================================================================
  if (isBooting) {
    return <NusaBootScreen onComplete={() => setIsBooting(false)} />;
  }

  // =====================================================================
  // 0.5. 10-STEP ONBOARDING QUESTIONNAIRE SCREEN
  // =====================================================================
  if (showOnboarding) {
    return (
      <NusaOnboardingScreen
        initialName={userPersona?.nickname || (activeAccount ? activeAccount.name : '')}
        onComplete={(persona, initialPrompt) => {
          setUserPersona(persona);
          try {
            localStorage.setItem('nusa_user_persona', JSON.stringify(persona));
            if (activeAccount?.email) {
              localStorage.setItem(
                'nusa_user_persona_' + activeAccount.email.trim().toLowerCase(),
                JSON.stringify(persona)
              );
            }
          } catch {
            // ignore
          }
          setShowOnboarding(false);
          if (initialPrompt) {
            handleSendMessage(undefined, initialPrompt);
          }
        }}
        onSkip={() => {
          setShowOnboarding(false);
        }}
      />
    );
  }

  // =====================================================================
  // 1. WELCOME SCREEN ("Selamat datang di Nusa AI" + Logo + Tombol Mulai)
  // =====================================================================
  if (!activeAccount && !guestMode && showWelcomeScreen && !showLoginScreen) {
    return (
      <div className="min-h-[100dvh] w-full relative flex flex-col items-center justify-between overflow-hidden bg-[#0d0e12] text-gray-100 select-none">
        {/* Ambient atmospheric backdrop */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 30%, rgba(99, 102, 241, 0.18) 0%, rgba(20, 184, 166, 0.12) 35%, transparent 70%), linear-gradient(180deg, #0b0c10 0%, #11131a 50%, #0d0e12 100%)',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(115deg, rgba(255,255,255,0.03) 0%, transparent 40%, rgba(255,255,255,0.02) 41%, transparent 80%)',
          }}
        />

          {/* Top bar with subtle branding */}
        <div className="relative z-10 w-full p-6 sm:p-8 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={NUSA_LOGO} alt="Nusa AI" className="w-8 h-8 object-contain" />
            <span className="text-sm font-bold tracking-wider uppercase text-white/90">NUSA AI</span>
          </div>
        </div>

        {/* Centered Welcome Content */}
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="relative z-10 w-full max-w-xl mx-4 px-6 py-8 flex flex-col items-center text-center -mt-4 sm:-mt-8"
        >
          {/* Nusa AI Logo */}
          <div className="relative mb-6">
            <div className="absolute -inset-4 bg-gradient-to-r from-teal-500/25 via-indigo-500/30 to-purple-500/25 rounded-full blur-2xl pointer-events-none" />
            <img
              src={NUSA_LOGO}
              alt="Nusa AI Logo"
              className="relative w-24 h-24 sm:w-28 sm:h-28 object-contain drop-shadow-[0_8px_32px_rgba(99,102,241,0.45)]"
            />
          </div>

          {/* Heading: Selamat datang di Nusa AI */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white font-sans">
            {t.welcomeToNusaAi}
          </h1>

          {/* Subtitle */}
          <p className="text-sm sm:text-base text-gray-300 mt-4 max-w-md leading-relaxed font-sans">
            {t.startAppSubtitle}
          </p>

          {/* Feature unboxed inline metadata */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 text-xs text-gray-400 mt-6">
            <span>Obrolan Cerdas</span>
            <span aria-hidden="true" className="text-gray-600">·</span>
            <span>Google Search Real-Time</span>
            <span aria-hidden="true" className="text-gray-600">·</span>
            <span>Suara Real-Time</span>
            <span aria-hidden="true" className="text-gray-600">·</span>
            <span>AI Lokal Offline</span>
          </div>

          {/* Prominent "Mulai" Button (only Mulai button on Welcome Screen) */}
          <div className="mt-8 flex flex-col items-center gap-3 w-full sm:w-auto">
            <button
              onClick={() => {
                try {
                  localStorage.setItem('nusa_has_started', 'true');
                } catch {
                  // ignore
                }
                setShowWelcomeScreen(false);
                setShowLoginScreen(true);
                setLoginView('main');
              }}
              className="w-full sm:w-auto min-w-[220px] py-4 px-8 rounded-2xl bg-gradient-to-r from-teal-500 via-indigo-600 to-purple-600 hover:from-teal-400 hover:via-indigo-500 hover:to-purple-500 text-white font-bold text-base sm:text-lg shadow-[0_8px_32px_rgba(99,102,241,0.45)] flex items-center justify-center gap-2.5 transition-all duration-200 cursor-pointer active:scale-[0.98] group"
            >
              <span>{t.startAppBtn}</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </motion.div>

        {/* Footer info */}
        <div className="relative z-10 w-full p-6 text-center text-xs text-gray-500">
          <span>NUSA AI Workspace · Generasi Cerdas Masa Depan</span>
        </div>
      </div>
    );
  }

  // =====================================================================
  // 2. LOGIN SCREEN (DEDICATED LOGIN WITH SSO & MODE TAMU)
  // =====================================================================
  if (showLoginScreen || (!activeAccount && !guestMode)) {
    return (
      <div className="min-h-[100dvh] w-full relative flex flex-col items-center justify-between overflow-hidden bg-[#121317] text-gray-100 select-none">
        {/* Abstract Dark Textured Geometric Background matching screenshot */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 20% 25%, rgba(45, 55, 85, 0.25) 0%, transparent 55%), radial-gradient(circle at 80% 75%, rgba(38, 45, 70, 0.28) 0%, transparent 55%), linear-gradient(135deg, #101116 0%, #171922 50%, #111216 100%)',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(115deg, rgba(255,255,255,0.03) 0%, transparent 40%, rgba(255,255,255,0.02) 41%, transparent 80%)',
          }}
        />

        {/* Top Spacer */}
        <div className="relative z-10 w-full p-5" />

        {/* Centered Login Card */}
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.25 }}
          className="relative z-10 w-full max-w-[420px] mx-4 rounded-[22px] bg-[#222224]/95 border border-white/[0.08] shadow-[0_24px_80px_rgba(0,0,0,0.65)] px-8 py-9"
        >
          {/* Close button only if user opened login while already in guest mode or logged in */}
          {(guestMode || activeAccount) && (
            <button
              onClick={() => setShowLoginScreen(false)}
              className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white rounded-lg hover:bg-white/[0.06] transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          {/* Nusa AI Logo & Header */}
          <div className="flex flex-col items-center mb-6">
            <img
              src={NUSA_LOGO}
              alt="Nusa AI Logo"
              className="w-12 h-12 object-contain mb-3 drop-shadow-[0_4px_12px_rgba(99,102,241,0.3)]"
            />
            <h1 className="text-[24px] font-semibold tracking-tight text-white text-center">
              {loginView === 'create-account' ? t.loginCreateTitle : t.loginSignInTitle}
            </h1>
          </div>

          {/* VIEW A: MAIN SSO OPTIONS WITH MODE TAMU + CAPTCHA */}
          {loginView === 'main' && (
            <div className="space-y-3">
              <NusaCaptchaChallenge
                verified={captchaVerified}
                errorHighlight={captchaErrorHighlight}
                resetSignal={captchaResetSignal}
                onVerifyChange={(ok) => {
                  setCaptchaVerified(ok);
                  if (ok) {
                    setCaptchaErrorHighlight(false);
                    setLoginError('');
                  }
                }}
              />

              {loginError && <p className="text-xs text-rose-400 text-center">{loginError}</p>}

              {/* SSO Provider Buttons */}
              <button
                onClick={() => handleSsoClick('microsoft')}
                className={`w-full py-3 px-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.14] text-sm font-medium text-gray-100 flex items-center justify-center gap-3 transition cursor-pointer ${
                  !captchaVerified ? 'opacity-70' : ''
                }`}
              >
                <MicrosoftIcon />
                <span>{t.continueMicrosoft}</span>
              </button>

              <button
                onClick={() => handleSsoClick('apple')}
                className={`w-full py-3 px-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.14] text-sm font-medium text-gray-100 flex items-center justify-center gap-3 transition cursor-pointer ${
                  !captchaVerified ? 'opacity-70' : ''
                }`}
              >
                <AppleIcon />
                <span>{t.continueApple}</span>
              </button>

              <button
                onClick={() => handleSsoClick('google')}
                className={`w-full py-3 px-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.14] text-sm font-medium text-gray-100 flex items-center justify-center gap-3 transition cursor-pointer ${
                  !captchaVerified ? 'opacity-70' : ''
                }`}
              >
                <GoogleIcon />
                <span>{t.continueGoogle}</span>
              </button>

              {/* Divider */}
              <div className="flex items-center gap-3 py-2">
                <div className="flex-1 h-px bg-white/10" />
                <span className="text-xs text-gray-400">{t.orOtherAccount}</span>
                <div className="flex-1 h-px bg-white/10" />
              </div>

              {/* Email / Create Account */}
              <button
                onClick={() => {
                  if (!requireCaptchaBeforeProceed()) return;
                  setLoginError('');
                  setLoginView('create-account');
                }}
                className={`w-full py-2.5 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.12] text-sm font-medium text-white transition cursor-pointer ${
                  !captchaVerified ? 'opacity-70' : ''
                }`}
              >
                {t.createOrEmailBtn}
              </button>

              {/* Mode Tamu Button */}
              <button
                onClick={() => {
                  if (!requireCaptchaBeforeProceed()) return;
                  if (!activeAccount) {
                    resetGuestWorkspace();
                  }
                  safeStorageSet('nusa_has_started', 'true');
                  setCurrentWallpaper('');
                  setCustomWallpapers([]);
                  setUserPersona(null);
                  setGuestMode(true);
                  setShowLoginScreen(false);
                  setShowWelcomeScreen(false);
                  setLoginView('main');
                }}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-medium text-gray-400 hover:text-white hover:bg-white/[0.04] border border-white/[0.06] transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  !captchaVerified ? 'opacity-70' : ''
                }`}
              >
                <span>{t.continueWithoutAccount}</span>
              </button>
            </div>
          )}

          {/* VIEW B: SSO PROVIDER AUTH FORM */}
          {loginView === 'sso-form' && (
            <form onSubmit={handleSsoSubmit} className="space-y-4">
              <button
                type="button"
                onClick={() => setLoginView('main')}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition cursor-pointer mb-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.backToLoginOptions}</span>
              </button>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.04] border border-white/10">
                {pendingProvider === 'microsoft' && <MicrosoftIcon />}
                {pendingProvider === 'apple' && <AppleIcon />}
                {pendingProvider === 'google' && <GoogleIcon />}
                <div className="text-xs">
                  <p className="font-semibold text-white">
                    {pendingProvider === 'microsoft'
                      ? 'Microsoft Azure SSO'
                      : pendingProvider === 'google'
                      ? 'Google Workspace SSO'
                      : 'Apple Secure ID'}
                  </p>
                  <p className="text-gray-400 text-[11px]">{t.ssoSubtitle}</p>
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1.5">{t.accountEmailLabel}</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder={
                    pendingProvider === 'microsoft'
                      ? 'nama@outlook.com / azure-ad'
                      : pendingProvider === 'google'
                      ? 'nama@gmail.com'
                      : 'nama@icloud.com'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#18181a] border border-white/15 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-400"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1.5">{t.displayNameOptLabel}</label>
                <input
                  type="text"
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  placeholder={t.yourFullNamePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#18181a] border border-white/15 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-400"
                />
              </div>

              {!captchaVerified && (
                <NusaCaptchaChallenge
                  verified={captchaVerified}
                  errorHighlight={captchaErrorHighlight}
                  resetSignal={captchaResetSignal}
                  onVerifyChange={(ok) => {
                    setCaptchaVerified(ok);
                    if (ok) {
                      setCaptchaErrorHighlight(false);
                      setLoginError('');
                    }
                  }}
                />
              )}

              {loginError && <p className="text-xs text-rose-400">{loginError}</p>}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition cursor-pointer"
              >
                {t.continueBtn}
              </button>
            </form>
          )}

          {/* VIEW C: CREATE ACCOUNT / EMAIL SIGN IN */}
          {loginView === 'create-account' && (
            <form onSubmit={handleCreateAccountSubmit} className="space-y-3.5">
              <button
                type="button"
                onClick={() => setLoginView('main')}
                className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition cursor-pointer mb-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.backBtn}</span>
              </button>

              <div>
                <label className="block text-xs text-gray-300 mb-1">{t.fullNameLabel}</label>
                <input
                  type="text"
                  required
                  value={loginName}
                  onChange={(e) => setLoginName(e.target.value)}
                  placeholder={t.yourNamePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#18181a] border border-white/15 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-400"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1">{t.emailAddressLabel}</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="nama@contoh.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#18181a] border border-white/15 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-400"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1">{t.passwordLabel}</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder={t.passwordMinPlaceholder}
                    className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#18181a] border border-white/15 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-gray-400 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {!captchaVerified && (
                <NusaCaptchaChallenge
                  verified={captchaVerified}
                  errorHighlight={captchaErrorHighlight}
                  resetSignal={captchaResetSignal}
                  onVerifyChange={(ok) => {
                    setCaptchaVerified(ok);
                    if (ok) {
                      setCaptchaErrorHighlight(false);
                      setLoginError('');
                    }
                  }}
                />
              )}

              {loginError && <p className="text-xs text-rose-400">{loginError}</p>}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition cursor-pointer mt-2"
              >
                {t.createAccountAndSignIn}
              </button>
            </form>
          )}
        </motion.div>

        {/* Bottom Footer Links matching screenshot */}
        <footer className="relative z-10 pb-6 flex items-center justify-center gap-6 text-xs text-gray-400">
          <button onClick={() => setLegalModal('contact')} className="hover:text-white transition cursor-pointer">
            {t.contactUsFooter}
          </button>
          <button onClick={() => setLegalModal('terms')} className="hover:text-white transition cursor-pointer">
            {t.termsFooter}
          </button>
          <button onClick={() => setLegalModal('privacy')} className="hover:text-white transition cursor-pointer">
            {t.privacyFooter}
          </button>
        </footer>

        {/* Footer Info Modal */}
        <AnimatePresence>
          {legalModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md rounded-2xl bg-[#222224] border border-white/10 p-6 text-white shadow-2xl"
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold">
                    {legalModal === 'contact'
                      ? t.contactModalTitle
                      : legalModal === 'terms'
                      ? t.termsModalTitle
                      : t.privacyModalTitle}
                  </h3>
                  <button onClick={() => setLegalModal(null)} className="text-gray-400 hover:text-white cursor-pointer">
                    ✕
                  </button>
                </div>
                <p className="text-xs text-gray-300 leading-relaxed">
                  {legalModal === 'contact' && t.contactModalDesc}
                  {legalModal === 'terms' && t.termsModalDesc}
                  {legalModal === 'privacy' && t.privacyModalDesc}
                </p>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // =====================================================================
  // 2. MAIN NUSA AI WORKSPACE
  // =====================================================================
  return (
    <div
      className={`h-[100dvh] flex font-sans select-none relative overflow-hidden transition-colors duration-300 ${
        darkMode ? 'bg-[#1e1e1e] text-gray-100' : 'bg-gray-50 text-gray-900'
      }`}
      style={
        currentWallpaper
          ? {
              backgroundImage: `url(${currentWallpaper})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : {}
      }
    >
      {currentWallpaper && (
        <div className={`absolute inset-0 pointer-events-none transition-colors duration-300 ${darkMode ? 'bg-black/28' : 'bg-white/20'}`} />
      )}

      {/* Mobile/Android Drawer Backdrop when sidebar is expanded */}
      {sidebarExpanded && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-[1px] z-30 sm:hidden"
          onClick={() => {
            setSidebarExpanded(false);
            setShowAppLauncher(false);
          }}
        />
      )}

      {/* ========================================== */}
      {/* COLLAPSIBLE / EXPANDABLE LEFT SIDEBAR      */}
      {/* ========================================== */}
      <aside
        className={`h-full flex-col justify-between shrink-0 border-r transition-all duration-200 ${
          sidebarExpanded
            ? 'flex fixed inset-y-0 left-0 z-40 sm:static sm:z-30 w-[260px] px-3 py-3.5 shadow-2xl sm:shadow-none'
            : 'hidden sm:flex relative z-30 w-16 items-center py-4'
        } ${glassSidebar}`}
      >
        {/* TOP SECTION */}
        <div className={sidebarExpanded ? 'flex flex-col flex-1 min-h-0' : 'flex flex-col flex-1 min-h-0 items-center space-y-4 overflow-y-auto'}>
          {sidebarExpanded ? (
            <>
              {/* Expanded Header: Logo + Nusa AI + 9-dot Launcher + Collapse Toggle */}
              <div ref={appLauncherRef} className="flex items-center justify-between px-2 pb-3 relative">
                <div className="flex items-center gap-2 min-w-0">
                  <img src={NUSA_LOGO} alt={t.appTitle} className="w-6 h-6 object-contain shrink-0" />
                  <span className="text-[17px] font-bold tracking-tight truncate">{t.appTitle}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setShowAppLauncher(!showAppLauncher);
                      setShowMoreAppsGrid(false);
                    }}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer ${
                      showAppLauncher
                        ? darkMode
                          ? 'bg-white/15 text-white'
                          : 'bg-gray-200 text-gray-900'
                        : darkMode
                        ? 'text-gray-300 hover:bg-white/10 hover:text-white'
                        : 'text-gray-600 hover:bg-gray-200'
                    }`}
                    title={t.appLauncherTitle}
                  >
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 16 16">
                      <circle cx="3" cy="3" r="1.25" />
                      <circle cx="8" cy="3" r="1.25" />
                      <circle cx="13" cy="3" r="1.25" />
                      <circle cx="3" cy="8" r="1.25" />
                      <circle cx="8" cy="8" r="1.25" />
                      <circle cx="13" cy="8" r="1.25" />
                      <circle cx="3" cy="13" r="1.25" />
                      <circle cx="8" cy="13" r="1.25" />
                      <circle cx="13" cy="13" r="1.25" />
                    </svg>
                  </button>
                  <button
                    onClick={() => {
                      setSidebarExpanded(false);
                      setShowAppLauncher(false);
                    }}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer ${
                      darkMode ? 'text-gray-300 hover:bg-white/10 hover:text-white' : 'text-gray-600 hover:bg-gray-200'
                    }`}
                    title={t.collapseSidebarTitle}
                  >
                    <PanelLeft className="w-4 h-4" />
                  </button>
                </div>

                {/* Quick 9-dot App Launcher Popover (Exact Microsoft Copilot / M365 Layout) */}
                <AnimatePresence>
                  {showAppLauncher && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96, y: -6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: -6 }}
                      transition={{ duration: 0.14 }}
                      className={`fixed left-3 top-14 w-[460px] max-w-[calc(100vw-24px)] rounded-2xl border p-4 shadow-[0_24px_64px_rgba(0,0,0,0.65)] z-50 ${
                        hasWallpaper
                          ? `${glassModal} ${darkMode ? 'text-gray-100' : 'text-gray-900'}`
                          : darkMode
                          ? 'bg-[#212123] border-white/[0.08] text-gray-100'
                          : 'bg-white border-gray-200 text-gray-900'
                      }`}
                    >
                      {/* Top Row: Buat */}
                      <div className="grid grid-cols-5 gap-2">
                        <button
                          onClick={() => {
                            setActiveTab('pustaka');
                            setShowAppLauncher(false);
                          }}
                          className={`flex flex-col items-center gap-2 py-2.5 px-1 rounded-xl transition cursor-pointer ${
                            darkMode ? 'hover:bg-white/[0.07]' : 'hover:bg-gray-100'
                          }`}
                        >
                          <BuatAppIcon className="w-7 h-7" />
                          <span className="text-[12px] font-medium">{t.createWord}</span>
                        </button>
                      </div>

                      <div className={`my-3.5 border-t ${darkMode ? 'border-white/10' : 'border-gray-200'}`} />

                      {/* Main 5-Column Apps Grid */}
                      <div className="grid grid-cols-5 gap-y-3 gap-x-1.5">
                        {[
                          {
                            id: 'outlook',
                            label: 'Outlook',
                            icon: <OutlookAppIcon className="w-7 h-7" />,
                            onClick: () => {
                              setSearchSourceFilter('outlook');
                              setActiveTab('search');
                              setShowAppLauncher(false);
                            },
                          },
                          {
                            id: 'teams',
                            label: 'Teams',
                            icon: <TeamsAppIcon className="w-7 h-7" />,
                            onClick: () => {
                              setActiveTab('chat');
                              setShowAppLauncher(false);
                            },
                          },
                          {
                            id: 'word',
                            label: 'Word',
                            icon: <WordAppIcon className="w-7 h-7" />,
                            onClick: () => {
                              setSearchSourceFilter('word');
                              setActiveTab('search');
                              setShowAppLauncher(false);
                            },
                          },
                          {
                            id: 'excel',
                            label: 'Excel',
                            icon: <ExcelAppIcon className="w-7 h-7" />,
                            onClick: () => {
                              setSearchSourceFilter('excel');
                              setActiveTab('search');
                              setShowAppLauncher(false);
                            },
                          },
                          {
                            id: 'powerpoint',
                            label: 'PowerPoint',
                            icon: <PowerPointAppIcon className="w-7 h-7" />,
                            onClick: () => {
                              setSearchSourceFilter('powerpoint');
                              setActiveTab('search');
                              setShowAppLauncher(false);
                            },
                          },
                          {
                            id: 'onenote',
                            label: 'OneNote',
                            icon: <OneNoteAppIcon className="w-7 h-7" />,
                            onClick: () => {
                              setActiveTab('notebooks');
                              setShowAppLauncher(false);
                            },
                          },
                          {
                            id: 'clipchamp',
                            label: 'Clipchamp',
                            icon: <ClipchampAppIcon className="w-7 h-7" />,
                            onClick: () => {
                              setActiveTab('video');
                              setShowAppLauncher(false);
                            },
                          },
                          {
                            id: 'onedrive',
                            label: 'OneDrive',
                            icon: <OneDriveAppIcon className="w-7 h-7" />,
                            onClick: () => {
                              setSearchSourceFilter('onedrive');
                              setActiveTab('search');
                              setShowAppLauncher(false);
                            },
                          },
                        ].map((app) => (
                          <button
                            key={app.id}
                            onClick={app.onClick}
                            className={`flex flex-col items-center gap-2 py-2.5 px-1 rounded-xl transition cursor-pointer ${
                              darkMode ? 'hover:bg-white/[0.07]' : 'hover:bg-gray-100'
                            }`}
                          >
                            {app.icon}
                            <span className="text-[12px] font-normal text-center leading-tight">{app.label}</span>
                          </button>
                        ))}

                        {/* Aplikasi lainnya */}
                        <button
                          onClick={() => setShowMoreAppsGrid((prev) => !prev)}
                          className={`flex flex-col items-center gap-2 py-2.5 px-1 rounded-xl transition cursor-pointer ${
                            showMoreAppsGrid
                              ? darkMode
                                ? 'bg-white/10'
                                : 'bg-gray-200'
                              : darkMode
                              ? 'hover:bg-white/[0.07]'
                              : 'hover:bg-gray-100'
                          }`}
                        >
                          <MoreAppsLauncherIcon className={`w-7 h-7 ${darkMode ? 'text-gray-200' : 'text-gray-700'}`} />
                          <span className="text-[12px] font-normal text-center leading-tight">{t.moreApps}</span>
                        </button>
                      </div>

                      {/* Expandable NUSA Studio Apps when "Aplikasi lainnya" is clicked */}
                      {showMoreAppsGrid && (
                        <>
                          <div className={`my-3 border-t ${darkMode ? 'border-white/10' : 'border-gray-200'}`} />
                          <div className="grid grid-cols-5 gap-1.5">
                            {[
                              { id: 'chat' as const, label: t.chatTab, icon: MessageSquare },
                              { id: 'image' as const, label: t.imageTab, icon: ImageIcon },
                              { id: 'video' as const, label: t.videoTab, icon: Video },
                              { id: 'pustaka' as const, label: t.libraryNav, icon: Library },
                              { id: 'learn' as const, label: t.learnNav, icon: GraduationCap },
                            ].map((extra) => (
                              <button
                                key={extra.id}
                                onClick={() => {
                                  setActiveTab(extra.id);
                                  setShowAppLauncher(false);
                                }}
                                className={`flex flex-col items-center gap-1.5 py-2 px-1 rounded-xl transition cursor-pointer ${
                                  darkMode ? 'hover:bg-white/[0.07]' : 'hover:bg-gray-100'
                                }`}
                              >
                                <extra.icon className="w-5 h-5 opacity-85" />
                                <span className="text-[11px] text-center leading-tight">{extra.label}</span>
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Primary Pill Button: (+) Obrolan baru */}
              <button
                onClick={() => {
                  const newChatId = String(Date.now());
                  setChats((prev) => [
                    { id: newChatId, title: t.newConversationTitle, updatedAt: t.justNow, messages: [] },
                    ...prev,
                  ]);
                  setActiveChatId(newChatId);
                  setActiveTab('chat');
                  if (typeof window !== 'undefined' && window.innerWidth < 640) setSidebarExpanded(false);
                }}
                className={`w-full rounded-full px-3 py-2 flex items-center gap-3 text-[13px] font-medium transition cursor-pointer mb-2 ${
                  darkMode
                    ? 'bg-[#303033] hover:bg-[#3a3a3e] text-white'
                    : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                    darkMode ? 'bg-white text-[#181818]' : 'bg-gray-900 text-white'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
                <span>{t.newChat}</span>
              </button>

              {/* Navigation Links matching Screenshot */}
              <div className="space-y-0.5">
                <button
                  onClick={() => {
                    setActiveTab('search');
                    if (typeof window !== 'undefined' && window.innerWidth < 640) setSidebarExpanded(false);
                  }}
                  className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-[13px] transition cursor-pointer ${
                    activeTab === 'search'
                      ? darkMode
                        ? 'bg-white/[0.08] text-white font-medium'
                        : 'bg-gray-200 text-gray-900 font-medium'
                      : darkMode
                      ? 'text-gray-300 hover:bg-white/[0.05]'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Search className="w-4 h-4 opacity-80 shrink-0" />
                    <span>{t.searchNav}</span>
                  </span>
                </button>

                <button
                  onClick={() => {
                    setActiveTab('pustaka');
                    if (typeof window !== 'undefined' && window.innerWidth < 640) setSidebarExpanded(false);
                  }}
                  className={`w-full px-3 py-2 rounded-xl flex items-center gap-3 text-[13px] transition cursor-pointer ${
                    activeTab === 'pustaka'
                      ? darkMode
                        ? 'bg-white/[0.08] text-white font-medium'
                        : 'bg-gray-200 text-gray-900 font-medium'
                      : darkMode
                      ? 'text-gray-300 hover:bg-white/[0.05]'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Library className="w-4 h-4 opacity-80 shrink-0" />
                  <span>{t.libraryNav}</span>
                </button>

                <button
                  onClick={() => {
                    setActiveTab('notebooks');
                    if (typeof window !== 'undefined' && window.innerWidth < 640) setSidebarExpanded(false);
                  }}
                  className={`w-full px-3 py-2 rounded-xl flex items-center gap-3 text-[13px] transition cursor-pointer ${
                    activeTab === 'notebooks'
                      ? darkMode
                        ? 'bg-white/[0.08] text-white font-medium'
                        : 'bg-gray-200 text-gray-900 font-medium'
                      : darkMode
                      ? 'text-gray-300 hover:bg-white/[0.05]'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <BookMarked className="w-4 h-4 opacity-80 shrink-0" />
                  <span>{t.notebooksNav}</span>
                </button>

                <button
                  onClick={() => {
                    setActiveTab('learn');
                    if (typeof window !== 'undefined' && window.innerWidth < 640) setSidebarExpanded(false);
                  }}
                  className={`w-full px-3 py-2 rounded-xl flex items-center gap-3 text-[13px] transition cursor-pointer ${
                    activeTab === 'learn'
                      ? darkMode
                        ? 'bg-white/[0.08] text-white font-medium'
                        : 'bg-gray-200 text-gray-900 font-medium'
                      : darkMode
                      ? 'text-gray-300 hover:bg-white/[0.05]'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <GraduationCap className="w-4 h-4 opacity-80 shrink-0" />
                  <span>{t.learnNav}</span>
                </button>
              </div>

              {/* Obrolan Section (EMPTY UNTIL USER SENDS REAL MESSAGES) */}
              <div className="mt-4 flex-1 min-h-0 flex flex-col">
                <p className="px-3 pb-1.5 text-xs font-medium text-gray-400">{t.chatsHeading}</p>
                <div className="flex-1 min-h-0 overflow-y-auto space-y-0.5 pr-1">
                  {chats
                    .filter((chat) => chat.messages.length > 0 && !chat.isTemporary)
                    .map((chat) => {
                      const isRenaming = renamingChatId === chat.id;
                      const isActive = activeChatId === chat.id;
                      return (
                        <div
                          key={chat.id}
                          onClick={() => {
                            if (isRenaming) return;
                            setActiveChatId(chat.id);
                            setActiveTab('chat');
                            if (typeof window !== 'undefined' && window.innerWidth < 640) setSidebarExpanded(false);
                          }}
                          className={`px-3 py-2 rounded-xl text-[13px] cursor-pointer transition flex items-center justify-between gap-1.5 group ${
                            isActive
                              ? darkMode
                                ? 'bg-white/10 text-white font-medium'
                                : 'bg-gray-200 text-gray-900 font-medium'
                              : darkMode
                              ? 'text-gray-300 hover:bg-white/[0.05]'
                              : 'text-gray-700 hover:bg-gray-100'
                          }`}
                        >
                          {isRenaming ? (
                            <div
                              className="flex items-center gap-1 flex-1 min-w-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="text"
                                autoFocus
                                value={renameChatDraft}
                                onChange={(e) => setRenameChatDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleRenameChat(chat.id, renameChatDraft);
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    setRenamingChatId(null);
                                    setRenameChatDraft('');
                                  }
                                }}
                                onBlur={() => handleRenameChat(chat.id, renameChatDraft)}
                                className={`flex-1 min-w-0 px-2 py-0.5 rounded-lg text-xs border focus:outline-none ${
                                  darkMode
                                    ? 'bg-[#1a1a1d] border-white/20 text-white'
                                    : 'bg-white border-gray-300 text-gray-900'
                                }`}
                              />
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => handleRenameChat(chat.id, renameChatDraft)}
                                className="p-1 rounded hover:text-emerald-400 shrink-0 cursor-pointer"
                                title={t.saveNameTitle}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => {
                                  setRenamingChatId(null);
                                  setRenameChatDraft('');
                                }}
                                className="p-1 rounded hover:text-rose-400 shrink-0 cursor-pointer"
                                title={t.cancelBtn}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <span className="truncate flex-1 min-w-0">{chat.title}</span>
                              <div
                                className={`flex items-center gap-0.5 shrink-0 transition-opacity ${
                                  isActive
                                    ? 'opacity-90'
                                    : 'opacity-80 sm:opacity-0 sm:group-hover:opacity-100'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setRenamingChatId(chat.id);
                                    setRenameChatDraft(chat.title);
                                  }}
                                  className="p-1 rounded hover:text-sky-400 cursor-pointer"
                                  title={t.renameChatTitle}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteChat(chat.id);
                                  }}
                                  className="p-1 rounded hover:text-rose-400 cursor-pointer"
                                  title={t.deleteChatTitle}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* COLLAPSED RAIL ICONS */}
              <button
                type="button"
                onClick={() => setSidebarExpanded(true)}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  darkMode ? 'hover:bg-white/10' : 'hover:bg-gray-200'
                }`}
                title={t.appTitle}
              >
                <img src={NUSA_LOGO} alt={t.appTitle} className="w-6 h-6 object-contain" />
              </button>

              <button
                onClick={() => setSidebarExpanded(true)}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  darkMode ? 'hover:bg-white/10 text-gray-300' : 'hover:bg-gray-200 text-gray-700'
                }`}
                title={t.expandSidebarTitle}
              >
                <PanelLeft className="w-5 h-5" />
              </button>

              <button
                onClick={() => {
                  const newChatId = String(Date.now());
                  setChats((prev) => [
                    { id: newChatId, title: t.newConversationTitle, updatedAt: t.justNow, messages: [] },
                    ...prev,
                  ]);
                  setActiveChatId(newChatId);
                  setActiveTab('chat');
                }}
                className={`w-11 h-11 rounded-2xl flex items-center justify-center transition cursor-pointer shadow-sm border ${
                  darkMode
                    ? 'bg-[#2d2d2d] hover:bg-[#383838] text-white border-gray-700/50'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-900 border-gray-300'
                }`}
                title={t.newChat}
              >
                <Plus className="w-5 h-5" />
              </button>

              <button
                onClick={() => setActiveTab('search')}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTab === 'search'
                    ? darkMode
                      ? 'bg-white/10 text-white'
                      : 'bg-gray-200 text-gray-900'
                    : darkMode
                    ? 'text-gray-400 hover:text-white hover:bg-white/5'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`}
                title={t.searchNav}
              >
                <Search className="w-5 h-5" />
              </button>

              <button
                onClick={() => setActiveTab('pustaka')}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTab === 'pustaka'
                    ? darkMode
                      ? 'bg-white/10 text-white'
                      : 'bg-gray-200 text-gray-900'
                    : darkMode
                    ? 'text-gray-400 hover:text-white hover:bg-white/5'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`}
                title={t.libraryNav}
              >
                <Library className="w-5 h-5" />
              </button>

              <button
                onClick={() => setActiveTab('notebooks')}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTab === 'notebooks'
                    ? darkMode
                      ? 'bg-white/10 text-white'
                      : 'bg-gray-200 text-gray-900'
                    : darkMode
                    ? 'text-gray-400 hover:text-white hover:bg-white/5'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`}
                title={t.notebooksNav}
              >
                <BookMarked className="w-5 h-5" />
              </button>

              <button
                onClick={() => setActiveTab('learn')}
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition cursor-pointer ${
                  activeTab === 'learn'
                    ? darkMode
                      ? 'bg-white/10 text-white'
                      : 'bg-gray-200 text-gray-900'
                    : darkMode
                    ? 'text-gray-400 hover:text-white hover:bg-white/5'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                }`}
                title={t.learnNav}
              >
                <GraduationCap className="w-5 h-5" />
              </button>
            </>
          )}
        </div>

        {/* BOTTOM PROFILE + SETTINGS + TINGKATKAN */}
        <div className={`relative ${sidebarExpanded ? 'pt-3 space-y-2.5 border-t border-white/[0.06]' : ''}`}>
          {sidebarExpanded ? (
            <>
              <div className="flex items-center justify-between gap-2 px-1">
                <button
                  onClick={() => {
                    if (!activeAccount) {
                      setLoginView('main');
                      setShowLoginScreen(true);
                    } else {
                      setShowProfileFlyout(!showProfileFlyout);
                    }
                  }}
                  className="flex items-center gap-2.5 min-w-0 flex-1 text-left rounded-xl p-1 hover:bg-white/[0.05] transition cursor-pointer"
                >
                  <div
                    className={`w-8 h-8 rounded-full overflow-hidden border shrink-0 flex items-center justify-center text-[11px] font-bold ${
                      activeAccount
                        ? 'border-gray-500/50 bg-indigo-600 text-white'
                        : darkMode
                        ? 'border-gray-700 bg-[#2a2a2a] text-gray-300'
                        : 'border-gray-300 bg-gray-100 text-gray-700'
                    }`}
                  >
                    {currentProfileAvatar ? (
                      <img src={currentProfileAvatar} alt={activeAccount?.name || 'Profil'} className="w-full h-full object-cover" />
                    ) : activeAccount ? (
                      activeAccount.name.slice(0, 2).toUpperCase()
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-medium shrink-0 ${
                        darkMode ? 'bg-white/10 text-gray-300' : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {activeAccount ? t.personalBadge : t.guestBadge}
                    </span>
                    <span className="text-xs font-medium truncate">
                      {activeAccount ? activeAccount.name : t.signInBtn}
                    </span>
                  </div>
                </button>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    onClick={() => {
                      setSettingsDetailNotice(null);
                      setShowSettingsModal(true);
                      if (typeof window !== 'undefined' && window.innerWidth < 640) setSidebarExpanded(false);
                    }}
                    className={`p-2 rounded-lg transition cursor-pointer shrink-0 ${
                      darkMode ? 'text-gray-300 hover:bg-white/10 hover:text-white' : 'text-gray-600 hover:bg-gray-200'
                    }`}
                    title={t.settingsTab}
                  >
                    <Settings className="w-4 h-4" />
                  </button>
                  {!activeAccount && (
                    <button
                      onClick={handleExitGuestMode}
                      className={`p-2 rounded-lg transition cursor-pointer shrink-0 ${
                        darkMode ? 'text-rose-400/90 hover:bg-rose-500/15 hover:text-rose-300' : 'text-rose-600 hover:bg-rose-100'
                      }`}
                      title={t.exitGuestModeBtn}
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <button
                onClick={() => {
                  setShowUpgradeModal(true);
                  if (typeof window !== 'undefined' && window.innerWidth < 640) setSidebarExpanded(false);
                }}
                className={`w-full py-2 rounded-full border text-xs font-medium transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  isProMember
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                    : darkMode
                    ? 'border-white/15 hover:bg-white/[0.06] text-gray-200'
                    : 'border-gray-300 hover:bg-gray-100 text-gray-800'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${isProMember ? 'text-emerald-400 fill-current' : 'text-rose-400'}`} />
                <span>{isProMember ? t.activeDonorDonate : t.donateBtn}</span>
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                if (!activeAccount) {
                  setLoginView('main');
                  setShowLoginScreen(true);
                } else {
                  setShowProfileFlyout(!showProfileFlyout);
                }
              }}
              className={`w-10 h-10 rounded-full overflow-hidden border transition cursor-pointer flex items-center justify-center text-xs font-bold ${
                activeAccount
                  ? 'border-gray-500/50 hover:opacity-85 bg-indigo-600 text-white'
                  : darkMode
                  ? 'border-gray-700 bg-[#2a2a2a] hover:bg-[#353535] text-gray-300'
                  : 'border-gray-300 bg-gray-100 hover:bg-gray-200 text-gray-700'
              }`}
              title={activeAccount ? activeAccount.name : t.loginSignInTitle}
            >
              {currentProfileAvatar ? (
                <img src={currentProfileAvatar} alt={activeAccount?.name || 'Profil'} className="w-full h-full object-cover" />
              ) : activeAccount ? (
                activeAccount.name.slice(0, 2).toUpperCase()
              ) : (
                <User className="w-5 h-5" />
              )}
            </button>
          )}

          {/* MICROSOFT-STYLE ACCOUNT FLYOUT (ONLY WHEN SIGNED IN) */}
          <AnimatePresence>
            {showProfileFlyout && activeAccount && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className={`fixed bottom-3 left-3 right-3 sm:absolute sm:bottom-0 sm:right-auto sm:w-80 rounded-2xl border shadow-2xl z-50 overflow-hidden ${glassModal} ${
                  darkMode ? 'text-white' : 'text-gray-900'
                } ${
                  sidebarExpanded ? 'sm:left-[264px]' : 'sm:left-14'
                }`}
              >
                {/* Header */}
                <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-gray-700/40">
                  <div className="flex items-center space-x-2">
                    {activeAccount.provider === 'microsoft' ? (
                      <>
                        <MicrosoftIcon />
                        <span className="text-xs font-semibold tracking-wide text-gray-300">Microsoft</span>
                      </>
                    ) : activeAccount.provider === 'google' ? (
                      <>
                        <GoogleIcon />
                        <span className="text-xs font-semibold tracking-wide text-gray-300">Google</span>
                      </>
                    ) : activeAccount.provider === 'apple' ? (
                      <>
                        <AppleIcon />
                        <span className="text-xs font-semibold tracking-wide text-gray-300">Apple</span>
                      </>
                    ) : (
                      <>
                        <img src={NUSA_LOGO} alt="Nusa AI" className="w-4 h-4 object-contain" />
                        <span className="text-xs font-semibold tracking-wide text-gray-300">Nusa AI</span>
                      </>
                    )}
                  </div>
                  <button
                    onClick={handleSignOut}
                    className="text-xs font-medium text-gray-400 hover:text-white transition cursor-pointer"
                  >
                    {t.signOutBtn}
                  </button>
                </div>

                {/* Active Account Card */}
                <div className="p-5 flex items-start space-x-4 border-b border-gray-700/40 bg-[#262626]/50">
                  <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border border-gray-600 bg-indigo-600 flex items-center justify-center text-lg font-bold">
                    {activeAccount.avatar ? (
                      <img src={activeAccount.avatar} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      activeAccount.name.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold truncate text-white">{activeAccount.name}</h4>
                    <p className="text-xs text-gray-400 truncate mb-2">{activeAccount.email}</p>
                    <div className="space-y-1 text-xs">
                      <button
                        onClick={() => {
                          setSettingsSection('umum');
                          setShowSettingsModal(true);
                          setShowProfileFlyout(false);
                        }}
                        className="text-sky-400 hover:underline block text-left cursor-pointer"
                      >
                        {t.viewAccountBtn}
                      </button>
                      <button
                        onClick={() => setShowProfileFlyout(false)}
                        className="text-sky-400 hover:underline block text-left cursor-pointer"
                      >
                        {t.thirdPartyNoticeBtn}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Other Signed-in Session Accounts (only accounts the user added) */}
                {sessionAccounts.filter((a) => a.email !== activeAccount.email).length > 0 && (
                  <div className="max-h-44 overflow-y-auto divide-y divide-gray-700/30">
                    {sessionAccounts
                      .filter((a) => a.email !== activeAccount.email)
                      .map((acc, idx) => (
                        <div
                          key={idx}
                          onClick={() => {
                            if (activeAccount?.email) {
                              const prevKey = activeAccount.email.trim().toLowerCase();
                              safeStorageSet('nusa_wallpaper_' + prevKey, currentWallpaper);
                              safeStorageSet('nusa_custom_wallpapers_' + prevKey, JSON.stringify(customWallpapers));
                            }
                            const nextKey = acc.email.trim().toLowerCase();
                            setActiveAccount(acc);
                            safeStorageSet('nusa_active_user', JSON.stringify(acc));
                            let nextWp = '';
                            try {
                              nextWp = localStorage.getItem('nusa_wallpaper_' + nextKey) || '';
                            } catch {
                              nextWp = '';
                            }
                            setCurrentWallpaper(nextWp);
                            try {
                              const savedCustomRaw = localStorage.getItem('nusa_custom_wallpapers_' + nextKey);
                              setCustomWallpapers(savedCustomRaw ? JSON.parse(savedCustomRaw) : []);
                            } catch {
                              setCustomWallpapers([]);
                            }
                            try {
                              const savedPersonaRaw = localStorage.getItem('nusa_user_persona_' + nextKey);
                              setUserPersona(savedPersonaRaw ? JSON.parse(savedPersonaRaw) : null);
                            } catch {
                              setUserPersona(null);
                            }
                            setShowProfileFlyout(false);
                          }}
                          className="flex items-center space-x-3 px-5 py-3 hover:bg-white/5 transition cursor-pointer"
                        >
                          <div className="w-9 h-9 rounded-full bg-gray-700 flex items-center justify-center text-gray-300 shrink-0">
                            <User className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h5 className="text-xs font-bold text-gray-200 truncate">{acc.name}</h5>
                            <p className="text-[11px] text-gray-400 truncate">{acc.email}</p>
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {/* Bottom Action: Masuk dengan akun yang berbeda */}
                <button
                  onClick={() => {
                    setShowProfileFlyout(false);
                    setLoginView('main');
                    setShowLoginScreen(true);
                  }}
                  className="w-full px-5 py-3.5 bg-[#1a1a1a] hover:bg-[#282828] border-t border-gray-700/40 flex items-center space-x-3 transition cursor-pointer"
                >
                  <div className="w-9 h-9 rounded-full bg-gray-700 flex items-center justify-center text-gray-300 shrink-0 relative">
                    <User className="w-4 h-4" />
                    <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-indigo-600 text-white rounded-full text-[9px] flex items-center justify-center font-bold">
                      +
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-gray-200">{t.signInDifferentAccount}</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </aside>

      {/* ========================================== */}
      {/* MAIN CONTENT WORKSPACE                      */}
      {/* ========================================== */}
      <div className="flex-1 min-w-0 min-h-0 flex flex-col relative z-20 overflow-hidden">
        {/* Top Navbar */}
        <header
          className={`h-14 shrink-0 px-3 sm:px-6 flex items-center justify-between transition-colors ${
            hasWallpaper
              ? `border-b ${glassHeader}`
              : darkMode
              ? 'border-b border-transparent'
              : 'border-b border-gray-200/70'
          }`}
        >
          <div className="flex items-center gap-1.5">
            {/* Mobile / Android Sidebar Drawer Toggle */}
            <button
              type="button"
              onClick={() => setSidebarExpanded(true)}
              className={`sm:hidden p-2 rounded-lg transition cursor-pointer ${
                darkMode ? 'text-gray-200 hover:bg-white/10' : 'text-gray-700 hover:bg-black/5'
              }`}
              title={t.expandSidebarTitle}
            >
              <PanelLeft className="w-5 h-5" />
            </button>

            {/* Clean Microsoft Copilot-style Model Mode Popover ("Auto v") */}
            <div ref={engineMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setShowEngineMenu((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[14px] font-medium cursor-pointer transition ${
                  showEngineMenu
                    ? darkMode
                      ? 'bg-white/10 text-white'
                      : 'bg-black/5 text-gray-900'
                    : darkMode
                    ? 'text-gray-100 hover:bg-white/[0.06]'
                    : 'text-gray-800 hover:bg-black/5'
                }`}
              >
                <span>
                  {selectedEngine === 'auto'
                    ? t.engineAutoTitle
                    : selectedEngine === 'flash-lite'
                    ? t.engineQuickTitle
                    : selectedEngine === 'think-deeper'
                    ? t.engineDeepTitle
                    : selectedEngine === 'gemini-pro'
                    ? 'Gemini 4 Neon'
                    : selectedEngine === 'gemini-deep'
                    ? 'Gemini 4 Carbon'
                    : selectedEngine === 'gemini-argon'
                    ? 'Gemini 4 Argon'
                    : t.engineLocalTitle}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 opacity-70 transition-transform duration-150 ${
                    showEngineMenu ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <AnimatePresence>
                {showEngineMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className={`absolute left-0 mt-2 w-72 rounded-2xl border p-2 shadow-[0_18px_50px_rgba(0,0,0,0.55)] z-50 ${
                      hasWallpaper
                        ? `${glassModal} ${darkMode ? 'text-white' : 'text-gray-900'}`
                        : darkMode
                        ? 'bg-[#262628] border-white/[0.08] text-white'
                        : 'bg-white border-gray-200 text-gray-900'
                    }`}
                  >
                    {/* Exact Microsoft Copilot Core Options */}
                    {[
                      {
                        id: 'auto',
                        title: t.engineAutoTitle,
                        subtitle: t.engineAutoDesc,
                        proOnly: false,
                      },
                      {
                        id: 'flash-lite',
                        title: t.engineQuickTitle,
                        subtitle: t.engineQuickDesc,
                        proOnly: false,
                      },
                      {
                        id: 'think-deeper',
                        title: t.engineDeepTitle,
                        subtitle: t.engineDeepDesc,
                        proOnly: false,
                      },
                    ].map((opt) => {
                      const active = selectedEngine === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleEngineSelectChange(opt.id)}
                          className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                            active
                              ? darkMode
                                ? 'bg-white/[0.08]'
                                : 'bg-gray-100'
                              : darkMode
                              ? 'hover:bg-white/[0.05]'
                              : 'hover:bg-gray-50'
                          }`}
                        >
                          <span className="w-4 pt-0.5 flex items-center justify-center shrink-0">
                            {active && <Check className="w-4 h-4 text-current opacity-90" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-[14px] font-medium leading-snug">{opt.title}</p>
                            <p className={`text-[12px] leading-snug mt-0.5 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                              {opt.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}

                    <div className={`my-1.5 border-t ${darkMode ? 'border-white/10' : 'border-gray-200'}`} />

                    {/* Bonus Donatur & Local Ollama Models */}
                    {[
                      {
                        id: 'gemini-pro',
                        title: 'Gemini 4 Neon',
                        subtitle: t.engineNeonDesc,
                      },
                      {
                        id: 'gemini-deep',
                        title: 'Gemini 4 Carbon',
                        subtitle: t.engineCarbonDesc,
                      },
                      {
                        id: 'gemini-argon',
                        title: 'Gemini 4 Argon',
                        subtitle: t.engineArgonDesc,
                      },
                      {
                        id: 'local-ollama',
                        title: t.engineLocalTitle,
                        subtitle: t.engineLocalDesc,
                      },
                    ].map((opt) => {
                      const active = selectedEngine === opt.id;
                      const locked = !isProMember;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleEngineSelectChange(opt.id)}
                          className={`w-full flex items-start gap-3 px-3 py-2 rounded-xl text-left transition cursor-pointer ${
                            active
                              ? darkMode
                                ? 'bg-white/[0.08]'
                                : 'bg-gray-100'
                              : darkMode
                              ? 'hover:bg-white/[0.05]'
                              : 'hover:bg-gray-50'
                          }`}
                        >
                          <span className="w-4 pt-0.5 flex items-center justify-center shrink-0">
                            {active && <Check className="w-4 h-4 text-current opacity-90" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-[13px] font-medium leading-snug">{opt.title}</p>
                              {locked && <Lock className="w-3 h-3 text-amber-400/85 shrink-0" />}
                            </div>
                            <p className={`text-[11px] leading-snug mt-0.5 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                              {opt.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center space-x-1 relative">
            {/* Temporary Chat (Chat Sementara) Button */}
            <button
              type="button"
              onClick={() => {
                if (activeChat.isTemporary) {
                  const existingNormal = chats.find((c) => !c.isTemporary);
                  if (existingNormal) {
                    setActiveChatId(existingNormal.id);
                  } else {
                    const freshId = String(Date.now());
                    setChats([{ id: freshId, title: t.newConversationTitle, updatedAt: t.justNow, messages: [] }]);
                    setActiveChatId(freshId);
                  }
                } else {
                  const tempId = `temp-${Date.now()}`;
                  setChats((prev) => [
                    { id: tempId, title: t.temporaryChatTitle, updatedAt: t.justNow, isTemporary: true, messages: [] },
                    ...prev.filter((c) => !c.isTemporary),
                  ]);
                  setActiveChatId(tempId);
                }
                setActiveTab('chat');
              }}
              className={`p-2 rounded-lg transition cursor-pointer ${
                activeChat.isTemporary
                  ? darkMode
                    ? 'bg-white/15 text-white'
                    : 'bg-black/10 text-gray-900'
                  : 'opacity-75 hover:opacity-100'
              }`}
              title={t.temporaryChatTitle}
            >
              <svg className="w-[18px] h-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path
                  d="M12 3a9 9 0 0 1 9 9 9 9 0 0 1-9 9c-1.5 0-2.92-.37-4.17-1.02L4 21l1.02-3.83A8.96 8.96 0 0 1 3 12a9 9 0 0 1 9-9z"
                  strokeDasharray="3.3 2.8"
                />
              </svg>
            </button>

            {/* Three-dots menu button */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMoreMenu(!showMoreMenu)}
                className={`p-2 rounded-lg transition cursor-pointer ${
                  showMoreMenu ? 'bg-white/15 opacity-100' : 'opacity-75 hover:opacity-100'
                }`}
                title={t.moreOptionsTitle}
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>

              {/* Dropdown Menu */}
              <AnimatePresence>
                {showMoreMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowMoreMenu(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, scale: 0.96, y: -6 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, y: -6 }}
                      transition={{ duration: 0.14 }}
                      className={`absolute right-0 mt-2 w-60 rounded-2xl border shadow-[0_16px_48px_rgba(0,0,0,0.6)] p-1.5 z-50 ${glassModal} ${
                        darkMode ? 'text-gray-100' : 'text-gray-900'
                      }`}
                    >
                      <button
                        onClick={() => {
                          setActiveTab('history');
                          setShowMoreMenu(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white/[0.07] text-[13px] font-medium transition cursor-pointer text-left"
                      >
                        <span className="flex items-center gap-3">
                          <History className="w-4 h-4 text-gray-300" />
                          <span>{t.historyTab}</span>
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setSettingsDetailNotice(null);
                          setShowSettingsModal(true);
                          setShowMoreMenu(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white/[0.07] text-[13px] font-medium transition cursor-pointer text-left"
                      >
                        <span className="flex items-center gap-3">
                          <Settings className="w-4 h-4 text-gray-300" />
                          <span>{t.settingsTab}</span>
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setMoreModal('download');
                          setShowMoreMenu(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white/[0.07] text-[13px] font-medium transition cursor-pointer text-left"
                      >
                        <span className="flex items-center gap-3">
                          <Download className="w-4 h-4 text-gray-300" />
                          <span>{t.downloadAppMenu}</span>
                        </span>
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </button>

                      <button
                        onClick={() => {
                          setMoreModal('help');
                          setShowMoreMenu(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white/[0.07] text-[13px] font-medium transition cursor-pointer text-left"
                      >
                        <span className="flex items-center gap-3">
                          <HelpCircle className="w-4 h-4 text-gray-300" />
                          <span>{t.helpTipsMenu}</span>
                        </span>
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </button>

                      <button
                        onClick={() => {
                          setFeedbackSent(false);
                          setFeedbackText('');
                          setMoreModal('feedback');
                          setShowMoreMenu(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-white/[0.07] text-[13px] font-medium transition cursor-pointer text-left"
                      >
                        <span className="flex items-center gap-3">
                          <MessageSquarePlus className="w-4 h-4 text-gray-300" />
                          <span>{t.sendFeedbackMenu}</span>
                        </span>
                      </button>

                      {!activeAccount && (
                        <>
                          <div className="my-1 border-t border-white/10" />
                          <button
                            onClick={handleExitGuestMode}
                            className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-rose-500/15 text-rose-400 text-[13px] font-medium transition cursor-pointer text-left"
                          >
                            <span className="flex items-center gap-3">
                              <LogOut className="w-4 h-4" />
                              <span>{t.exitGuestModeBtn}</span>
                            </span>
                          </button>
                        </>
                      )}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Tab Content */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {/* CHAT TAB */}
          {activeTab === 'chat' && (
            <div className="flex-1 min-h-0 flex flex-col justify-between max-w-4xl w-full mx-auto p-3 sm:p-6 overflow-hidden">
              <div className="flex-1 min-h-0 overflow-y-auto space-y-4 py-2 sm:py-4 pr-1">
                {activeChat.messages.length === 0 ? (
                  <div className="min-h-full flex flex-col items-center justify-center text-center space-y-5 sm:space-y-6 px-1">
                    {activeChat.isTemporary && (
                      <div
                        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs ${
                          darkMode ? 'bg-white/[0.06] border-white/15 text-gray-200' : 'bg-black/5 border-gray-300 text-gray-700'
                        }`}
                      >
                        <span className="font-semibold">{t.temporaryChatTitle}</span>
                        <span className="opacity-70">· {t.temporaryChatHint}</span>
                      </div>
                    )}
                    <motion.h1
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xl sm:text-3xl font-semibold tracking-tight"
                    >
                      {activeChat.isTemporary
                        ? t.temporaryChatTitle
                        : (() => {
                            const callName = activeAccount
                              ? (userPersona?.nickname || activeAccount.name || '').trim()
                              : '';
                            if (!callName) return t.greeting;
                            if (langCode === 'en') return `Hello ${callName}, how can I help you today?`;
                            if (langCode === 'es') return `Hola ${callName}, ¿en qué puedo ayudarte hoy?`;
                            if (langCode === 'ja') return `こんにちは、${callName}さん。今日はどのようなお手伝いができますか？`;
                            return `Halo ${callName}, ada yang bisa saya bantu?`;
                          })()}
                    </motion.h1>

                    {activeChat.isTemporary && (
                      <p className="text-xs text-gray-400 max-w-sm leading-relaxed">
                        {t.temporaryChatHint}
                      </p>
                    )}

                    <div
                      className={`w-full max-w-2xl rounded-full shadow-2xl p-1.5 sm:p-2 flex items-center space-x-1.5 sm:space-x-3 border transition ${glassInput}`}
                    >
                      <label className="p-2 opacity-60 hover:opacity-100 cursor-pointer transition shrink-0" title={t.attachPhotoTitle}>
                        <Plus className="w-5 h-5" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onloadend = () => setAttachedImage(reader.result as string);
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>

                      <input
                        type="text"
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(e)}
                        placeholder={activeChat.isTemporary ? t.temporaryChatPlaceholder : t.typeMessage}
                        className="flex-1 min-w-0 bg-transparent text-sm placeholder-gray-400 focus:outline-none px-1.5 sm:px-2"
                      />

                      <button
                        type="button"
                        onClick={() => startVoiceChat()}
                        className="p-2 opacity-60 hover:opacity-100 cursor-pointer transition shrink-0"
                        title={t.voiceTitle}
                      >
                        <Mic className="w-5 h-5" />
                      </button>

                      {(inputMessage.trim() || attachedImage) && (
                        <button
                          onClick={() => handleSendMessage()}
                          className={`p-2 ${activeTheme.bg} ${activeTheme.hover} text-white rounded-full transition cursor-pointer shrink-0`}
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {attachedImage && (
                      <div className="flex items-center gap-2 bg-[#2b2b2b] px-3 py-1.5 rounded-full border border-gray-700">
                        <img src={attachedImage} alt="Preview" className="w-6 h-6 rounded-full object-cover" />
                        <span className="text-xs text-gray-300">{t.imageReadyToSend}</span>
                        <button onClick={() => setAttachedImage(null)} className="text-rose-400 text-xs cursor-pointer">
                          ✕
                        </button>
                      </div>
                    )}

                    <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                      <button
                        type="button"
                        onClick={() => setWebSearchPersonalization((prev) => !prev)}
                        className={`px-3.5 py-1.5 rounded-full border text-xs font-medium transition cursor-pointer inline-flex items-center gap-1.5 ${
                          webSearchPersonalization
                            ? darkMode
                              ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                              : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                            : glassSubtle
                        }`}
                        title="Integrasi langsung Google Search real-time"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        <span>{webSearchPersonalization ? 'Google Search Real-Time: Aktif' : 'Google Search: Nonaktif'}</span>
                      </button>
                      {[t.belanja, t.putar, t.tulis, t.analisis].map((s, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSendMessage(undefined, `${t.helpTopicPrefix} ${s}`)}
                          className={`px-4 py-1.5 rounded-full border text-xs font-medium transition cursor-pointer ${glassSubtle}`}
                        >
                          {s}
                        </button>
                      ))}
                      <button
                        onClick={() => setActiveTab('image')}
                        className={`px-4 py-1.5 rounded-full border text-xs font-medium transition cursor-pointer ${glassSubtle}`}
                      >
                        {t.createPhotoChip}
                      </button>
                      <button
                        onClick={() => setActiveTab('video')}
                        className={`px-4 py-1.5 rounded-full border text-xs font-medium transition cursor-pointer ${glassSubtle}`}
                      >
                        {t.createVideoChip}
                      </button>
                    </div>

                    {selectedEngine === 'local-ollama' && isProMember && (
                      <div className={`w-full max-w-2xl rounded-2xl border p-3.5 text-left text-xs space-y-2.5 ${glassCard}`}>
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-semibold flex items-center gap-1.5">
                            <Cpu className={`w-3.5 h-3.5 ${activeTheme.text}`} />
                            <span>{t.aiLocalOfflineBadge}</span>
                          </span>
                          <div className="flex items-center gap-2">
                            {ollamaStatus === 'connected' ? (
                              <span className="text-[11px] text-emerald-400 font-medium">
                                {t.localConnected} ({ollamaModels.length} {t.localModelsUnit})
                              </span>
                            ) : (
                              <span className="text-[11px] text-amber-400 font-medium">
                                {ollamaStatus === 'checking' ? t.localChecking : t.localNotConnected}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => detectOllamaModels()}
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition ${glassSubtle}`}
                            >
                              {t.localRedetect}
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={ollamaBaseUrl}
                            onChange={(e) => {
                              setOllamaBaseUrl(e.target.value);
                              localStorage.setItem('nusa_ollama_url', e.target.value);
                            }}
                            placeholder="http://localhost:11434"
                            className={`flex-1 px-3 py-1.5 rounded-xl border text-xs focus:outline-none ${
                              darkMode ? 'bg-black/25 border-white/15 text-white' : 'bg-white/70 border-gray-300 text-gray-900'
                            }`}
                          />
                          {ollamaModels.length > 0 && (
                            <select
                              value={selectedOllamaModel}
                              onChange={(e) => {
                                setSelectedOllamaModel(e.target.value);
                                localStorage.setItem('nusa_ollama_model', e.target.value);
                              }}
                              className={`px-3 py-1.5 rounded-xl border text-xs focus:outline-none ${
                                darkMode ? 'bg-black/35 border-white/15 text-white' : 'bg-white border-gray-300 text-gray-900'
                              }`}
                            >
                              {ollamaModels.map((m) => (
                                <option key={m} value={m} className="bg-[#232326] text-white">
                                  {m}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>

                        {ollamaErrorMsg && (
                          <p className="text-[11px] text-amber-300 leading-relaxed">{ollamaErrorMsg}</p>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6 pb-4">
                    {activeChat.messages
                      .filter((msg) => !(msg.role === 'assistant' && !msg.content && isGenerating))
                      .map((msg, idx) =>
                        msg.role === 'user' ? (
                          <div key={idx} className="flex flex-col items-end space-y-1.5 group">
                            {editingPromptIdx === idx ? (
                              <div
                                className={`w-full max-w-[85%] rounded-2xl p-3.5 border shadow-lg space-y-2.5 ${
                                  darkMode
                                    ? 'bg-[#26262a] border-white/15 text-white'
                                    : 'bg-white border-gray-300 text-gray-900'
                                }`}
                              >
                                <textarea
                                  rows={3}
                                  value={editingPromptText}
                                  onChange={(e) => setEditingPromptText(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                      e.preventDefault();
                                      if (editingPromptText.trim()) {
                                        handleSendMessage(undefined, editingPromptText.trim(), idx);
                                      }
                                    } else if (e.key === 'Escape') {
                                      setEditingPromptIdx(null);
                                      setEditingPromptText('');
                                    }
                                  }}
                                  autoFocus
                                  className={`w-full resize-none rounded-xl px-3 py-2 text-sm focus:outline-none border ${
                                    darkMode
                                      ? 'bg-black/30 border-white/10 text-white placeholder-gray-400'
                                      : 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-500'
                                  }`}
                                  placeholder="Edit perintah Anda..."
                                />
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingPromptIdx(null);
                                      setEditingPromptText('');
                                    }}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                                      darkMode
                                        ? 'bg-white/10 hover:bg-white/15 text-gray-200'
                                        : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
                                    }`}
                                  >
                                    Batal
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!editingPromptText.trim() || isGenerating}
                                    onClick={() => {
                                      if (editingPromptText.trim()) {
                                        handleSendMessage(undefined, editingPromptText.trim(), idx);
                                      }
                                    }}
                                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white transition cursor-pointer disabled:opacity-50 ${activeTheme.bg} ${activeTheme.hover}`}
                                  >
                                    Simpan & Kirim
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div
                                  className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed shadow ${activeTheme.bg} text-white rounded-br-none`}
                                >
                                  {msg.image && (
                                    <img src={msg.image} alt="Upload" className="max-h-48 rounded-xl mb-2 object-cover" />
                                  )}
                                  <div className="whitespace-pre-wrap">{msg.content}</div>
                                </div>
                                <div className="flex items-center gap-3 text-[11px] opacity-65 hover:opacity-100 transition pr-1">
                                  <button
                                    type="button"
                                    disabled={isGenerating}
                                    onClick={() => {
                                      setEditingPromptIdx(idx);
                                      setEditingPromptText(msg.content);
                                    }}
                                    className="hover:opacity-100 cursor-pointer flex items-center gap-1 transition disabled:opacity-40"
                                    title="Edit perintah"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    <span>Edit perintah</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(msg.content);
                                      setCopiedId(`user-${idx}`);
                                      setTimeout(() => setCopiedId(null), 1500);
                                    }}
                                    className="hover:opacity-100 cursor-pointer flex items-center gap-1 transition"
                                    title="Salin perintah"
                                  >
                                    {copiedId === `user-${idx}` ? (
                                      <Check className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                    <span>{copiedId === `user-${idx}` ? t.copiedBtn : 'Salin perintah'}</span>
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        ) : (
                          <div key={idx} className="flex justify-start">
                            <div
                              className={`w-full max-w-[92%] py-1 text-[15px] leading-relaxed ${
                                darkMode ? 'text-gray-100' : 'text-gray-900'
                              }`}
                            >
                              {msg.image && (
                                <img src={msg.image} alt="Upload" className="max-h-48 rounded-xl mb-2 object-cover" />
                              )}
                              <div className="whitespace-pre-wrap">{formatPlainAiText(msg.content)}</div>
                              {msg.sources && msg.sources.length > 0 && (
                                <div className="mt-3 pt-2 flex flex-wrap gap-1.5">
                                  {msg.sources.map((src, sIdx) => (
                                    <a
                                      key={sIdx}
                                      href={src.uri}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] transition ${
                                        darkMode
                                          ? 'bg-white/10 hover:bg-white/20 text-sky-300'
                                          : 'bg-black/5 hover:bg-black/10 text-sky-700'
                                      }`}
                                    >
                                      <Globe className="w-3 h-3 shrink-0" />
                                      <span className="truncate max-w-[200px]">{src.title}</span>
                                    </a>
                                  ))}
                                </div>
                              )}
                              <div className="mt-2.5 flex items-center gap-4 text-[11px] opacity-65">
                                <span>{msg.modelBadge || 'Nusa AI'}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(formatPlainAiText(msg.content));
                                    setCopiedId(String(idx));
                                    setTimeout(() => setCopiedId(null), 1500);
                                  }}
                                  className="hover:opacity-100 cursor-pointer flex items-center gap-1 transition"
                                >
                                  {copiedId === String(idx) ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                  <span>{copiedId === String(idx) ? t.copiedBtn : t.copyBtn}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handlePlayTts(formatPlainAiText(msg.content), idx)}
                                  className="hover:opacity-100 cursor-pointer flex items-center gap-1 transition"
                                  title={playingTtsIdx === idx ? t.stopAudioBtn : t.readAloudBtn}
                                >
                                  {ttsLoadingIdx === idx ? (
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  ) : playingTtsIdx === idx ? (
                                    <Square className="w-3 h-3 fill-current text-rose-400" />
                                  ) : (
                                    <Volume2 className="w-3.5 h-3.5" />
                                  )}
                                  <span>{playingTtsIdx === idx ? t.stopAudioBtn : t.readAloudBtn}</span>
                                </button>
                              </div>
                              {ttsErrorMsg && idx === activeChat.messages.length - 1 && (
                                <p className="text-[11px] text-rose-400 mt-1">{ttsErrorMsg}</p>
                              )}
                            </div>
                          </div>
                        )
                      )}
                    {isGenerating && !activeChat.messages[activeChat.messages.length - 1]?.content && (
                      <div
                        className={`flex items-center gap-3 py-1.5 text-[14px] font-normal select-none ${
                          darkMode ? 'text-[#e5e5e5]' : 'text-gray-800'
                        }`}
                      >
                        <svg className="w-5 h-5 shrink-0 opacity-95" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                          <rect
                            x="5"
                            y="3.8"
                            width="6.2"
                            height="13.2"
                            rx="2.6"
                            transform="rotate(18 8.1 10.4)"
                            fill="currentColor"
                          />
                          <rect
                            x="12.8"
                            y="7"
                            width="6.2"
                            height="13.2"
                            rx="2.6"
                            transform="rotate(18 15.9 13.6)"
                            fill="currentColor"
                          />
                        </svg>
                        <span className="tracking-[-0.01em] leading-none">{t.generating}</span>
                        <svg
                          className="w-[15px] h-[15px] shrink-0 nusa-boot-spinner opacity-90"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                        >
                          <circle
                            cx="12"
                            cy="12"
                            r="9"
                            stroke="currentColor"
                            strokeWidth="2.3"
                            strokeLinecap="round"
                            className="nusa-boot-spinner-arc"
                          />
                        </svg>
                        <button
                          type="button"
                          onClick={handleStopGeneration}
                          className={`ml-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition cursor-pointer ${
                            darkMode
                              ? 'border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-gray-200'
                              : 'border-gray-300 bg-gray-100 hover:bg-gray-200 text-gray-700'
                          }`}
                          title="Jeda / Hentikan respon"
                        >
                          <Square className="w-2.5 h-2.5 fill-current" />
                          <span>Jeda</span>
                        </button>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {activeChat.messages.length > 0 && (
                <div className="pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-4 pt-2 shrink-0">
                  {attachedImage && (
                    <div className={`mb-2 flex items-center gap-2 p-2 rounded-xl border w-fit ${glassCard}`}>
                      <img src={attachedImage} alt="Attachment" className="w-10 h-10 rounded-lg object-cover" />
                      <span className="text-xs font-medium">{t.imageAttached}</span>
                      <button onClick={() => setAttachedImage(null)} className="p-1 text-rose-400 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <form
                    onSubmit={handleSendMessage}
                    className={`w-full rounded-full shadow-xl p-1.5 sm:p-2 flex items-center space-x-1.5 sm:space-x-3 border ${glassInput}`}
                  >
                    <label className="p-2 opacity-60 hover:opacity-100 cursor-pointer transition shrink-0">
                      <Plus className="w-5 h-5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => setAttachedImage(reader.result as string);
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>

                    <input
                      type="text"
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      placeholder={activeChat.isTemporary ? t.temporaryChatPlaceholder : t.typeMessage}
                      className="flex-1 min-w-0 bg-transparent text-sm placeholder-gray-400 focus:outline-none px-1.5 sm:px-2"
                    />

                    <button
                      type="button"
                      onClick={() => setWebSearchPersonalization((prev) => !prev)}
                      className={`p-2 rounded-full transition cursor-pointer shrink-0 ${
                        webSearchPersonalization
                          ? 'text-emerald-400 bg-emerald-500/15 hover:bg-emerald-500/25'
                          : 'opacity-50 hover:opacity-100'
                      }`}
                      title={webSearchPersonalization ? 'Google Search Real-Time Aktif (klik untuk ubah)' : 'Aktifkan Google Search Real-Time'}
                    >
                      <Globe className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => startVoiceChat()}
                      className="p-2 opacity-60 hover:opacity-100 cursor-pointer transition shrink-0"
                      title={t.voiceTitle}
                    >
                      <Mic className="w-5 h-5" />
                    </button>

                    {isGenerating ? (
                      <button
                        type="button"
                        onClick={handleStopGeneration}
                        className={`p-2 rounded-full transition cursor-pointer shrink-0 flex items-center justify-center ${
                          darkMode
                            ? 'bg-white text-[#181818] hover:bg-gray-200'
                            : 'bg-gray-900 text-white hover:bg-gray-700'
                        }`}
                        title="Jeda / Hentikan respon"
                      >
                        <Square className="w-3.5 h-3.5 fill-current" />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={!inputMessage.trim() && !attachedImage}
                        className={`p-2 ${activeTheme.bg} ${activeTheme.hover} disabled:opacity-50 text-white rounded-full transition cursor-pointer shrink-0`}
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    )}
                  </form>
                </div>
              )}
            </div>
          )}

          {/* IMAGE STUDIO TAB - REDIRECTED TO DONATE */}
          {activeTab === 'image' && (
            <div className="flex-1 min-h-0 p-6 sm:p-12 max-w-2xl mx-auto w-full flex flex-col items-center justify-center text-center space-y-6">
              <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-amber-500/20 via-orange-500/20 to-pink-500/20 border border-white/15 flex items-center justify-center shadow-xl">
                <ImageIcon className="w-8 h-8 text-amber-400" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-white">Studio Foto Memerlukan Dukungan Donasi</h2>
                <p className="text-sm text-gray-300 leading-relaxed max-w-lg">
                  Donate saya agar saya update fitur buat foto dan video di masa depan nanti semoga anda terhibur.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUpgradeModal(true)}
                className="py-3 px-8 rounded-2xl bg-gradient-to-r from-teal-500 via-indigo-600 to-purple-600 hover:from-teal-400 hover:via-indigo-500 hover:to-purple-500 text-white font-bold text-base shadow-[0_8px_32px_rgba(99,102,241,0.4)] transition cursor-pointer"
              >
                Buka Halaman Donate Sekarang
              </button>
            </div>
          )}

          {/* VIDEO STUDIO TAB - REDIRECTED TO DONATE */}
          {activeTab === 'video' && (
            <div className="flex-1 min-h-0 p-6 sm:p-12 max-w-2xl mx-auto w-full flex flex-col items-center justify-center text-center space-y-6">
              <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-amber-500/20 via-orange-500/20 to-pink-500/20 border border-white/15 flex items-center justify-center shadow-xl">
                <Video className="w-8 h-8 text-amber-400" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-white">Studio Video Memerlukan Dukungan Donasi</h2>
                <p className="text-sm text-gray-300 leading-relaxed max-w-lg">
                  Donate saya agar saya update fitur buat foto dan video di masa depan nanti semoga anda terhibur.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowUpgradeModal(true)}
                className="py-3 px-8 rounded-2xl bg-gradient-to-r from-teal-500 via-indigo-600 to-purple-600 hover:from-teal-400 hover:via-indigo-500 hover:to-purple-500 text-white font-bold text-base shadow-[0_8px_32px_rgba(99,102,241,0.4)] transition cursor-pointer"
              >
                Buka Halaman Donate Sekarang
              </button>
            </div>
          )}

          {/* HISTORY TAB */}
          {activeTab === 'history' && (
            <div className="flex-1 min-h-0 p-4 sm:p-8 max-w-4xl mx-auto w-full space-y-6 overflow-y-auto">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <History className={`w-5 h-5 ${activeTheme.text}`} /> {t.historyHeader}
                </h2>
                <button
                  onClick={() => {
                    const freshId = String(Date.now());
                    setChats([{ id: freshId, title: t.newConversationTitle, updatedAt: t.justNow, messages: [] }]);
                    setActiveChatId(freshId);
                  }}
                  className="px-4 py-2 bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 border border-rose-500/30 rounded-xl text-xs font-medium cursor-pointer transition"
                >
                  {t.clearHistory}
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-3 opacity-50" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder={t.searchHistory}
                  className={`w-full text-xs pl-10 pr-4 py-2.5 rounded-xl border focus:outline-none ${glassInput}`}
                />
              </div>

              <div className="space-y-3">
                {(() => {
                  const q = historySearch.trim().toLowerCase();
                  const filteredHistory = chats.filter((c) => {
                    if (c.messages.length === 0 || c.isTemporary) return false;
                    if (!q) return true;
                    return (
                      c.title.toLowerCase().includes(q) ||
                      c.messages.some((m) => m.content.toLowerCase().includes(q))
                    );
                  });

                  if (filteredHistory.length === 0) {
                    return (
                      <div
                        className={`p-8 rounded-2xl border text-center space-y-2 ${glassCard} ${
                          darkMode ? 'text-gray-300' : 'text-gray-600'
                        }`}
                      >
                        <MessageSquare className="w-6 h-6 mx-auto opacity-50" />
                        <p className="text-xs font-medium">
                          {q ? `${t.noMatchingChats} "${historySearch}"` : t.noHistoryYet}
                        </p>
                      </div>
                    );
                  }

                  return filteredHistory.map((chat) => {
                    const isRenaming = renamingChatId === chat.id;
                    return (
                      <div
                        key={chat.id}
                        className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${glassCard}`}
                      >
                        <div className="flex items-center space-x-3 min-w-0 flex-1">
                          <MessageSquare className={`w-4 h-4 shrink-0 ${activeTheme.text}`} />
                          <div className="min-w-0 flex-1">
                            {isRenaming ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  autoFocus
                                  value={renameChatDraft}
                                  onChange={(e) => setRenameChatDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleRenameChat(chat.id, renameChatDraft);
                                    } else if (e.key === 'Escape') {
                                      e.preventDefault();
                                      setRenamingChatId(null);
                                      setRenameChatDraft('');
                                    }
                                  }}
                                  onBlur={() => handleRenameChat(chat.id, renameChatDraft)}
                                  className={`flex-1 min-w-0 px-2.5 py-1 rounded-lg text-xs border focus:outline-none ${
                                    darkMode
                                      ? 'bg-[#1a1a1d] border-white/20 text-white'
                                      : 'bg-white border-gray-300 text-gray-900'
                                  }`}
                                />
                                <button
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => handleRenameChat(chat.id, renameChatDraft)}
                                  className="p-1.5 rounded-lg hover:bg-emerald-500/15 text-emerald-400 cursor-pointer"
                                  title={t.saveNameTitle}
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => {
                                    setRenamingChatId(null);
                                    setRenameChatDraft('');
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-rose-500/15 text-rose-400 cursor-pointer"
                                  title={t.cancelBtn}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <h3 className="text-xs font-bold truncate">{chat.title}</h3>
                                <p className="text-[11px] opacity-60 tabular-nums">
                                  {chat.messages.length} {t.messagesCount} · {chat.updatedAt}
                                </p>
                              </>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isRenaming && (
                            <button
                              type="button"
                              onClick={() => {
                                setRenamingChatId(chat.id);
                                setRenameChatDraft(chat.title);
                              }}
                              className={`p-2 rounded-xl border text-xs cursor-pointer transition ${
                                darkMode
                                  ? 'border-white/10 text-gray-300 hover:bg-white/10 hover:text-sky-400'
                                  : 'border-gray-200 text-gray-600 hover:bg-gray-100 hover:text-sky-600'
                              }`}
                              title={t.renameChatTitle}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteChat(chat.id)}
                            className={`p-2 rounded-xl border text-xs cursor-pointer transition ${
                              darkMode
                                ? 'border-white/10 text-gray-300 hover:bg-rose-500/15 hover:text-rose-400'
                                : 'border-gray-200 text-gray-600 hover:bg-rose-50 hover:text-rose-600'
                            }`}
                            title={t.deleteChatTitle}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setActiveChatId(chat.id);
                              setActiveTab('chat');
                            }}
                            className={`px-3.5 py-1.5 ${activeTheme.bg} text-white rounded-xl text-xs font-medium cursor-pointer shrink-0`}
                          >
                            {t.openBtn}
                          </button>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* CARI VIEW (INTEGRATED M365 + OBROLAN)      */}
          {/* ========================================== */}
          {activeTab === 'search' && (
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col items-center">
              <input
                ref={searchFileUploadRef}
                type="file"
                multiple
                accept=".txt,.md,.csv,.json,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.pdf,.eml,.msg"
                onChange={handleUploadIntegratedFiles}
                className="hidden"
              />

              <div className="w-full max-w-[680px] pt-6 sm:pt-12 pb-16">
                {/* Main Heading matching Screenshot */}
                <h1 className="text-[28px] sm:text-[32px] font-medium tracking-tight mb-6">
                  {t.searchHeading}
                </h1>

                {/* Pill Search Input */}
                <div className={`w-full rounded-full border px-5 py-3.5 flex items-center gap-3 transition mb-4 ${glassInput}`}>
                  <Search className="w-4 h-4 opacity-60 shrink-0" />
                  <input
                    ref={searchPageInputRef}
                    type="text"
                    value={searchPageQuery}
                    onChange={(e) => setSearchPageQuery(e.target.value)}
                    placeholder={t.searchInputPlaceholder}
                    className={`flex-1 bg-transparent text-sm focus:outline-none ${
                      darkMode ? 'text-white placeholder-gray-400' : 'text-gray-900 placeholder-gray-500'
                    }`}
                  />
                  {searchPageQuery && (
                    <button
                      onClick={() => setSearchPageQuery('')}
                      className={`p-1 rounded-full transition cursor-pointer ${
                        darkMode ? 'text-gray-400 hover:text-white hover:bg-white/10' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                      title={t.clearSearchTitle}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => searchFileUploadRef.current?.click()}
                    className={`p-1.5 rounded-full transition cursor-pointer ${
                      darkMode ? 'text-gray-300 hover:text-white hover:bg-white/10' : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    }`}
                    title={t.uploadDeviceFileTitle}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Integrated Apps & Results Card */}
                <div className={`w-full rounded-2xl border p-5 sm:p-6 transition ${glassCard}`}>
                  {/* 5 Microsoft 365 App Icons Row */}
                  <div className="flex items-center justify-start sm:justify-between gap-4 sm:gap-6 flex-wrap px-2 sm:px-4 pb-5">
                    {(
                      [
                        {
                          id: 'outlook' as const,
                          label: 'Outlook',
                          Icon: OutlookAppIcon,
                          webUrl: 'https://outlook.live.com',
                        },
                        {
                          id: 'onedrive' as const,
                          label: 'OneDrive',
                          Icon: OneDriveAppIcon,
                          webUrl: 'https://onedrive.live.com',
                        },
                        {
                          id: 'word' as const,
                          label: 'Word',
                          Icon: WordAppIcon,
                          webUrl: 'https://www.office.com/launch/word',
                        },
                        {
                          id: 'excel' as const,
                          label: 'Excel',
                          Icon: ExcelAppIcon,
                          webUrl: 'https://www.office.com/launch/excel',
                        },
                        {
                          id: 'powerpoint' as const,
                          label: 'PowerPoint',
                          Icon: PowerPointAppIcon,
                          webUrl: 'https://www.office.com/launch/powerpoint',
                        },
                      ] as const
                    ).map((app) => {
                      const isActive = searchSourceFilter === app.id;
                      return (
                        <button
                          key={app.id}
                          onClick={() => setSearchSourceFilter(isActive ? 'all' : app.id)}
                          className="flex flex-col items-center gap-2 group cursor-pointer"
                        >
                          <div
                            className={`w-12 h-12 rounded-xl flex items-center justify-center transition ${
                              isActive
                                ? darkMode
                                  ? 'bg-[#38383d] ring-2 ring-white/40'
                                  : 'bg-gray-200 ring-2 ring-gray-900/30'
                                : darkMode
                                ? 'bg-[#2f2f32] group-hover:bg-[#38383c]'
                                : 'bg-gray-100 group-hover:bg-gray-200'
                            }`}
                          >
                            <app.Icon className="w-6 h-6" />
                          </div>
                          <span
                            className={`text-xs transition ${
                              isActive
                                ? darkMode
                                  ? 'text-white font-semibold'
                                  : 'text-gray-900 font-semibold'
                                : darkMode
                                ? 'text-gray-300 group-hover:text-white'
                                : 'text-gray-700 group-hover:text-gray-900'
                            }`}
                          >
                            {app.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Contextual Integration Action Strip when a specific app is clicked */}
                  {searchSourceFilter !== 'all' && (
                    <div
                      className={`mb-4 px-3 py-2.5 rounded-xl border flex items-center justify-between flex-wrap gap-2 text-xs ${
                        darkMode ? 'bg-[#1d1d1f] border-white/[0.08] text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-800'
                      }`}
                    >
                      <span className="font-medium capitalize">
                        Filter: {searchSourceFilter === 'onedrive' ? 'OneDrive' : searchSourceFilter === 'powerpoint' ? 'PowerPoint' : searchSourceFilter}
                      </span>
                      <div className="flex items-center gap-2 flex-wrap">
                        {(searchSourceFilter === 'word' || searchSourceFilter === 'excel' || searchSourceFilter === 'powerpoint') && (
                          <button
                            onClick={() => {
                              setPustakaPrompt('');
                              setPustakaError('');
                              setPustakaModalType(
                                searchSourceFilter === 'word'
                                  ? 'dokumen'
                                  : searchSourceFilter === 'excel'
                                  ? 'buku-kerja'
                                  : 'presentasi'
                              );
                            }}
                            className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
                              darkMode ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                            }`}
                          >
                            {t.createInLibraryBtn}
                          </button>
                        )}
                        <button
                          onClick={() => searchFileUploadRef.current?.click()}
                          className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
                            darkMode ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                          }`}
                        >
                          {t.uploadFileBtn}
                        </button>
                        <a
                          href={
                            searchSourceFilter === 'outlook'
                              ? 'https://outlook.live.com'
                              : searchSourceFilter === 'onedrive'
                              ? 'https://onedrive.live.com'
                              : `https://www.office.com/launch/${searchSourceFilter}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium transition ${
                            darkMode ? 'bg-white/10 hover:bg-white/15 text-white' : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                          }`}
                        >
                          <span>{t.openWebBtn}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          onClick={() => setSearchSourceFilter('all')}
                          className="text-[11px] opacity-65 hover:opacity-100 px-1.5 cursor-pointer"
                        >
                          {t.allFilterBtn}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Unified Results List: Files + Pustaka + Buku Catatan + Obrolan */}
                  <div className="space-y-1">
                    {(() => {
                      const q = searchPageQuery.trim().toLowerCase();

                      type UnifiedResult = {
                        key: string;
                        kind: 'file' | 'pustaka' | 'notebook' | 'chat';
                        source: 'outlook' | 'onedrive' | 'word' | 'excel' | 'powerpoint' | 'chat';
                        title: string;
                        meta: string;
                        snippet?: string;
                        onOpen: () => void;
                        onDelete?: () => void;
                      };

                      const fileResults: UnifiedResult[] = integratedFiles
                        .filter((f) => {
                          if (searchSourceFilter !== 'all' && f.source !== searchSourceFilter) return false;
                          if (!q) return true;
                          return f.name.toLowerCase().includes(q) || f.content.toLowerCase().includes(q);
                        })
                        .map((f) => ({
                          key: `file-${f.id}`,
                          kind: 'file',
                          source: f.source,
                          title: f.name,
                          meta: `${f.sizeLabel} · ${f.updatedAt}`,
                          onOpen: () => setSelectedSearchFileId(f.id),
                          onDelete: () => {
                            setIntegratedFiles((prev) => {
                              const updated = prev.filter((item) => item.id !== f.id);
                              localStorage.setItem('nusa_search_files', JSON.stringify(updated));
                              return updated;
                            });
                          },
                        }));

                      const pustakaResults: UnifiedResult[] = libraryItems
                        .filter((item) => {
                          const mappedSource: 'word' | 'excel' | 'powerpoint' | 'onedrive' =
                            item.type === 'dokumen'
                              ? 'word'
                              : item.type === 'buku-kerja'
                              ? 'excel'
                              : item.type === 'presentasi'
                              ? 'powerpoint'
                              : 'onedrive';
                          if (searchSourceFilter !== 'all' && mappedSource !== searchSourceFilter) return false;
                          if (!q) return true;
                          return item.title.toLowerCase().includes(q) || item.content.toLowerCase().includes(q);
                        })
                        .map((item) => {
                          const mappedSource: 'word' | 'excel' | 'powerpoint' | 'onedrive' =
                            item.type === 'dokumen'
                              ? 'word'
                              : item.type === 'buku-kerja'
                              ? 'excel'
                              : item.type === 'presentasi'
                              ? 'powerpoint'
                              : 'onedrive';
                          return {
                            key: `pustaka-${item.id}`,
                            kind: 'pustaka',
                            source: mappedSource,
                            title: item.title,
                            meta: `Pustaka · ${item.createdAt}`,
                            onOpen: () => {
                              setSelectedLibraryItemId(item.id);
                              setActiveTab('pustaka');
                            },
                          };
                        });

                      const notebookResults: UnifiedResult[] = notebooks
                        .filter((nb) => {
                          if (searchSourceFilter !== 'all' && searchSourceFilter !== 'onedrive') return false;
                          if (!q) return true;
                          return nb.title.toLowerCase().includes(q) || nb.content.toLowerCase().includes(q);
                        })
                        .map((nb) => ({
                          key: `nb-${nb.id}`,
                          kind: 'notebook',
                          source: 'onedrive',
                          title: nb.title,
                          meta: `Buku Catatan · ${nb.updatedAt}`,
                          onOpen: () => {
                            setActiveNotebookId(nb.id);
                            setActiveTab('notebooks');
                          },
                        }));

                      const chatResults: UnifiedResult[] =
                        searchSourceFilter === 'all'
                          ? chats
                              .filter((c) => {
                                if (c.messages.length === 0) return false;
                                if (!q) return true;
                                return (
                                  c.title.toLowerCase().includes(q) ||
                                  c.messages.some((m) => m.content.toLowerCase().includes(q))
                                );
                              })
                              .map((c) => {
                                const matchedMsg = q
                                  ? c.messages.find((m) => m.content.toLowerCase().includes(q))
                                  : c.messages[c.messages.length - 1];
                                return {
                                  key: `chat-${c.id}`,
                                  kind: 'chat' as const,
                                  source: 'chat' as const,
                                  title: c.title,
                                  meta: `${t.chatTab} · ${c.messages.length} ${t.messagesCount} · ${c.updatedAt}`,
                                  snippet: matchedMsg?.content?.replace(/\s+/g, ' ').trim(),
                                  onOpen: () => {
                                    setActiveChatId(c.id);
                                    setActiveTab('chat');
                                  },
                                };
                              })
                          : [];

                      const allResults = [...fileResults, ...pustakaResults, ...notebookResults, ...chatResults];

                      if (allResults.length === 0) {
                        return (
                          <div className="py-10 px-4 text-center space-y-3">
                            <p className="text-sm font-medium opacity-80">
                              {q
                                ? `${t.noSearchMatch} "${searchPageQuery}"`
                                : searchSourceFilter === 'all'
                                ? t.noFilesOrChatsYet
                                : `${t.noConnectedSourcePrefix} ${searchSourceFilter}`}
                            </p>
                            <p className="text-xs opacity-55 max-w-md mx-auto leading-relaxed">
                              {t.searchEmptyHint}
                            </p>
                            <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
                              <button
                                onClick={() => searchFileUploadRef.current?.click()}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition cursor-pointer ${
                                  darkMode ? 'bg-white text-[#181818] hover:bg-gray-200' : 'bg-gray-900 text-white hover:bg-gray-800'
                                }`}
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>{t.uploadFileBtn}</span>
                              </button>
                              <button
                                onClick={() => {
                                  const newChatId = String(Date.now());
                                  setChats((prev) => [
                                    { id: newChatId, title: t.newConversationTitle, updatedAt: t.justNow, messages: [] },
                                    ...prev,
                                  ]);
                                  setActiveChatId(newChatId);
                                  setActiveTab('chat');
                                }}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium border transition cursor-pointer ${
                                  darkMode
                                    ? 'border-white/15 text-gray-200 hover:bg-white/10'
                                    : 'border-gray-300 text-gray-700 hover:bg-gray-100'
                                }`}
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>{t.newChat}</span>
                              </button>
                            </div>
                          </div>
                        );
                      }

                      return allResults.map((item) => (
                        <div
                          key={item.key}
                          onClick={item.onOpen}
                          className={`px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition group ${
                            darkMode ? 'hover:bg-white/[0.06]' : 'hover:bg-gray-100'
                          }`}
                        >
                          <div className="flex items-center gap-3.5 min-w-0 flex-1">
                            {/* Document / Integration Icon */}
                            <div className="w-7 h-7 flex items-center justify-center shrink-0">
                              {item.source === 'word' ? (
                                <WordAppIcon className="w-6 h-6" />
                              ) : item.source === 'excel' ? (
                                <ExcelAppIcon className="w-6 h-6" />
                              ) : item.source === 'powerpoint' ? (
                                <PowerPointAppIcon className="w-6 h-6" />
                              ) : item.source === 'outlook' ? (
                                <OutlookAppIcon className="w-6 h-6" />
                              ) : item.source === 'chat' ? (
                                <MessageSquare className="w-5 h-5 opacity-75" />
                              ) : (
                                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none">
                                  <path
                                    d="M6 3C4.9 3 4 3.9 4 5V19C4 20.1 4.9 21 6 21H18C19.1 21 20 20.1 20 19V8.5L14.5 3H6Z"
                                    fill={darkMode ? '#E5E7EB' : '#374151'}
                                  />
                                  <path d="M14.5 3V8.5H20" fill={darkMode ? '#9CA3AF' : '#9CA3AF'} />
                                  <rect x="7" y="11.5" width="10" height="1.5" rx="0.75" fill={darkMode ? '#242426' : '#FFFFFF'} />
                                  <rect x="7" y="14.5" width="10" height="1.5" rx="0.75" fill={darkMode ? '#242426' : '#FFFFFF'} />
                                  <rect x="7" y="17.5" width="6.5" height="1.5" rx="0.75" fill={darkMode ? '#242426' : '#FFFFFF'} />
                                </svg>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="text-[13px] font-medium truncate">{item.title}</p>
                              <div className="flex items-center gap-1.5 text-[11px] opacity-60 tabular-nums mt-0.5">
                                {item.source !== 'chat' && <Cloud className="w-3 h-3 shrink-0" />}
                                <span>·</span>
                                <span className="truncate">{item.meta}</span>
                              </div>
                              {item.snippet && q && (
                                <p className="text-[11px] opacity-50 truncate mt-0.5">{item.snippet}</p>
                              )}
                            </div>
                          </div>

                          {item.onDelete && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                item.onDelete?.();
                              }}
                              className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:text-rose-400 transition cursor-pointer shrink-0"
                              title={t.removeFromSearchTitle}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* PUSTAKA VIEW (MATCHING SCREENSHOT 1)       */}
          {/* ========================================== */}
          {activeTab === 'pustaka' && (
            <div className="flex-1 min-h-0 p-4 sm:p-8 max-w-5xl mx-auto w-full flex flex-col overflow-y-auto">
              {/* Top Title + "Buat sesuatu yang baru v" */}
              <div className="flex items-center gap-4 mb-6 relative">
                <h1 className="text-[28px] font-bold tracking-tight">{t.libraryNav}</h1>
                <span className="h-5 w-px bg-white/15" />
                <div className="relative">
                  <button
                    onClick={() => setPustakaCreateDropdown(!pustakaCreateDropdown)}
                    className="flex items-center gap-1.5 text-sm text-gray-300 hover:text-white transition cursor-pointer"
                  >
                    <span>{t.createSomethingNew}</span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                  </button>
                  {pustakaCreateDropdown && (
                    <div
                      className={`absolute left-0 mt-2 w-48 rounded-2xl border p-1.5 shadow-2xl z-30 ${
                        darkMode ? 'bg-[#252527] border-white/10 text-gray-100' : 'bg-white border-gray-200 text-gray-900'
                      }`}
                    >
                      {(
                        [
                          { id: 'dokumen', label: t.docWord },
                          { id: 'presentasi', label: t.presWord },
                          { id: 'buku-kerja', label: t.workbookWord },
                          { id: 'halaman', label: t.pageWord },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          onClick={() => {
                            setPustakaModalType(opt.id);
                            setPustakaError('');
                            setPustakaCreateDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs hover:bg-white/10 transition cursor-pointer"
                        >
                          {opt.label}
                        </button>
                      ))}
                      <button
                        onClick={() => {
                          setPustakaCreateDropdown(false);
                          setActiveTab('image');
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs hover:bg-white/10 transition cursor-pointer"
                      >
                        {t.imageStudioOption}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* 5 Quick Action Cards matching Screenshot */}
              <div className="flex flex-wrap items-start gap-4 mb-8">
                {(
                  [
                    {
                      id: 'dokumen' as const,
                      label: t.docWord,
                      icon: (
                        <svg className="w-7 h-7" viewBox="0 0 28 28" fill="none">
                          <rect x="7" y="4" width="16" height="20" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                          <line x1="11" y1="9.5" x2="19.5" y2="9.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                          <line x1="12.5" y1="14" x2="19.5" y2="14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                          <line x1="12.5" y1="18.5" x2="19.5" y2="18.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                          <rect x="3" y="10" width="10" height="10" rx="2" fill="currentColor" />
                          <path
                            d="M5.2 12.6L6.3 17.4L7.9 13.7L9.5 17.4L10.6 12.6"
                            stroke={darkMode ? '#252527' : '#ffffff'}
                            strokeWidth="1.35"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ),
                    },
                    {
                      id: 'presentasi' as const,
                      label: t.presWord,
                      icon: (
                        <svg className="w-7 h-7" viewBox="0 0 28 28" fill="none">
                          <circle cx="15" cy="13" r="9" stroke="currentColor" strokeWidth="1.6" />
                          <path d="M15 4V13L22.5 17.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                          <path d="M15 13L21 6.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                          <rect x="3" y="12.5" width="10" height="10" rx="2" fill="currentColor" />
                          <path
                            d="M6.2 20V15H8.2C9.1 15 9.7 15.5 9.7 16.4C9.7 17.3 9.1 17.8 8.2 17.8H6.2"
                            stroke={darkMode ? '#252527' : '#ffffff'}
                            strokeWidth="1.35"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ),
                    },
                    {
                      id: 'buku-kerja' as const,
                      label: t.workbookWord,
                      icon: (
                        <svg className="w-7 h-7" viewBox="0 0 28 28" fill="none">
                          <rect x="7" y="5" width="16" height="18" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                          <line x1="14.5" y1="5" x2="14.5" y2="23" stroke="currentColor" strokeWidth="1.5" />
                          <line x1="7" y1="11" x2="23" y2="11" stroke="currentColor" strokeWidth="1.5" />
                          <line x1="11" y1="17" x2="23" y2="17" stroke="currentColor" strokeWidth="1.5" />
                          <rect x="3" y="11" width="10" height="10" rx="2" fill="currentColor" />
                          <path
                            d="M5.7 13.6L10.3 18.4M10.3 13.6L5.7 18.4"
                            stroke={darkMode ? '#252527' : '#ffffff'}
                            strokeWidth="1.4"
                            strokeLinecap="round"
                          />
                        </svg>
                      ),
                    },
                    {
                      id: 'halaman' as const,
                      label: t.pageWord,
                      icon: (
                        <svg className="w-7 h-7" viewBox="0 0 28 28" fill="none">
                          <path
                            d="M7 22C7 14 10.5 8 15.5 6C15.5 11.5 13 18 7 22Z"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M15.5 6C18.5 7.5 21 11 21 16.5C17.5 18 13 20 7 22"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinejoin="round"
                          />
                          <path
                            d="M14.5 11.5C16.5 13 17.5 15.5 17.5 18.5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                        </svg>
                      ),
                    },
                    {
                      id: 'gambar' as const,
                      label: t.imageWord,
                      icon: (
                        <svg className="w-7 h-7" viewBox="0 0 28 28" fill="none">
                          <rect x="4.5" y="5.5" width="19" height="17" rx="3" stroke="currentColor" strokeWidth="1.6" />
                          <circle cx="17.5" cy="10.5" r="1.6" stroke="currentColor" strokeWidth="1.5" />
                          <path
                            d="M5 19L10.5 13.5L15 18L18 15L23 19.5"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ),
                    },
                  ]
                ).map((card) => (
                  <button
                    key={card.id}
                    onClick={() => {
                      if (card.id === 'gambar') {
                        setActiveTab('image');
                      } else {
                        setPustakaModalType(card.id);
                        setPustakaError('');
                      }
                    }}
                    className="flex flex-col items-center gap-2 group cursor-pointer"
                  >
                    <div
                      className={`w-[100px] h-[94px] rounded-2xl border flex items-center justify-center transition ${glassCard} ${
                        darkMode
                          ? 'group-hover:bg-white/10 group-hover:border-white/25 text-gray-200'
                          : 'group-hover:bg-white/85 text-gray-800'
                      }`}
                    >
                      {card.icon}
                    </div>
                    <span className="text-xs text-gray-300 group-hover:text-white">{card.label}</span>
                  </button>
                ))}
              </div>

              {/* Filter Tabs + View Controls Row */}
              <div className="flex items-center justify-between flex-wrap gap-3 mb-8">
                <div className="flex items-center gap-2">
                  {(
                    [
                      { id: 'output', label: t.filterOutput },
                      { id: 'terbaru', label: t.filterRecent },
                      { id: 'dibagikan', label: t.filterShared },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setPustakaFilter(tab.id)}
                      className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                        pustakaFilter === tab.id
                          ? darkMode
                            ? 'bg-white text-[#181818]'
                            : 'bg-gray-900 text-white'
                          : darkMode
                          ? 'text-gray-300 hover:bg-white/10'
                          : 'text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                  <span className="h-4 w-px bg-white/15 mx-1" />
                  <Cloud className="w-4 h-4 text-gray-400" />
                </div>

                <div className="flex items-center gap-2">
                  {pustakaSearchOpen && (
                    <input
                      type="text"
                      value={pustakaSearchQuery}
                      onChange={(e) => setPustakaSearchQuery(e.target.value)}
                      placeholder={t.searchLibraryPlaceholder}
                      className={`text-xs px-3 py-1.5 rounded-full border focus:outline-none ${glassInput} ${
                        darkMode ? 'text-white' : 'text-gray-900'
                      }`}
                    />
                  )}
                  <button
                    onClick={() => setPustakaSearchOpen(!pustakaSearchOpen)}
                    className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                    title={t.searchNav}
                  >
                    <Search className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setPustakaFilter(pustakaFilter === 'terbaru' ? 'output' : 'terbaru')}
                    className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                    title={t.sortTitle}
                  >
                    <ListFilter className="w-4 h-4" />
                  </button>
                  <div
                    className={`flex items-center rounded-lg border p-0.5 ${glassSubtle}`}
                  >
                    <button
                      onClick={() => setPustakaViewMode('grid')}
                      className={`p-1.5 rounded-md transition cursor-pointer ${
                        pustakaViewMode === 'grid'
                          ? darkMode
                            ? 'bg-white/15 text-white'
                            : 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-400 hover:text-white'
                      }`}
                      title={t.gridViewTitle}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setPustakaViewMode('list')}
                      className={`p-1.5 rounded-md transition cursor-pointer ${
                        pustakaViewMode === 'list'
                          ? darkMode
                            ? 'bg-white/15 text-white'
                            : 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-400 hover:text-white'
                      }`}
                      title={t.listViewTitle}
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Combined Pustaka Items (User Docs + Studio Generated Images) */}
              {(() => {
                const combinedItems = [
                  ...libraryItems,
                  ...generatedImages.map((img) => ({
                    id: img.id,
                    type: 'gambar' as const,
                    title: img.prompt,
                    content: img.model || 'Studio Foto Nusa AI',
                    imageUrl: img.url,
                    shared: false,
                    createdAt: t.justNow,
                  })),
                ].filter((item) => {
                  if (pustakaFilter === 'dibagikan' && !item.shared) return false;
                  if (pustakaSearchQuery.trim()) {
                    return item.title.toLowerCase().includes(pustakaSearchQuery.toLowerCase());
                  }
                  return true;
                });

                if (combinedItems.length === 0) {
                  return (
                    <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
                      <SquarePen className="w-7 h-7 text-gray-300 mb-3 stroke-[1.6]" />
                      <h3 className="text-base font-semibold mb-1.5">{t.pustakaEmptyTitle}</h3>
                      <p className="text-xs text-gray-400 max-w-sm leading-relaxed mb-5">
                        {t.pustakaEmptyDesc}
                      </p>
                      <button
                        onClick={() => {
                          setPustakaModalType('dokumen');
                          setPustakaError('');
                        }}
                        className={`px-8 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                          darkMode ? 'bg-white text-[#181818] hover:bg-gray-200' : 'bg-gray-900 text-white hover:bg-gray-800'
                        }`}
                      >
                        {t.createWord}
                      </button>
                    </div>
                  );
                }

                const activePreview = combinedItems.find((i) => i.id === selectedLibraryItemId);

                return (
                  <div className="space-y-6">
                    {activePreview && (
                      <div className={`p-5 rounded-2xl border space-y-3 ${glassCard}`}>
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-white/10 text-gray-300">
                              {activePreview.type}
                            </span>
                            <h3 className="text-sm font-bold mt-1">{activePreview.title}</h3>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(activePreview.content);
                                setCopiedId(activePreview.id);
                                setTimeout(() => setCopiedId(null), 1500);
                              }}
                              className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-xs cursor-pointer flex items-center gap-1"
                            >
                              {copiedId === activePreview.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedId === activePreview.id ? t.copiedBtn : t.copyBtn}</span>
                            </button>
                            <button
                              onClick={() => setSelectedLibraryItemId(null)}
                              className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                        {activePreview.imageUrl ? (
                          <img src={activePreview.imageUrl} alt={activePreview.title} className="max-h-80 rounded-xl object-contain" />
                        ) : (
                          <div className="text-xs text-gray-200 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto">
                            {activePreview.content || t.writingStatus}
                          </div>
                        )}
                      </div>
                    )}

                    <div className={pustakaViewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4' : 'space-y-2.5'}>
                      {combinedItems.map((item) => (
                        <div
                          key={item.id}
                          onClick={() => setSelectedLibraryItemId(item.id)}
                          className={`p-4 rounded-2xl border cursor-pointer transition ${glassCard} ${
                            darkMode ? 'hover:border-white/25' : 'hover:border-gray-400'
                          } ${pustakaViewMode === 'list' ? 'flex items-center justify-between gap-4' : 'space-y-2'}`}
                        >
                          {item.imageUrl && pustakaViewMode === 'grid' && (
                            <img src={item.imageUrl} alt={item.title} className="w-full h-32 object-cover rounded-xl mb-2" />
                          )}
                          <div className="min-w-0 flex-1">
                            <span className="text-[10px] uppercase tracking-wider text-indigo-400 font-semibold">
                              {item.type}
                            </span>
                            <h4 className="text-xs font-semibold truncate mt-0.5">{item.title}</h4>
                            {!item.imageUrl && pustakaViewMode === 'grid' && (
                              <p className="text-[11px] text-gray-400 line-clamp-2 mt-1">{item.content}</p>
                            )}
                          </div>
                          <span className="text-[10px] text-gray-400 shrink-0">{item.createdAt}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* ========================================== */}
          {/* BUKU CATATAN VIEW (MATCHING SCREENSHOT 2)  */}
          {/* ========================================== */}
          {activeTab === 'notebooks' && (
            <div className="flex-1 min-h-0 p-4 sm:p-8 max-w-5xl mx-auto w-full flex flex-col overflow-y-auto">
              {/* Top Row: Buku Catatan + "+ Buku catatan baru" */}
              <div className="flex items-center justify-between gap-4 mb-5">
                <h1 className="text-[28px] font-bold tracking-tight">{t.notebooksNav}</h1>
                <button
                  onClick={() => {
                    const newNbId = 'nb-' + Date.now();
                    setNotebooks((prev) => [
                      {
                        id: newNbId,
                        title: `${t.notebookDefaultPrefix} ${prev.length + 1}`,
                        content: '',
                        scope: 'private',
                        updatedAt: t.justNow,
                      },
                      ...prev,
                    ]);
                    setActiveNotebookId(newNbId);
                  }}
                  className={`px-4 py-1.5 rounded-full border text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${glassSubtle}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.newNotebookBtn.replace(/^\+\s*/, '')}</span>
                </button>
              </div>

              {/* Filter Tabs + Right Controls */}
              <div className="flex items-center justify-between flex-wrap gap-3 mb-7">
                <div className="flex items-center gap-2">
                  {(
                    [
                      { id: 'semua', label: t.filterAll },
                      { id: 'bersama', label: t.sharedWord },
                      { id: 'hanya-anda', label: t.filterOnlyYou },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setNotebookFilter(tab.id)}
                      className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                        notebookFilter === tab.id
                          ? darkMode
                            ? 'bg-white text-[#181818]'
                            : 'bg-gray-900 text-white'
                          : darkMode
                          ? 'text-gray-300 hover:bg-white/10'
                          : 'text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  {notebookSearchOpen && (
                    <input
                      type="text"
                      value={notebookSearchQuery}
                      onChange={(e) => setNotebookSearchQuery(e.target.value)}
                      placeholder={t.searchNotebookPlaceholder}
                      className={`text-xs px-3 py-1.5 rounded-full border focus:outline-none ${glassInput} ${
                        darkMode ? 'text-white' : 'text-gray-900'
                      }`}
                    />
                  )}
                  <span className="w-4 h-4 rounded-full border-2 border-gray-500 inline-block mr-1" title={t.syncedTitle} />
                  <button
                    onClick={() => setNotebookSearchOpen(!notebookSearchOpen)}
                    className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                    title={t.searchNav}
                  >
                    <Search className="w-4 h-4" />
                  </button>
                  <div
                    className={`flex items-center rounded-lg border p-0.5 ${glassSubtle}`}
                  >
                    <button
                      onClick={() => setNotebookViewMode('grid')}
                      className={`p-1.5 rounded-md transition cursor-pointer ${
                        notebookViewMode === 'grid'
                          ? darkMode
                            ? 'bg-white/15 text-white'
                            : 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setNotebookViewMode('list')}
                      className={`p-1.5 rounded-md transition cursor-pointer ${
                        notebookViewMode === 'list'
                          ? darkMode
                            ? 'bg-white/15 text-white'
                            : 'bg-white text-gray-900 shadow-sm'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Active Notebook Editor (if opened) */}
              {activeNotebookId && (() => {
                const nb = notebooks.find((n) => n.id === activeNotebookId);
                if (!nb) return null;
                return (
                  <div className={`mb-6 p-5 rounded-2xl border space-y-3 ${glassCard}`}>
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <input
                        type="text"
                        value={nb.title}
                        onChange={(e) =>
                          setNotebooks((prev) =>
                            prev.map((n) => (n.id === nb.id ? { ...n, title: e.target.value, updatedAt: t.justNow } : n))
                          )
                        }
                        className="text-base font-bold bg-transparent focus:outline-none flex-1 min-w-[200px]"
                      />
                      <div className="flex items-center gap-2">
                        <select
                          value={nb.scope}
                          onChange={(e) =>
                            setNotebooks((prev) =>
                              prev.map((n) =>
                                n.id === nb.id ? { ...n, scope: e.target.value as 'private' | 'shared' } : n
                              )
                            )
                          }
                          className={`text-xs px-3 py-1.5 rounded-full border focus:outline-none ${
                            darkMode ? 'bg-[#1b1b1d] border-white/15 text-gray-200' : 'bg-gray-100 border-gray-300'
                          }`}
                        >
                          <option value="private">{t.filterOnlyYou}</option>
                          <option value="shared">{t.sharedWord}</option>
                        </select>
                        <button
                          onClick={() => handleNotebookAiAssist(nb.id)}
                          disabled={isAssistingNotebook}
                          className={`px-3.5 py-1.5 rounded-full ${activeTheme.bg} ${activeTheme.hover} disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer`}
                        >
                          {isAssistingNotebook ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                          <span>{t.developWithAiBtn}</span>
                        </button>
                        <button
                          onClick={() => setActiveNotebookId(null)}
                          className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={8}
                      value={nb.content}
                      onChange={(e) =>
                        setNotebooks((prev) =>
                          prev.map((n) => (n.id === nb.id ? { ...n, content: e.target.value, updatedAt: t.justNow } : n))
                        )
                      }
                      placeholder={t.notebookPlaceholder}
                      className={`w-full text-xs p-3.5 rounded-xl border focus:outline-none leading-relaxed ${
                        darkMode ? 'bg-[#1a1a1c] border-white/10 text-gray-100' : 'bg-gray-50 border-gray-200 text-gray-900'
                      }`}
                    />
                  </div>
                );
              })()}

              {/* Notebooks Grid with "+ Buat baru" Dashed Card */}
              <div className={notebookViewMode === 'grid' ? 'flex flex-wrap gap-4' : 'space-y-2.5'}>
                <button
                  onClick={() => {
                    const newNbId = 'nb-' + Date.now();
                    setNotebooks((prev) => [
                      {
                        id: newNbId,
                        title: `${t.notebookDefaultPrefix} ${prev.length + 1}`,
                        content: '',
                        scope: notebookFilter === 'bersama' ? 'shared' : 'private',
                        updatedAt: t.justNow,
                      },
                      ...prev,
                    ]);
                    setActiveNotebookId(newNbId);
                  }}
                  className={`${
                    notebookViewMode === 'grid' ? 'w-52 h-40' : 'w-full py-4 px-5'
                  } rounded-2xl border border-dashed flex flex-col items-center justify-center gap-2 transition cursor-pointer ${glassSubtle}`}
                >
                  <span className="w-6 h-6 rounded-full border border-current flex items-center justify-center">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-xs font-medium">{t.createNewDashed}</span>
                </button>

                {notebooks
                  .filter((nb) => {
                    if (notebookFilter === 'bersama' && nb.scope !== 'shared') return false;
                    if (notebookFilter === 'hanya-anda' && nb.scope !== 'private') return false;
                    if (notebookSearchQuery.trim()) {
                      return nb.title.toLowerCase().includes(notebookSearchQuery.toLowerCase());
                    }
                    return true;
                  })
                  .map((nb) => (
                    <div
                      key={nb.id}
                      onClick={() => setActiveNotebookId(nb.id)}
                      className={`${
                        notebookViewMode === 'grid' ? 'w-52 h-40 p-4 flex flex-col justify-between' : 'w-full p-4 flex items-center justify-between'
                      } rounded-2xl border cursor-pointer transition ${
                        activeNotebookId === nb.id
                          ? `${activeTheme.border} bg-white/[0.12] backdrop-blur-xl`
                          : `${glassCard} ${darkMode ? 'hover:border-white/25' : 'hover:border-gray-400'}`
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <BookMarked className={`w-4 h-4 shrink-0 ${activeTheme.text}`} />
                          <span className="text-[10px] text-gray-400">
                            {nb.scope === 'shared' ? t.sharedWord : t.filterOnlyYou}
                          </span>
                        </div>
                        <h3 className="text-xs font-semibold truncate mt-2">{nb.title}</h3>
                        {notebookViewMode === 'grid' && (
                          <p className="text-[11px] text-gray-400 line-clamp-3 mt-1">
                            {nb.content || t.emptyNoteHint}
                          </p>
                        )}
                      </div>
                      <span className="text-[10px] text-gray-500">{nb.updatedAt}</span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* ========================================== */}
          {/* LEARN VIEW (FULL SCROLLABLE CONTINUATION)  */}
          {/* ========================================== */}
          {activeTab === 'learn' && (
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {/* Scrollable Main Area */}
              <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-8 pt-6 sm:pt-8 pb-6">
                <div className="max-w-5xl mx-auto w-full space-y-10">
                  {/* Editorial Title + Section Pill Jump Tabs */}
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-gray-300">{t.learnNav}</p>
                      <h1 className="font-serif text-3xl sm:text-[34px] font-normal tracking-tight">
                        {t.learnHeading}
                      </h1>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {(
                        [
                          { id: 'alat', label: t.learnTabTools, target: 'learn-alat' },
                          { id: 'video', label: t.learnTabVideo, target: 'learn-video' },
                          { id: 'buku-catatan', label: t.learnTabNotebooks, target: 'learn-notebooks' },
                          { id: 'obrolan', label: t.learnTabChat, target: 'learn-obrolan' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => {
                            setLearnFilter(tab.id);
                            document.getElementById(tab.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                          className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                            learnFilter === tab.id
                              ? darkMode
                                ? 'bg-white text-[#181818]'
                                : 'bg-gray-900 text-white'
                              : darkMode
                              ? 'text-gray-300 hover:bg-white/10'
                              : 'text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 1. ALAT CARDS GRID */}
                  <section id="learn-alat" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 max-w-4xl">
                    {/* 1. Kuis */}
                    <button
                      onClick={() =>
                        handleStartLearnSession('Buatkan kuis interaktif 5 soal pilihan ganda untuk menguji pemahaman saya. Tanyakan topik apa yang ingin saya pilih terlebih dahulu.')
                      }
                      className="h-44 rounded-2xl bg-[#074a8b] hover:brightness-110 transition p-4 flex flex-col items-center justify-between text-white cursor-pointer shadow-lg"
                    >
                      <span className="text-xs font-semibold">{t.learnQuiz}</span>
                      <div className="w-14 h-16 bg-white/95 text-[#074a8b] rounded-md shadow -rotate-6 flex items-center justify-center text-2xl font-bold border-l-4 border-sky-300">
                        ?
                      </div>
                      <span className="h-1" />
                    </button>

                    {/* 2. Flashcard */}
                    <button
                      onClick={() =>
                        handleStartLearnSession('Bantu saya membuat set flashcard belajar (Pertanyaan & Jawaban ringkas). Tanyakan mata pelajaran atau topik apa yang ingin dibuatkan flashcard.')
                      }
                      className="h-44 rounded-2xl bg-[#6e2256] hover:brightness-110 transition p-4 flex flex-col items-center justify-between text-white cursor-pointer shadow-lg"
                    >
                      <span className="text-xs font-semibold">{t.learnFlashcard}</span>
                      <div className="relative w-16 h-12 flex items-center justify-center">
                        <div className="w-11 h-8 bg-white rounded shadow -rotate-12 -translate-x-2 flex items-center justify-center">
                          <span className="w-5 h-1 bg-purple-400 rounded-full" />
                        </div>
                        <div className="w-11 h-8 bg-sky-300 rounded shadow rotate-6 translate-x-2 translate-y-1" />
                      </div>
                      <span className="h-1" />
                    </button>

                    {/* 3. Bantuan pekerjaan... */}
                    <button
                      onClick={() =>
                        handleStartLearnSession('Saya butuh bantuan mengerjakan tugas/PR langkah demi langkah agar benar-benar paham konsepnya. Tanyakan soal atau materi saya.')
                      }
                      className="h-44 rounded-2xl bg-[#cde4ff] hover:brightness-105 transition p-4 flex flex-col items-center justify-between text-[#0d223b] cursor-pointer shadow-lg"
                    >
                      <span className="text-xs font-semibold text-center leading-tight">{t.learnHomework}</span>
                      <div className="flex items-center gap-1">
                        <div className="w-10 h-11 bg-white rounded shadow-sm flex items-center justify-center text-xs font-serif italic text-blue-900">
                          m
                        </div>
                        <div className="w-8 h-9 bg-[#3f6a0c] text-white rounded shadow-sm flex items-center justify-center text-lg font-serif">
                          ∫
                        </div>
                      </div>
                      <span className="h-1" />
                    </button>

                    {/* 4. Pembelajaran terpandu */}
                    <button
                      onClick={() =>
                        handleStartLearnSession('Buat rencana pembelajaran terpandu dari dasar hingga mahir. Tanyakan topik apa yang ingin saya kuasai hari ini.')
                      }
                      className="h-44 rounded-2xl bg-[#094885] hover:brightness-110 transition p-4 flex flex-col items-center justify-between text-white cursor-pointer shadow-lg"
                    >
                      <span className="text-xs font-semibold text-center leading-tight">{t.learnGuided}</span>
                      <svg className="w-16 h-14" viewBox="0 0 64 52" fill="none">
                        <line x1="12" y1="36" x2="32" y2="12" stroke="#93c5fd" strokeWidth="2" />
                        <line x1="32" y1="12" x2="52" y2="28" stroke="#93c5fd" strokeWidth="2" />
                        <line x1="12" y1="36" x2="52" y2="28" stroke="#93c5fd" strokeWidth="2" />
                        <line x1="12" y1="36" x2="36" y2="42" stroke="#93c5fd" strokeWidth="2" />
                        <line x1="52" y1="28" x2="36" y2="42" stroke="#93c5fd" strokeWidth="2" />
                        <circle cx="32" cy="12" r="5" fill="#fb923c" />
                        <circle cx="12" cy="36" r="5" fill="#bae6fd" />
                        <circle cx="52" cy="28" r="5" fill="#86efac" />
                        <circle cx="36" cy="42" r="4" fill="#fde047" />
                      </svg>
                      <span className="h-1" />
                    </button>

                    {/* 5. Buku Catatan */}
                    <button
                      onClick={() => setActiveTab('notebooks')}
                      className="h-44 rounded-2xl bg-[#fddac9] hover:brightness-105 transition p-4 flex flex-col items-center justify-between text-[#2a1c17] cursor-pointer shadow-lg"
                    >
                      <span className="text-xs font-semibold">{t.notebooksNav}</span>
                      <div className="relative w-16 h-12 flex items-end justify-center">
                        <div className="w-14 h-10 bg-[#3a5c0f] rounded-md -rotate-3" />
                        <div className="absolute w-14 h-10 bg-white rounded-md translate-x-1 -translate-y-0.5 shadow-sm" />
                        <div className="absolute w-14 h-9 bg-[#53a8ec] rounded-md translate-y-1 shadow" />
                      </div>
                      <span className="h-1" />
                    </button>

                    {/* 6. Unggah file */}
                    <label className="h-44 rounded-2xl bg-gradient-to-b from-[#d8e5f7] to-[#8ea9d2] hover:brightness-105 transition p-4 flex flex-col items-center justify-between text-[#132238] cursor-pointer shadow-lg">
                      <span className="text-xs font-semibold">{t.learnUpload}</span>
                      <div className="flex items-end gap-1.5">
                        <div className="w-8 h-11 bg-[#3f6212] rounded-sm" />
                        <div className="w-10 h-12 bg-[#3b82f6] rounded-sm flex items-center justify-center text-white text-xs font-bold">
                          PDF
                        </div>
                      </div>
                      <input
                        type="file"
                        accept="image/*,.txt,.md,.pdf"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            if (f.type.startsWith('image/')) {
                              const r = new FileReader();
                              r.onloadend = () => setLearnAttachedImage(r.result as string);
                              r.readAsDataURL(f);
                            } else {
                              setLearnPrompt(`Tolong bantu saya memahami dan merangkum materi dari file: ${f.name}`);
                            }
                          }
                        }}
                      />
                    </label>

                    {/* 7. Buat halaman */}
                    <button
                      onClick={() => {
                        setActiveTab('pustaka');
                        setPustakaModalType('halaman');
                      }}
                      className="h-44 rounded-2xl bg-[#485f0e] hover:brightness-110 transition p-4 flex flex-col items-center justify-between text-white cursor-pointer shadow-lg"
                    >
                      <span className="text-xs font-semibold">{t.learnCreatePage}</span>
                      <div className="w-12 h-14 bg-[#e5e7eb] text-[#374151] rounded-sm shadow flex flex-col justify-center gap-1.5 px-2">
                        <span className="h-0.5 w-full bg-gray-400 rounded" />
                        <span className="h-0.5 w-3/4 bg-gray-400 rounded" />
                        <span className="h-0.5 w-full bg-gray-400 rounded" />
                      </div>
                      <span className="h-1" />
                    </button>
                  </section>

                  {/* 2. GET START STREAK BANNER */}
                  <section
                    className={`rounded-2xl border px-5 py-4 flex items-center justify-between flex-wrap gap-4 ${glassCard}`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-[#ff7a6e] flex items-center justify-center text-white shadow">
                        <Flame className="w-5 h-5 fill-current" />
                      </div>
                      <div>
                        <p className="text-[13px] font-bold">{t.learnStreakTitle}</p>
                        <p className="text-xs text-gray-400">{t.learnStreakDesc}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 pr-2">
                      {[
                        { day: 'S', active: false },
                        { day: 'K', active: false },
                        { day: 'R', active: false },
                        { day: 'K', active: false },
                        { day: 'J', active: false },
                        { day: 'S', active: true },
                        { day: 'M', active: false },
                      ].map((d, idx) => (
                        <div key={idx} className="flex flex-col items-center gap-1">
                          <Flame className={`w-3.5 h-3.5 ${d.active ? 'text-[#ff7a6e]' : 'text-gray-500'}`} />
                          <span className={`text-[10px] font-medium ${d.active ? 'text-white' : 'text-gray-500'}`}>
                            {d.day}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* 3. VIDEO SECTION */}
                  <section id="learn-video" className="space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-gray-300">{t.learnTabVideo}</p>
                      <button
                        onClick={() => setActiveTab('video')}
                        className="text-xs text-indigo-400 hover:underline cursor-pointer"
                      >
                        {t.learnOpenVideoStudio}
                      </button>
                    </div>

                    {/* Video Category Pills */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {(
                        [
                          { id: 'teratas', label: t.catTop },
                          { id: 'karier', label: t.catCareer },
                          { id: 'komunikasi', label: t.catComm },
                          { id: 'motivasi', label: t.catMotivation },
                          { id: 'kewirausahaan', label: t.catEntrepreneur },
                          { id: 'pertumbuhan', label: t.catGrowth },
                          { id: 'ai', label: t.catAiProd },
                        ] as const
                      ).map((cat) => (
                        <button
                          key={cat.id}
                          onClick={() => setLearnVideoCategory(cat.id)}
                          className={`px-4 py-1.5 rounded-full text-xs font-medium shrink-0 transition cursor-pointer ${
                            learnVideoCategory === cat.id
                              ? darkMode
                                ? 'bg-white text-[#181818]'
                                : 'bg-gray-900 text-white'
                              : darkMode
                              ? 'text-gray-300 hover:bg-white/10'
                              : 'text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    {/* Video Cards Row with Right Scroll Arrow */}
                    <div className="relative">
                      <div ref={learnVideoScrollRef} className="flex gap-4 overflow-x-auto pb-2 scroll-smooth">
                        {[
                          {
                            cat: 'teratas',
                            duration: '5:01',
                            title: 'Mengelola Anggaran & Perencanaan Finansial',
                            author: 'NUSA AI',
                            bg: 'from-indigo-400/80 via-purple-400/70 to-sky-300/80',
                            prompt: 'Jelaskan langkah praktis mengelola anggaran pribadi dan menentukan batas aman cicilan atau investasi.',
                          },
                          {
                            cat: 'motivasi',
                            duration: '18:35',
                            title: 'Berani Mengambil Peluang Baru Setiap Tahun',
                            author: 'NUSA Talks',
                            bg: 'from-rose-900 via-red-800 to-stone-900',
                            prompt: 'Ringkas prinsip membangun keberanian menghadapi tantangan baru dan keluar dari zona nyaman.',
                          },
                          {
                            cat: 'ai',
                            duration: '0:35',
                            title: 'Menulis & Menyunting Dokumen Lebih Cepat dengan NUSA',
                            author: 'NUSA AI',
                            bg: 'from-sky-200 via-slate-100 to-indigo-200',
                            prompt: 'Ajari saya teknik menyunting dan menyusun dokumen profesional secara efisien menggunakan NUSA AI.',
                          },
                          {
                            cat: 'karier',
                            duration: '7:42',
                            title: 'Strategi Komunikasi Efektif di Lingkungan Kerja',
                            author: 'NUSA Academy',
                            bg: 'from-emerald-800 via-teal-700 to-slate-900',
                            prompt: 'Berikan panduan komunikasi profesional saat presentasi, rapat tim, dan negosiasi karier.',
                          },
                        ]
                          .filter(
                            (v) =>
                              learnVideoCategory === 'teratas' ||
                              v.cat === learnVideoCategory ||
                              (learnVideoCategory === 'komunikasi' && v.cat === 'karier') ||
                              (learnVideoCategory === 'kewirausahaan' && v.cat === 'teratas') ||
                              (learnVideoCategory === 'pertumbuhan' && v.cat === 'motivasi')
                          )
                          .map((vid, i) => (
                            <div
                              key={i}
                              onClick={() => handleStartLearnSession(vid.prompt)}
                              className="w-72 shrink-0 cursor-pointer group space-y-2.5"
                            >
                              <div
                                className={`h-40 rounded-2xl bg-gradient-to-br ${vid.bg} relative overflow-hidden p-4 flex flex-col justify-between border border-white/10 group-hover:scale-[1.01] transition`}
                              >
                                <div className="flex justify-end">
                                  <img src={NUSA_LOGO} alt="NUSA" className="w-6 h-6 object-contain opacity-90" />
                                </div>
                                <div className="flex items-center justify-between">
                                  <span className="px-2.5 py-1 rounded-full bg-black/75 text-white text-[11px] font-medium flex items-center gap-1.5">
                                    <Play className="w-3 h-3 fill-current" />
                                    {vid.duration}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-start gap-2.5 px-1">
                                <img src={NUSA_LOGO} alt="NUSA" className="w-5 h-5 object-contain mt-0.5 shrink-0" />
                                <div className="min-w-0">
                                  <h4 className="text-xs font-medium text-gray-100 group-hover:text-white line-clamp-2">
                                    {vid.title}
                                  </h4>
                                  <p className="text-[11px] text-gray-400 mt-0.5">{vid.author}</p>
                                </div>
                              </div>
                            </div>
                          ))}
                      </div>

                      <button
                        onClick={() => learnVideoScrollRef.current?.scrollBy({ left: 300, behavior: 'smooth' })}
                        className="hidden sm:flex absolute right-1 top-16 w-9 h-9 rounded-full bg-[#2a2a2d]/95 hover:bg-[#3a3a3f] border border-white/15 items-center justify-center text-white shadow-lg cursor-pointer"
                        title="Geser video"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </section>

                  {/* 4. BUKU CATATAN BANNER SECTION */}
                  <section id="learn-notebooks" className="space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-gray-300">{t.learnTabNotebooks}</p>
                      <button
                        onClick={() => setActiveTab('notebooks')}
                        className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
                        title={t.newNotebookBtn.replace(/^\+\s*/, '')}
                      >
                        <FolderPlus className="w-4 h-4" />
                      </button>
                    </div>

                    <div
                      className={`rounded-2xl border p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden ${glassCard}`}
                    >
                      <div className="max-w-sm space-y-3.5 relative z-10">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
                          <BookMarked className="w-5 h-5" />
                        </div>
                        <h3 className="text-lg font-bold leading-snug">
                          {t.learnNotebookBannerTitle}
                        </h3>
                        <p className="text-xs text-gray-400 leading-relaxed">
                          {t.learnNotebookBannerDesc}
                        </p>
                        <button
                          onClick={() => {
                            const newNbId = 'nb-' + Date.now();
                            setNotebooks((prev) => [
                              {
                                id: newNbId,
                                title: `${t.notebookDefaultPrefix} ${prev.length + 1}`,
                                content: '',
                                scope: 'private',
                                updatedAt: t.justNow,
                              },
                              ...prev,
                            ]);
                            setActiveNotebookId(newNbId);
                            setActiveTab('notebooks');
                          }}
                          className={`px-4 py-2 rounded-full text-xs font-medium transition cursor-pointer ${
                            darkMode
                              ? 'bg-[#343438] hover:bg-[#414146] text-white'
                              : 'bg-gray-900 hover:bg-gray-800 text-white'
                          }`}
                        >
                          {t.createNotebookBtn}
                        </button>
                      </div>

                      {/* Layered Card Visual matching Screenshot */}
                      <div className="relative w-full max-w-[290px] h-40 flex items-center justify-center">
                        <div className="absolute -top-3 right-2 w-48 h-24 rounded-2xl border border-white/10 bg-[#2c2c2f]/60 p-3 opacity-60" />
                        <div className="relative z-10 w-56 rounded-2xl border border-white/15 bg-[#202023] p-4 shadow-2xl space-y-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-gray-300" />
                          <p className="text-xs font-semibold text-white">{t.learnAnythingCardTitle}</p>
                          <p className="text-[11px] text-gray-400">{t.learnAnythingCardDesc}</p>
                        </div>
                        <div className="absolute -bottom-3 right-6 w-48 h-16 rounded-2xl border border-white/10 bg-[#2a2a2d]/50 opacity-50" />
                      </div>
                    </div>
                  </section>

                  {/* 5. OBROLAN SECTION */}
                  <section id="learn-obrolan" className="space-y-4 pb-6">
                    <p className="text-xs font-medium text-gray-300">{t.learnTabChat}</p>
                    {chats.filter((c) => c.messages.length > 0 && !c.isTemporary).length === 0 ? (
                      <div className="py-12 flex flex-col items-center justify-center text-center space-y-2">
                        <h4 className="text-sm font-bold">{t.nothingHereTitle}</h4>
                        <p className="text-xs text-gray-400 max-w-sm leading-relaxed">
                          {t.nothingHereDesc}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {chats
                          .filter((c) => c.messages.length > 0 && !c.isTemporary)
                          .map((c) => (
                            <div
                              key={c.id}
                              onClick={() => {
                                setActiveChatId(c.id);
                                setActiveTab('chat');
                              }}
                              className={`p-3.5 rounded-xl border cursor-pointer flex items-center justify-between transition ${glassCard}`}
                            >
                              <span className="text-xs font-medium">{c.title}</span>
                              <span className="text-[11px] text-gray-400">{c.updatedAt}</span>
                            </div>
                          ))}
                      </div>
                    )}
                  </section>
                </div>
              </div>

              {/* Sticky Bottom Learn Prompt Pill */}
              <div className="shrink-0 px-8 pb-5 pt-2 max-w-3xl w-full mx-auto space-y-2">
                {learnAttachedImage && (
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border w-fit mx-auto ${glassInput}`}>
                    <img src={learnAttachedImage} alt="Preview" className="w-6 h-6 rounded-full object-cover" />
                    <span className="text-xs text-gray-200">{t.attachedMaterialLabel}</span>
                    <button onClick={() => setLearnAttachedImage(null)} className="text-rose-400 text-xs cursor-pointer">
                      ✕
                    </button>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!learnPrompt.trim() && !learnAttachedImage) return;
                    const q = learnPrompt.trim() || 'Tolong bantu saya mempelajari gambar ini.';
                    if (learnAttachedImage) setAttachedImage(learnAttachedImage);
                    setLearnPrompt('');
                    setLearnAttachedImage(null);
                    handleStartLearnSession(q);
                  }}
                  className={`w-full rounded-full px-3 py-2 flex items-center gap-2.5 border shadow-lg ${glassInput}`}
                >
                  <label className="p-1.5 opacity-60 hover:opacity-100 cursor-pointer" title={t.attachStudyMaterialTitle}>
                    <Plus className="w-4 h-4" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const r = new FileReader();
                          r.onloadend = () => setLearnAttachedImage(r.result as string);
                          r.readAsDataURL(f);
                        }
                      }}
                    />
                  </label>

                  <input
                    type="text"
                    value={learnPrompt}
                    onChange={(e) => setLearnPrompt(e.target.value)}
                    placeholder={t.sendToNusaPlaceholder}
                    className="flex-1 bg-transparent text-sm placeholder-gray-400 focus:outline-none"
                  />

                  {learnPrompt.trim() || learnAttachedImage ? (
                    <button
                      type="submit"
                      className={`p-2 ${activeTheme.bg} ${activeTheme.hover} text-white rounded-full transition cursor-pointer`}
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startVoiceChat()}
                      className="p-1.5 opacity-60 hover:opacity-100 cursor-pointer transition"
                      title={t.voiceTitle}
                    >
                      <Mic className="w-4 h-4" />
                    </button>
                  )}
                </form>

                <p className="text-[11px] text-gray-400 text-center">{t.aiDisclaimer}</p>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* ========================================== */}
      {/* PENGATURAN MODAL (MATCHING SCREENSHOTS)    */}
      {/* ========================================== */}
      <AnimatePresence>
        {showSettingsModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/65 backdrop-blur-sm"
            onClick={() => setShowSettingsModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-[780px] h-[90dvh] sm:h-[610px] max-h-[92dvh] rounded-2xl border shadow-[0_24px_80px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden ${glassModal} ${
                darkMode ? 'text-gray-100' : 'text-gray-900'
              }`}
            >
              {/* Top Header Bar */}
              <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-3 flex items-center justify-between shrink-0">
                <h2 className="text-[15px] font-semibold tracking-tight">{t.settingsHeader}</h2>
                <button
                  onClick={() => setShowSettingsModal(false)}
                  className={`p-1.5 rounded-lg transition cursor-pointer ${
                    darkMode ? 'text-gray-400 hover:text-white hover:bg-white/10' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                  title={t.closeBtn}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body: Left Sidebar (top horizontal scroll on Android) + Right Content */}
              <div className="flex-1 flex flex-col md:flex-row min-h-0 px-3 sm:px-4 pb-4 sm:pb-6 gap-2 md:gap-4">
                {/* Navigation List */}
                <nav className="w-full md:w-48 shrink-0 flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible pb-2 md:pb-0 pt-1 md:pt-2 border-b md:border-b-0 border-white/10">
                  {(
                    [
                      { id: 'umum', label: t.navGeneral },
                      { id: 'personalisasi', label: t.navPersonalization },
                      { id: 'kontrol-data', label: t.navDataControls },
                      { id: 'pemberitahuan', label: t.navNotifications },
                      { id: 'penjelajahan-web', label: t.navWebBrowsing },
                      { id: 'tentang', label: t.navAbout },
                      { id: 'sumber', label: t.navSources },
                      ...(activeAccount?.email?.toLowerCase() === 'ernanda.prasetyo12@gmail.com'
                        ? [{ id: 'command-center', label: 'Command Center 🛡️' }]
                        : []),
                    ] as const
                  ).map((item) => {
                    const active = settingsSection === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setSettingsSection(item.id as any);
                          setSettingsDetailNotice(null);
                        }}
                        className={`shrink-0 md:w-full whitespace-nowrap text-left px-3.5 py-2 md:py-2.5 rounded-xl text-[13px] transition cursor-pointer ${
                          active
                            ? darkMode
                              ? 'bg-[#323235] text-white font-medium'
                              : 'bg-gray-200 text-gray-900 font-medium'
                            : darkMode
                            ? 'text-gray-300 hover:bg-white/[0.05]'
                            : 'text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </nav>

                {/* Right Content Pane */}
                <div className="flex-1 min-h-0 overflow-y-auto pr-1 sm:pr-4 pl-1 sm:pl-2 pt-2 space-y-6">
                  {settingsDetailNotice && (
                    <div
                      className={`px-3.5 py-2.5 rounded-xl text-xs flex items-center justify-between border ${
                        darkMode
                          ? 'bg-white/[0.05] border-white/10 text-gray-200'
                          : 'bg-gray-100 border-gray-300 text-gray-800'
                      }`}
                    >
                      <span>{settingsDetailNotice}</span>
                      <button
                        onClick={() => setSettingsDetailNotice(null)}
                        className="opacity-60 hover:opacity-100 ml-3 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {/* 1. UMUM */}
                  {settingsSection === 'umum' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-[15px] font-semibold pb-2.5 border-b border-white/10">{t.preferencesHeading}</h3>

                        <div className="divide-y divide-white/[0.04]">
                          {/* Custom Foto Profil */}
                          <div className="py-3.5 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3.5">
                              <div
                                className={`w-11 h-11 rounded-full overflow-hidden border shrink-0 flex items-center justify-center text-xs font-bold ${
                                  activeAccount
                                    ? 'border-white/15 bg-indigo-600 text-white'
                                    : darkMode
                                    ? 'border-white/15 bg-[#2c2c2f] text-gray-300'
                                    : 'border-gray-300 bg-gray-100 text-gray-700'
                                }`}
                              >
                                {currentProfileAvatar ? (
                                  <img
                                    src={currentProfileAvatar}
                                    alt={t.profilePhotoLabel}
                                    className="w-full h-full object-cover"
                                  />
                                ) : activeAccount ? (
                                  activeAccount.name.slice(0, 2).toUpperCase()
                                ) : (
                                  <User className="w-5 h-5" />
                                )}
                              </div>
                              <div>
                                <p className="text-[13px] font-medium">{t.profilePhotoLabel}</p>
                                <p className="text-xs text-gray-400 mt-0.5">
                                  {t.profilePhotoDesc}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <label
                                className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition border ${
                                  darkMode
                                    ? 'bg-[#2c2c2f] hover:bg-[#38383c] border-white/10 text-gray-200'
                                    : 'bg-gray-100 hover:bg-gray-200 border-gray-300 text-gray-800'
                                }`}
                              >
                                {t.changePhotoBtn}
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      const reader = new FileReader();
                                      reader.onloadend = () => {
                                        if (typeof reader.result === 'string') {
                                          handleUpdateProfileAvatar(reader.result);
                                        }
                                      };
                                      reader.readAsDataURL(file);
                                    }
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                              {currentProfileAvatar && (
                                <button
                                  onClick={() => handleUpdateProfileAvatar('')}
                                  className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition border ${
                                    darkMode
                                      ? 'border-rose-500/30 text-rose-400 hover:bg-rose-500/10'
                                      : 'border-rose-300 text-rose-600 hover:bg-rose-50'
                                  }`}
                                >
                                  {t.deleteBtn}
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="py-3.5 flex items-center justify-between">
                            <div>
                              <p className="text-[13px] font-medium">{t.nameLabel}</p>
                              <p className="text-xs text-gray-400 mt-0.5">
                                {activeAccount ? activeAccount.name : t.guestNotSignedIn}
                              </p>
                            </div>
                            {!activeAccount && (
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  onClick={handleExitGuestMode}
                                  className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition border ${
                                    darkMode
                                      ? 'border-rose-500/30 text-rose-400 hover:bg-rose-500/10'
                                      : 'border-rose-300 text-rose-600 hover:bg-rose-50'
                                  }`}
                                >
                                  {t.exitGuestModeBtn}
                                </button>
                                <button
                                  onClick={() => {
                                    setShowSettingsModal(false);
                                    setLoginView('main');
                                    setShowLoginScreen(true);
                                  }}
                                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer transition ${
                                    darkMode ? 'bg-[#323235] hover:bg-[#3e3e42] text-white' : 'bg-gray-200 hover:bg-gray-300 text-gray-900'
                                  }`}
                                >
                                  {t.signInBtn}
                                </button>
                              </div>
                            )}
                          </div>

                          <div className="py-3.5 flex items-center justify-between">
                            <p className="text-[13px] font-medium">{t.themeSettingLabel}</p>
                            <div ref={themeMenuRef} className="relative">
                              <button
                                type="button"
                                onClick={() => setShowThemeMenu((prev) => !prev)}
                                className={`inline-flex items-center gap-2 text-xs font-medium pl-4 pr-3 py-1.5 rounded-full border cursor-pointer transition focus:outline-none ${
                                  hasWallpaper
                                    ? glassSubtle
                                    : darkMode
                                    ? 'bg-[#2c2c2f] border-white/10 text-gray-100 hover:bg-[#353538]'
                                    : 'bg-gray-100 border-gray-300 text-gray-900 hover:bg-gray-200'
                                }`}
                              >
                                <span>
                                  {themeMode === 'system'
                                    ? t.themeSystem
                                    : themeMode === 'light'
                                    ? t.themeLight
                                    : t.themeDark}
                                </span>
                                <ChevronDown
                                  className={`w-3.5 h-3.5 opacity-70 transition-transform duration-150 ${
                                    showThemeMenu ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>

                              <AnimatePresence>
                                {showThemeMenu && (
                                  <motion.div
                                    initial={{ opacity: 0, y: -4, scale: 0.97 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -4, scale: 0.97 }}
                                    transition={{ duration: 0.13 }}
                                    className={`absolute right-0 mt-2 w-36 rounded-2xl border p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.55)] z-50 ${
                                      hasWallpaper
                                        ? `${glassModal} ${darkMode ? 'text-gray-100' : 'text-gray-900'}`
                                        : darkMode
                                        ? 'bg-[#262628] border-white/[0.08] text-gray-100'
                                        : 'bg-white border-gray-200 text-gray-900'
                                    }`}
                                  >
                                    {(
                                      [
                                        { id: 'system', label: t.themeSystem },
                                        { id: 'light', label: t.themeLight },
                                        { id: 'dark', label: t.themeDark },
                                      ] as const
                                    ).map((opt) => {
                                      const active = themeMode === opt.id;
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          onClick={() => {
                                            setThemeMode(opt.id);
                                            setShowThemeMenu(false);
                                          }}
                                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-normal text-left transition cursor-pointer ${
                                            darkMode
                                              ? 'hover:bg-white/[0.07]'
                                              : 'hover:bg-gray-100'
                                          }`}
                                        >
                                          <span className="w-4 flex items-center justify-center shrink-0">
                                            {active && <Check className="w-3.5 h-3.5 opacity-90" />}
                                          </span>
                                          <span>{opt.label}</span>
                                        </button>
                                      );
                                    })}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </div>

                          <div className="py-3 flex items-center justify-between">
                            <p className="text-[13px] font-medium">{t.pinTaskbarLabel}</p>
                            <button
                              onClick={() => {
                                setPinnedTaskbar(!pinnedTaskbar);
                                setSettingsDetailNotice(
                                  !pinnedTaskbar ? `${t.pinTaskbarLabel}: ${t.pinnedStatus}` : `${t.pinTaskbarLabel}`
                                );
                              }}
                              className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                                darkMode
                                  ? 'bg-[#2c2c2f] hover:bg-[#38383c] border border-white/10 text-gray-200'
                                  : 'bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-800'
                              }`}
                            >
                              {pinnedTaskbar ? t.pinnedStatus : t.pinBtn}
                            </button>
                          </div>

                          <div className="py-3 flex items-center justify-between">
                            <p className="text-[13px] font-medium">{t.pinStartLabel}</p>
                            <button
                              onClick={() => {
                                setPinnedStart(!pinnedStart);
                                setSettingsDetailNotice(
                                  !pinnedStart ? `${t.pinStartLabel}: ${t.pinnedStatus}` : `${t.pinStartLabel}`
                                );
                              }}
                              className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                                darkMode
                                  ? 'bg-[#2c2c2f] hover:bg-[#38383c] border border-white/10 text-gray-200'
                                  : 'bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-800'
                              }`}
                            >
                              {pinnedStart ? t.pinnedStatus : t.pinBtn}
                            </button>
                          </div>

                          <div className="py-3 flex items-center justify-between">
                            <p className="text-[13px] font-medium">{t.createDesktopShortcutLabel}</p>
                            <button
                              onClick={() => {
                                setShortcutCreated(true);
                                setSettingsDetailNotice(t.shortcutCreatedBtn);
                              }}
                              className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                                darkMode
                                  ? 'bg-[#2c2c2f] hover:bg-[#38383c] border border-white/10 text-gray-200'
                                  : 'bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-800'
                              }`}
                            >
                              {shortcutCreated ? t.shortcutCreatedBtn : t.createShortcutBtn}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h3 className="text-[15px] font-semibold pb-2.5 border-b border-white/10">{t.howToLaunchHeading}</h3>

                        <div className="space-y-4 pt-3.5">
                          <div className="flex items-center justify-between gap-4">
                            <p className="text-[13px]">{t.launchWinC}</p>
                            <button
                              onClick={() => setSettingsDetailNotice('Ctrl/Cmd + K / Win+C')}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 shrink-0 transition cursor-pointer ${
                                darkMode
                                  ? 'bg-[#2c2c2f] hover:bg-[#38383c] border border-white/10 text-gray-200'
                                  : 'bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-800'
                              }`}
                            >
                              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                              <span>{t.showBtn}</span>
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-4">
                            <p className="text-[13px]">{t.holdWinCVoice}</p>
                            <button
                              onClick={() => setSettingsDetailNotice(t.voiceTitle)}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 shrink-0 transition cursor-pointer ${
                                darkMode
                                  ? 'bg-[#2c2c2f] hover:bg-[#38383c] border border-white/10 text-gray-200'
                                  : 'bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-800'
                              }`}
                            >
                              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                              <span>{t.showBtn}</span>
                            </button>
                          </div>

                          <div className="flex items-start justify-between gap-4 pt-1">
                            <div>
                              <p className="text-[13px] font-medium">{t.heyNusaTitle}</p>
                              <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                                {t.heyNusaDesc}
                              </p>
                            </div>
                            <button
                              onClick={() => setVoiceWakeWord(!voiceWakeWord)}
                              className={`w-10 h-5 flex items-center rounded-full p-0.5 shrink-0 transition cursor-pointer ${
                                voiceWakeWord
                                  ? `${activeTheme.bg} justify-end`
                                  : 'bg-transparent border border-gray-500 justify-start'
                              }`}
                            >
                              <div className={`w-3.5 h-3.5 rounded-full ${voiceWakeWord ? 'bg-white' : 'bg-gray-400'}`} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 2. PERSONALISASI (MODERN COPILOT LAYOUT + WALLPAPER PRESERVED) */}
                  {settingsSection === 'personalisasi' && (
                    <div className="space-y-6">
                      {/* Header matching Copilot Personalisasi */}
                      <div>
                        <h3 className="text-[15px] font-semibold">{t.personalizationHeading}</h3>
                        <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">
                          {t.personalizationSubtitle}{' '}
                          <button
                            type="button"
                            onClick={() =>
                              setSettingsDetailNotice(t.personalizationSubtitle)
                            }
                            className="underline hover:text-white cursor-pointer"
                          >
                            {t.learnMoreLink}
                          </button>
                        </p>

                        <div className="space-y-5 pt-5">
                          {/* Row 1: Sesuaikan Nusa AI */}
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-4">
                              <div className="min-w-0">
                                <p className="text-[13px] font-medium">{t.customizeNusaTitle}</p>
                                <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                                  {t.customizeNusaDesc}
                                </p>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setManageCustomizeOpen((prev) => !prev)}
                                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                                    hasWallpaper
                                      ? glassSubtle
                                      : darkMode
                                      ? 'bg-[#2c2c2f] hover:bg-[#38383c] border-white/10 text-gray-200'
                                      : 'bg-gray-100 hover:bg-gray-200 border-gray-300 text-gray-800'
                                  }`}
                                >
                                  {t.manageBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCustomizeAiEnabled((prev) => !prev)}
                                  className={`w-10 h-5 flex items-center rounded-full p-0.5 shrink-0 transition cursor-pointer ${
                                    customizeAiEnabled
                                      ? darkMode
                                        ? 'bg-white justify-end'
                                        : `${activeTheme.bg} justify-end`
                                      : 'bg-transparent border border-gray-500 justify-start'
                                  }`}
                                  aria-label={t.customizeNusaTitle}
                                >
                                  <div
                                    className={`w-3.5 h-3.5 rounded-full ${
                                      customizeAiEnabled
                                        ? darkMode
                                          ? 'bg-[#202022]'
                                          : 'bg-white'
                                        : 'bg-gray-400'
                                    }`}
                                  />
                                </button>
                              </div>
                            </div>

                            {manageCustomizeOpen && (
                              <div
                                className={`p-3.5 rounded-2xl border space-y-2.5 ${
                                  hasWallpaper
                                    ? glassCard
                                    : darkMode
                                    ? 'bg-[#262629] border-white/10'
                                    : 'bg-gray-50 border-gray-200'
                                }`}
                              >
                                <label className="text-xs font-medium block opacity-85">
                                  {t.customInstrLabel}
                                </label>
                                <textarea
                                  rows={3}
                                  value={customInstructions}
                                  onChange={(e) => setCustomInstructions(e.target.value)}
                                  placeholder={t.customInstrPlaceholder}
                                  className={`w-full text-xs p-2.5 rounded-xl border focus:outline-none ${
                                    darkMode
                                      ? 'bg-black/30 border-white/10 text-white placeholder-gray-500'
                                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                                  }`}
                                />
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCustomizeAiEnabled(true);
                                      setManageCustomizeOpen(false);
                                      setSettingsDetailNotice(t.saveInstrBtn);
                                    }}
                                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium text-white cursor-pointer transition ${activeTheme.bg} ${activeTheme.hover}`}
                                  >
                                    {t.saveInstrBtn}
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Row 2: Memori tersimpan */}
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-4">
                              <div className="min-w-0">
                                <p className="text-[13px] font-medium">{t.savedMemoryTitle}</p>
                                <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                                  {t.savedMemoryDesc}
                                </p>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => setManageMemoryOpen((prev) => !prev)}
                                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                                    hasWallpaper
                                      ? glassSubtle
                                      : darkMode
                                      ? 'bg-[#2c2c2f] hover:bg-[#38383c] border-white/10 text-gray-200'
                                      : 'bg-gray-100 hover:bg-gray-200 border-gray-300 text-gray-800'
                                  }`}
                                >
                                  {t.manageBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSavedMemoryEnabled((prev) => !prev)}
                                  className={`w-10 h-5 flex items-center rounded-full p-0.5 shrink-0 transition cursor-pointer ${
                                    savedMemoryEnabled
                                      ? darkMode
                                        ? 'bg-white justify-end'
                                        : `${activeTheme.bg} justify-end`
                                      : 'bg-transparent border border-gray-500 justify-start'
                                  }`}
                                  aria-label={t.savedMemoryTitle}
                                >
                                  <div
                                    className={`w-3.5 h-3.5 rounded-full ${
                                      savedMemoryEnabled
                                        ? darkMode
                                          ? 'bg-[#202022]'
                                          : 'bg-white'
                                        : 'bg-gray-400'
                                    }`}
                                  />
                                </button>
                              </div>
                            </div>

                            {manageMemoryOpen && (
                              <div
                                className={`p-3.5 rounded-2xl border space-y-2.5 ${
                                  hasWallpaper
                                    ? glassCard
                                    : darkMode
                                    ? 'bg-[#262629] border-white/10'
                                    : 'bg-gray-50 border-gray-200'
                                }`}
                              >
                                <div className="flex gap-2">
                                  <input
                                    type="text"
                                    value={newMemoryInput}
                                    onChange={(e) => setNewMemoryInput(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' && newMemoryInput.trim()) {
                                        e.preventDefault();
                                        setSavedMemories((prev) => [...prev, newMemoryInput.trim()]);
                                        setNewMemoryInput('');
                                      }
                                    }}
                                    placeholder={t.addMemoryPlaceholder}
                                    className={`flex-1 text-xs px-3 py-1.5 rounded-xl border focus:outline-none ${
                                      darkMode
                                        ? 'bg-black/30 border-white/10 text-white placeholder-gray-500'
                                        : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                                    }`}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!newMemoryInput.trim()) return;
                                      setSavedMemories((prev) => [...prev, newMemoryInput.trim()]);
                                      setNewMemoryInput('');
                                    }}
                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium text-white cursor-pointer ${activeTheme.bg} ${activeTheme.hover}`}
                                  >
                                    {t.addBtn}
                                  </button>
                                </div>
                                {savedMemories.length === 0 ? (
                                  <p className="text-[11px] text-gray-400">{t.noSavedMemories}</p>
                                ) : (
                                  <div className="space-y-1.5 max-h-32 overflow-y-auto">
                                    {savedMemories.map((mem, mIdx) => (
                                      <div
                                        key={mIdx}
                                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.05] text-xs"
                                      >
                                        <span className="truncate">{mem}</span>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setSavedMemories((prev) => prev.filter((_, i) => i !== mIdx))
                                          }
                                          className="text-rose-400 hover:text-rose-300 text-[11px] cursor-pointer shrink-0"
                                        >
                                          {t.deleteBtn}
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Row 3: Riwayat obrolan */}
                          <div className="flex items-start justify-between gap-6">
                            <div>
                              <p className="text-[13px] font-medium">{t.chatHistoryPersTitle}</p>
                              <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                                {t.chatHistoryPersDesc}{' '}
                                <button
                                  type="button"
                                  onClick={() => setSettingsDetailNotice(t.chatHistoryPersDesc)}
                                  className="underline hover:text-white cursor-pointer"
                                >
                                  {t.learnMoreLink}
                                </button>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setChatHistoryPersonalization((prev) => !prev)}
                              className={`w-10 h-5 flex items-center rounded-full p-0.5 shrink-0 mt-1 transition cursor-pointer ${
                                chatHistoryPersonalization
                                  ? darkMode
                                    ? 'bg-white justify-end'
                                    : `${activeTheme.bg} justify-end`
                                  : 'bg-transparent border border-gray-500 justify-start'
                              }`}
                              aria-label={t.chatHistoryPersTitle}
                            >
                              <div
                                className={`w-3.5 h-3.5 rounded-full ${
                                  chatHistoryPersonalization
                                    ? darkMode
                                      ? 'bg-[#202022]'
                                      : 'bg-white'
                                    : 'bg-gray-400'
                                }`}
                              />
                            </button>
                          </div>

                          {/* Row 4: Satu pengalaman bersama */}
                          <div className="flex items-start justify-between gap-6">
                            <div>
                              <p className="text-[13px] font-medium">{t.sharedExpTitle}</p>
                              <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                                {t.sharedExpDesc}{' '}
                                <button
                                  type="button"
                                  onClick={() => setSettingsDetailNotice(t.sharedExpDesc)}
                                  className="underline hover:text-white cursor-pointer"
                                >
                                  {t.learnMoreLink}
                                </button>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setSharedExperienceEnabled((prev) => !prev)}
                              className={`w-10 h-5 flex items-center rounded-full p-0.5 shrink-0 mt-1 transition cursor-pointer ${
                                sharedExperienceEnabled
                                  ? darkMode
                                    ? 'bg-white justify-end'
                                    : `${activeTheme.bg} justify-end`
                                  : 'bg-transparent border border-gray-500 justify-start'
                              }`}
                              aria-label={t.sharedExpTitle}
                            >
                              <div
                                className={`w-3.5 h-3.5 rounded-full ${
                                  sharedExperienceEnabled
                                    ? darkMode
                                      ? 'bg-[#202022]'
                                      : 'bg-white'
                                    : 'bg-gray-400'
                                }`}
                              />
                            </button>
                          </div>

                          {/* Row 5: Personalisasi iklan */}
                          <div className="flex items-start justify-between gap-6">
                            <div>
                              <p className="text-[13px] font-medium">{t.adPersTitle}</p>
                              <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                                {t.adPersDesc}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setAdPersonalizationEnabled((prev) => !prev)}
                              className={`w-10 h-5 flex items-center rounded-full p-0.5 shrink-0 mt-1 transition cursor-pointer ${
                                adPersonalizationEnabled
                                  ? darkMode
                                    ? 'bg-white justify-end'
                                    : `${activeTheme.bg} justify-end`
                                  : 'bg-transparent border border-gray-500 justify-start'
                              }`}
                              aria-label={t.adPersTitle}
                            >
                              <div
                                className={`w-3.5 h-3.5 rounded-full ${
                                  adPersonalizationEnabled
                                    ? darkMode
                                      ? 'bg-[#202022]'
                                      : 'bg-white'
                                    : 'bg-gray-400'
                                }`}
                              />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Collapsible "Tingkat lanjut" */}
                      <div className="pt-1 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => setShowAdvancedPersonalization((prev) => !prev)}
                          className="flex items-center gap-2 py-2.5 text-[13px] font-semibold cursor-pointer opacity-95 hover:opacity-100"
                        >
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform duration-150 ${
                              showAdvancedPersonalization ? '' : '-rotate-90'
                            }`}
                          />
                          <span>{t.advancedHeading}</span>
                        </button>

                        {showAdvancedPersonalization && (
                          <div className="pt-2 pb-1">
                            <div className="flex items-start justify-between gap-6">
                              <div>
                                <p className="text-[13px] font-medium">{t.webSearchTitle}</p>
                                <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">
                                  {t.webSearchDesc}{' '}
                                  <button
                                    type="button"
                                    onClick={() => setSettingsDetailNotice(t.webSearchDesc)}
                                    className="underline hover:text-white cursor-pointer"
                                  >
                                    {t.learnMoreLink}
                                  </button>
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setWebSearchPersonalization((prev) => !prev)}
                                className={`w-10 h-5 flex items-center rounded-full p-0.5 shrink-0 mt-1 transition cursor-pointer ${
                                  webSearchPersonalization
                                    ? darkMode
                                      ? 'bg-white justify-end'
                                      : `${activeTheme.bg} justify-end`
                                    : 'bg-transparent border border-gray-500 justify-start'
                                }`}
                                aria-label={t.webSearchTitle}
                              >
                                <div
                                  className={`w-3.5 h-3.5 rounded-full ${
                                    webSearchPersonalization
                                      ? darkMode
                                        ? 'bg-[#202022]'
                                        : 'bg-white'
                                      : 'bg-gray-400'
                                  }`}
                                />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Bahasa, Gaya Respons AI (Modern Copilot Popovers) & Tema Warna */}
                      <div className="pt-2 border-t border-white/10">
                        <h3 className="text-[15px] font-semibold pb-2.5">{t.languageAndToneHeading}</h3>

                        <div className="space-y-4 pt-2">
                          {/* Language - Modern Copilot Popover */}
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <p className="text-[13px] font-medium flex items-center gap-2">
                                <Globe className="w-4 h-4 opacity-80" /> {t.languageLabel}
                              </p>
                              <p className="text-xs text-gray-400 mt-0.5">{t.changeUiLanguageDesc}</p>
                            </div>
                            <div ref={languageMenuRef} className="relative">
                              <button
                                type="button"
                                onClick={() => setShowLanguageMenu((prev) => !prev)}
                                className={`inline-flex items-center gap-2 text-xs font-medium pl-4 pr-3 py-1.5 rounded-full border cursor-pointer transition focus:outline-none ${
                                  hasWallpaper
                                    ? glassSubtle
                                    : darkMode
                                    ? 'bg-[#2c2c2f] border-white/10 text-gray-100 hover:bg-[#353538]'
                                    : 'bg-gray-100 border-gray-300 text-gray-900 hover:bg-gray-200'
                                }`}
                              >
                                <span>
                                  {language === 'id'
                                    ? 'Bahasa Indonesia'
                                    : language === 'en'
                                    ? 'English (US)'
                                    : language === 'es'
                                    ? 'Español'
                                    : '日本語'}
                                </span>
                                <ChevronDown
                                  className={`w-3.5 h-3.5 opacity-70 transition-transform duration-150 ${
                                    showLanguageMenu ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>

                              <AnimatePresence>
                                {showLanguageMenu && (
                                  <motion.div
                                    initial={{ opacity: 0, y: -4, scale: 0.97 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -4, scale: 0.97 }}
                                    transition={{ duration: 0.13 }}
                                    className={`absolute right-0 mt-2 w-48 rounded-2xl border p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.55)] z-50 ${
                                      hasWallpaper
                                        ? `${glassModal} ${darkMode ? 'text-gray-100' : 'text-gray-900'}`
                                        : darkMode
                                        ? 'bg-[#262628] border-white/[0.08] text-gray-100'
                                        : 'bg-white border-gray-200 text-gray-900'
                                    }`}
                                  >
                                    {(
                                      [
                                        { id: 'id', label: 'Bahasa Indonesia' },
                                        { id: 'en', label: 'English (US)' },
                                        { id: 'es', label: 'Español' },
                                        { id: 'ja', label: '日本語' },
                                      ] as const
                                    ).map((opt) => {
                                      const active = language === opt.id;
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          onClick={() => {
                                            setLanguage(opt.id);
                                            setShowLanguageMenu(false);
                                          }}
                                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[13px] font-normal text-left transition cursor-pointer ${
                                            darkMode ? 'hover:bg-white/[0.07]' : 'hover:bg-gray-100'
                                          }`}
                                        >
                                          <span className="w-4 flex items-center justify-center shrink-0">
                                            {active && <Check className="w-3.5 h-3.5 opacity-90" />}
                                          </span>
                                          <span>{opt.label}</span>
                                        </button>
                                      );
                                    })}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </div>

                          {/* Response Tone - Modern Copilot Popover */}
                          <div className="flex items-center justify-between gap-4">
                            <div>
                              <p className="text-[13px] font-medium">{t.aiToneLabel}</p>
                              <p className="text-xs text-gray-400 mt-0.5">{t.aiToneDesc}</p>
                            </div>
                            <div ref={toneMenuRef} className="relative">
                              <button
                                type="button"
                                onClick={() => setShowToneMenu((prev) => !prev)}
                                className={`inline-flex items-center gap-2 text-xs font-medium pl-4 pr-3 py-1.5 rounded-full border cursor-pointer transition focus:outline-none ${
                                  hasWallpaper
                                    ? glassSubtle
                                    : darkMode
                                    ? 'bg-[#2c2c2f] border-white/10 text-gray-100 hover:bg-[#353538]'
                                    : 'bg-gray-100 border-gray-300 text-gray-900 hover:bg-gray-200'
                                }`}
                              >
                                <span>
                                  {aiToneStyle === 'balanced'
                                    ? t.toneBalanced
                                    : aiToneStyle === 'creative'
                                    ? t.toneCreative
                                    : t.tonePrecise}
                                </span>
                                <ChevronDown
                                  className={`w-3.5 h-3.5 opacity-70 transition-transform duration-150 ${
                                    showToneMenu ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>

                              <AnimatePresence>
                                {showToneMenu && (
                                  <motion.div
                                    initial={{ opacity: 0, y: -4, scale: 0.97 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: -4, scale: 0.97 }}
                                    transition={{ duration: 0.13 }}
                                    className={`absolute right-0 mt-2 w-60 rounded-2xl border p-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.55)] z-50 ${
                                      hasWallpaper
                                        ? `${glassModal} ${darkMode ? 'text-gray-100' : 'text-gray-900'}`
                                        : darkMode
                                        ? 'bg-[#262628] border-white/[0.08] text-gray-100'
                                        : 'bg-white border-gray-200 text-gray-900'
                                    }`}
                                  >
                                    {(
                                      [
                                        {
                                          id: 'balanced',
                                          label: t.toneBalanced,
                                          desc: t.toneBalancedDesc,
                                        },
                                        {
                                          id: 'creative',
                                          label: t.toneCreative,
                                          desc: t.toneCreativeDesc,
                                        },
                                        {
                                          id: 'precise',
                                          label: t.tonePrecise,
                                          desc: t.tonePreciseDesc,
                                        },
                                      ] as const
                                    ).map((opt) => {
                                      const active = aiToneStyle === opt.id;
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          onClick={() => {
                                            setAiToneStyle(opt.id);
                                            setShowToneMenu(false);
                                          }}
                                          className={`w-full flex items-start gap-2.5 px-2.5 py-2 rounded-xl text-left transition cursor-pointer ${
                                            active
                                              ? darkMode
                                                ? 'bg-white/[0.07]'
                                                : 'bg-gray-100'
                                              : darkMode
                                              ? 'hover:bg-white/[0.05]'
                                              : 'hover:bg-gray-50'
                                          }`}
                                        >
                                          <span className="w-4 pt-0.5 flex items-center justify-center shrink-0">
                                            {active && <Check className="w-3.5 h-3.5 opacity-90" />}
                                          </span>
                                          <div className="min-w-0 flex-1">
                                            <p className="text-[13px] font-medium leading-snug">{opt.label}</p>
                                            <p className={`text-[11px] leading-snug mt-0.5 ${darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                                              {opt.desc}
                                            </p>
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </div>

                          {/* Accent Theme */}
                          <div className="flex items-center justify-between gap-4 pt-1">
                            <div>
                              <p className="text-[13px] font-medium flex items-center gap-2">
                                <Palette className={`w-4 h-4 ${activeTheme.text}`} /> {t.themeLabel}
                              </p>
                              <p className="text-xs text-gray-400 mt-0.5">{t.accentThemeDesc}</p>
                            </div>
                            <div className="flex gap-2">
                              {themes.map((thm) => (
                                <button
                                  key={thm.id}
                                  onClick={() => setCurrentThemeId(thm.id)}
                                  className={`w-7 h-7 rounded-full ${thm.bg} border-2 transition cursor-pointer ${
                                    currentThemeId === thm.id ? 'border-white scale-110 shadow-md' : 'border-transparent opacity-70'
                                  }`}
                                  title={thm.name}
                                />
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Wallpaper Latar Belakang Selector (Preset + Custom Galeri/Desktop) */}
                      <div className="pt-2 border-t border-white/10">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                          <h3 className="text-[15px] font-semibold flex items-center gap-2">
                            <Wallpaper className="w-4 h-4 opacity-80" /> {t.wallpaperLabel}
                            {hasWallpaper && (
                              <span className="text-[10px] font-medium px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/25">
                                {t.frostedBadgeActive}
                              </span>
                            )}
                          </h3>
                          <label
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition border ${
                              darkMode
                                ? 'bg-[#2c2c2f] hover:bg-[#38383c] border-white/15 text-gray-100'
                                : 'bg-gray-100 hover:bg-gray-200 border-gray-300 text-gray-900'
                            }`}
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{t.uploadCustomWallpaperBtn}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleUploadCustomWallpaper(file);
                                }
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                        <p className="text-[11px] text-gray-400">
                          {t.wallpaperDesc}
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
                          {wallpapers.map((wp) => (
                            <div
                              key={wp.id}
                              onClick={() => setCurrentWallpaper(wp.url)}
                              className={`cursor-pointer rounded-xl overflow-hidden border-2 transition ${
                                currentWallpaper === wp.url
                                  ? `${activeTheme.border} scale-[1.02] shadow-md`
                                  : 'border-white/10 opacity-80 hover:opacity-100'
                              }`}
                            >
                              {wp.url ? (
                                <img src={wp.url} alt={wp.name} className="w-full h-16 object-cover" />
                              ) : (
                                <div className="w-full h-16 bg-[#18181a] flex items-center justify-center text-[10px] text-gray-400">
                                  {t.solidMinimal}
                                </div>
                              )}
                              <div className="p-1.5 text-[10px] font-medium truncate text-center">{wp.name}</div>
                            </div>
                          ))}

                          {customWallpapers.map((cw) => (
                            <div
                              key={cw.id}
                              onClick={() => setCurrentWallpaper(cw.url)}
                              className={`relative group cursor-pointer rounded-xl overflow-hidden border-2 transition ${
                                currentWallpaper === cw.url
                                  ? `${activeTheme.border} scale-[1.02] shadow-md`
                                  : 'border-white/10 opacity-85 hover:opacity-100'
                              }`}
                            >
                              <img src={cw.url} alt={cw.name} className="w-full h-16 object-cover" />
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCustomWallpapers((prev) => prev.filter((item) => item.id !== cw.id));
                                  if (currentWallpaper === cw.url) {
                                    setCurrentWallpaper('');
                                  }
                                }}
                                className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-rose-600 transition cursor-pointer"
                                title={t.removeCustomWallpaperTitle}
                              >
                                <X className="w-3 h-3" />
                              </button>
                              <div className="p-1.5 text-[10px] font-medium truncate text-center">{cw.name}</div>
                            </div>
                          ))}

                          <label
                            className={`cursor-pointer rounded-xl overflow-hidden border-2 border-dashed transition flex flex-col items-center justify-center min-h-[88px] px-2 text-center ${
                              darkMode
                                ? 'border-white/20 hover:border-white/40 bg-white/[0.02] hover:bg-white/[0.05] text-gray-300'
                                : 'border-gray-300 hover:border-gray-400 bg-gray-50 hover:bg-gray-100 text-gray-700'
                            }`}
                          >
                            <Upload className="w-4 h-4 mb-1 opacity-80" />
                            <span className="text-[10px] font-medium leading-tight">{t.customWallpaperLabel}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  handleUploadCustomWallpaper(file);
                                }
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 3. KONTROL DATA */}
                  {settingsSection === 'kontrol-data' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-[15px] font-semibold pb-2.5 border-b border-white/10">{t.dataContextHeading}</h3>

                        <div className="space-y-5 pt-4">
                          <div className="flex items-start justify-between gap-6">
                            <div>
                              <p className="text-[13px] font-medium">{t.usePageContextTitle}</p>
                              <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                                {t.usePageContextDesc}{' '}
                                <button
                                  onClick={() => setSettingsDetailNotice(t.usePageContextDesc)}
                                  className="underline hover:text-white cursor-pointer"
                                >
                                  {t.learnMoreLink}
                                </button>
                              </p>
                            </div>
                            <button
                              onClick={() => setPageContextEnabled(!pageContextEnabled)}
                              className={`w-10 h-5 flex items-center rounded-full p-0.5 shrink-0 mt-1 transition cursor-pointer ${
                                pageContextEnabled ? 'bg-white justify-end' : 'bg-transparent border border-gray-500 justify-start'
                              }`}
                            >
                              <div className={`w-3.5 h-3.5 rounded-full ${pageContextEnabled ? 'bg-[#202022]' : 'bg-gray-400'}`} />
                            </button>
                          </div>

                          <div className="flex items-start justify-between gap-6">
                            <div>
                              <p className="text-[13px] font-medium">{t.videoTranscriptTitle}</p>
                              <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                                {t.videoTranscriptDesc}{' '}
                                <button
                                  onClick={() => setSettingsDetailNotice(t.videoTranscriptDesc)}
                                  className="underline hover:text-white cursor-pointer"
                                >
                                  {t.learnMoreLink}
                                </button>
                              </p>
                            </div>
                            <button
                              onClick={() => setVideoTranscriptEnabled(!videoTranscriptEnabled)}
                              className={`w-10 h-5 flex items-center rounded-full p-0.5 shrink-0 mt-1 transition cursor-pointer ${
                                videoTranscriptEnabled ? 'bg-white justify-end' : 'bg-transparent border border-gray-500 justify-start'
                              }`}
                            >
                              <div className={`w-3.5 h-3.5 rounded-full ${videoTranscriptEnabled ? 'bg-[#202022]' : 'bg-gray-400'}`} />
                            </button>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h3 className="text-[15px] font-semibold pb-2.5 border-b border-white/10">{t.chatHistoryPersTitle}</h3>

                        <div className="space-y-4 pt-4">
                          <div className="flex items-center justify-between gap-4">
                            <p className="text-[13px] font-medium">{t.sharedPromptsLabel}</p>
                            <button
                              onClick={() => setSettingsDetailNotice(t.nothingHereTitle)}
                              className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                                darkMode
                                  ? 'bg-[#2c2c2f] hover:bg-[#38383c] border border-white/10 text-gray-200'
                                  : 'bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-800'
                              }`}
                            >
                              {t.manageBtn}
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-4">
                            <p className="text-[13px] font-medium">{t.sharedLinksLabel}</p>
                            <button
                              onClick={() => setSettingsDetailNotice(t.nothingHereTitle)}
                              className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                                darkMode
                                  ? 'bg-[#2c2c2f] hover:bg-[#38383c] border border-white/10 text-gray-200'
                                  : 'bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-800'
                              }`}
                            >
                              {t.manageBtn}
                            </button>
                          </div>

                          <div className="flex items-start justify-between gap-6 pt-1">
                            <div>
                              <p className="text-[13px] font-medium">{t.diagDataTitle}</p>
                              <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                                {t.diagDataDesc}
                              </p>
                            </div>
                            <button
                              onClick={() => setSettingsDetailNotice(t.diagDataDesc)}
                              className={`px-4 py-1.5 rounded-full text-xs font-medium shrink-0 transition cursor-pointer ${
                                darkMode
                                  ? 'bg-[#2c2c2f] hover:bg-[#38383c] border border-white/10 text-gray-200'
                                  : 'bg-gray-100 hover:bg-gray-200 border border-gray-300 text-gray-800'
                              }`}
                            >
                              {t.manageBtn}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 4. PEMBERITAHUAN */}
                  {settingsSection === 'pemberitahuan' && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-[15px] font-semibold">{t.navNotifications}</h3>
                        <p className="text-xs text-gray-400 mt-2">
                          {t.notificationsDesc}
                        </p>
                      </div>

                      <div
                        className={`rounded-xl border px-4 py-3.5 flex items-center justify-between ${
                          darkMode ? 'border-white/10 bg-white/[0.02]' : 'border-gray-200 bg-gray-50'
                        }`}
                      >
                        <span className="text-[13px] font-medium">{t.showBannerNotifLabel}</span>
                        <button
                          onClick={() => setBannerNotifications(!bannerNotifications)}
                          className={`w-10 h-5 flex items-center rounded-full p-0.5 transition cursor-pointer ${
                            bannerNotifications ? 'bg-white justify-end' : 'bg-transparent border border-gray-500 justify-start'
                          }`}
                        >
                          <div className={`w-3.5 h-3.5 rounded-full ${bannerNotifications ? 'bg-[#202022]' : 'bg-gray-400'}`} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 5. PENJELAJAHAN WEB */}
                  {settingsSection === 'penjelajahan-web' && (
                    <div className="space-y-2">
                      <h3 className="text-[15px] font-semibold pb-2.5 border-b border-white/10">{t.navWebBrowsing}</h3>

                      <div className="divide-y divide-white/[0.04]">
                        {[
                          { label: t.webPassAutofill, msg: t.webPassAutofillMsg },
                          { label: t.webSafety, msg: t.webSafetyMsg },
                          { label: t.webDownloads, msg: t.webDownloadsMsg },
                          { label: t.webAccessibility, msg: t.webAccessibilityMsg },
                          { label: t.webPerformance, msg: t.webPerformanceMsg },
                          { label: t.webImport, msg: t.webImportMsg },
                        ].map((row) => (
                          <button
                            key={row.label}
                            onClick={() => setSettingsDetailNotice(`${row.label}: ${row.msg}`)}
                            className={`w-full py-3.5 px-2 flex items-center justify-between text-[13px] rounded-lg transition cursor-pointer text-left ${
                              darkMode ? 'hover:bg-white/[0.04]' : 'hover:bg-gray-100'
                            }`}
                          >
                            <span>{row.label}</span>
                            <ChevronRight className="w-4 h-4 text-gray-400" />
                          </button>
                        ))}
                      </div>

                      <div className="pt-3 flex items-start justify-between gap-6">
                        <div>
                          <p className="text-[13px] font-medium">{t.allowCoworkTitle}</p>
                          <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                            {t.allowCoworkDesc}
                          </p>
                        </div>
                        <button
                          onClick={() => setCoworkEnabled(!coworkEnabled)}
                          className={`w-10 h-5 flex items-center rounded-full p-0.5 shrink-0 mt-1 transition cursor-pointer ${
                            coworkEnabled ? 'bg-white justify-end' : 'bg-transparent border border-gray-500 justify-start'
                          }`}
                        >
                          <div className={`w-3.5 h-3.5 rounded-full ${coworkEnabled ? 'bg-[#202022]' : 'bg-gray-400'}`} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 6. TENTANG */}
                  {settingsSection === 'tentang' && (
                    <div className="space-y-5">
                      <h3 className="text-[15px] font-semibold pb-2.5 border-b border-white/10">{t.aboutHeading}</h3>
                      <div className="flex items-center gap-4">
                        <img src={NUSA_LOGO} alt="Nusa AI" className="w-12 h-12 object-contain" />
                        <div>
                          <p className="text-sm font-bold">Nusa AI Workspace</p>
                          <p className="text-xs text-gray-400">{t.aboutVersionLine}</p>
                        </div>
                      </div>

                      {/* Perkenalan Pengembang */}
                      <div
                        className={`p-4 rounded-xl border space-y-3 text-xs leading-relaxed ${
                          darkMode ? 'bg-white/[0.03] border-white/10 text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-800'
                        }`}
                      >
                        <p className="text-[13px] font-semibold text-indigo-400">Perkenalan Pengembang Nusa AI</p>
                        <p>Assalamualaikum Warahmatullahi Wabarakatuh.</p>
                        <p className="italic opacity-90">
                          Bismillahirrahmanirrahim. Alhamdulillahi rabbil &apos;alamin, washolatu wassalamu &apos;ala asyrofil ambiya&apos;i wal mursalin, Sayyidina Muhammadin wa &apos;ala alihi wa shohbihi ajma&apos;in. Amma ba&apos;du.
                        </p>
                        <p>
                          Perkenalkan, nama saya <strong>Muhammad Farhan Ardita</strong>, biasa dipanggil <strong>Farhan</strong>, seorang content creator, gamer, sekaligus pengembang di balik Nusa AI. Saya lahir di Batam, Kepulauan Riau, dan kini merantau serta menetap di Tegal, Jawa Tengah. Perjalanan hidup lintas pulau inilah yang membuat saya merasakan langsung betapa kayanya budaya, bahasa, dan karakter masyarakat Indonesia.
                        </p>
                        <p>
                          Di luar dunia pemrograman dan pembuatan konten, saya juga aktif bermain berbagai game seperti Minecraft, Roblox, Stumble Guys, Zenless Zone Zero (ZZZ), Genshin Impact, dan banyak lagi. Berangkat dari keseharian di dunia kreatif, gaming, dan teknologi itulah muncul gagasan untuk membangun Nusa AI. Sebagai kreator sekaligus gamer, saya ingin menghadirkan asisten cerdas yang serba nyambung—mulai dari urusan teknis, brainstorming ide konten, hingga obrolan santai seputar hobi dan dunia game—namun tetap ramah, paham konteks Nusantara, serta menjunjung tinggi adab, kesopanan, dan nilai-nilai keislaman.
                        </p>
                        <p>
                          Misi saya sederhana: menjadikan Nusa AI sebagai teman diskusi, partner berkarya, dan asisten produktivitas yang mudah diakses serta membawa manfaat bagi siapa saja. Sebagai proyek yang terus dikembangkan secara mandiri, karya ini tentu masih terus bertumbuh dan jauh dari sempurna, sehingga segala kritik maupun saran sangat berarti untuk pengembangan ke depannya.
                        </p>
                        <p>
                          Terima kasih telah menggunakan dan menjadi bagian dari perjalanan Nusa AI. Barakallahu fiikum, jazaakumullahu khairan katsiran.
                        </p>
                        <p>Wassalamualaikum Warahmatullahi Wabarakatuh.</p>
                      </div>

                      <div className="pt-2 border-t border-white/10">
                        {activeAccount ? (
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <Shield className="w-4 h-4 text-emerald-400" />
                              <span>
                                {t.activeAccountLabel} <strong>{activeAccount.provider.toUpperCase()}</strong> ({activeAccount.email})
                              </span>
                            </div>
                            <button
                              onClick={() => {
                                handleSignOut();
                                setShowSettingsModal(false);
                              }}
                              className="text-rose-400 hover:underline cursor-pointer"
                            >
                              {t.signOutBtn}
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="text-gray-400">{t.guestModeBanner}</span>
                            <div className="flex items-center gap-3">
                              <button
                                onClick={handleExitGuestMode}
                                className="text-rose-400 font-semibold hover:underline cursor-pointer"
                              >
                                {t.exitGuestModeBtn}
                              </button>
                              <button
                                onClick={() => {
                                  setShowSettingsModal(false);
                                  setLoginView('main');
                                  setShowLoginScreen(true);
                                }}
                                className={`${activeTheme.text} font-semibold hover:underline cursor-pointer`}
                              >
                                {t.signInOrCreateBtn}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 7. SUMBER */}
                  {settingsSection === 'sumber' && (
                    <div className="space-y-4">
                      <h3 className="text-[15px] font-semibold pb-2.5 border-b border-white/10">{t.sourcesHeading}</h3>
                      <div className="space-y-2.5 text-xs">
                        {[
                          { title: t.source1Title, desc: t.source1Desc },
                          { title: t.source2Title, desc: t.source2Desc },
                          { title: t.source3Title, desc: t.source3Desc },
                        ].map((item) => (
                          <div
                            key={item.title}
                            className={`p-3.5 rounded-xl border ${
                              darkMode ? 'bg-white/[0.03] border-white/10' : 'bg-gray-50 border-gray-200'
                            }`}
                          >
                            <p className="font-semibold text-[13px]">{item.title}</p>
                            <p className="text-gray-400 mt-1">{item.desc}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 8. COMMAND CENTER (ADMIN ONLY: ernanda.prasetyo12@gmail.com) */}
                  {settingsSection === 'command-center' && activeAccount?.email?.toLowerCase() === 'ernanda.prasetyo12@gmail.com' && (
                    <div className="space-y-6">
                      <div>
                        <h3 className="text-base font-bold">Command Center — Administrator (ernanda.prasetyo12@gmail.com)</h3>
                        <p className="text-xs opacity-70 mt-1">
                          Kelola akun yang melanggar (kata kasar / seksual terhadap AI) dan pantau log pelanggaran secara real-time.
                        </p>
                      </div>

                      <div className="space-y-3">
                        <h4 className="text-xs font-semibold uppercase tracking-wider opacity-65">
                          Akun Terblokir ({bannedEmails.length})
                        </h4>
                        {bannedEmails.length === 0 ? (
                          <p className="text-xs opacity-60">Belum ada akun yang diblokir.</p>
                        ) : (
                          <div className="space-y-2">
                            {bannedEmails.map((email) => (
                              <div key={email} className="p-3 rounded-xl border flex items-center justify-between text-xs bg-rose-500/10 border-rose-500/25">
                                <span className="font-mono font-semibold">{email}</span>
                                <button
                                  type="button"
                                  onClick={() => setBannedEmails(bannedEmails.filter((e) => e !== email))}
                                  className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium cursor-pointer"
                                >
                                  Batalkan Blokir (Unban)
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-3 pt-4 border-t border-white/10">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-semibold uppercase tracking-wider opacity-65">
                            Log Pelanggaran AI ({abusiveLogs.length})
                          </h4>
                          {abusiveLogs.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setAbusiveLogs([])}
                              className="text-xs text-rose-400 hover:underline cursor-pointer"
                            >
                              Bersihkan Log
                            </button>
                          )}
                        </div>
                        {abusiveLogs.length === 0 ? (
                          <p className="text-xs opacity-60">Belum ada catatan pelanggaran.</p>
                        ) : (
                          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-2">
                            {abusiveLogs.map((log) => (
                              <div key={log.id} className="p-3 rounded-xl border text-xs bg-black/20 border-white/10 space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold text-amber-400">{log.name} ({log.email})</span>
                                  <span className="text-[10px] opacity-65">{log.timestamp} · <strong className="uppercase">{log.infractionType}</strong></span>
                                </div>
                                <p className="opacity-95 font-mono bg-black/40 p-2 rounded-lg border border-white/5">{log.message}</p>
                                <div className="flex items-center justify-end gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!bannedEmails.includes(log.email.toLowerCase())) {
                                        setBannedEmails([...bannedEmails, log.email.toLowerCase()]);
                                      }
                                    }}
                                    className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white font-medium text-[11px] cursor-pointer"
                                  >
                                    Blokir Akun (Ban)
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* THREE-DOTS ACTION MODALS */}
      <AnimatePresence>
        {moreModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-4 ${glassModal} ${
                darkMode ? 'text-white' : 'text-gray-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  {moreModal === 'download' && (
                    <>
                      <Download className="w-4 h-4 text-indigo-400" /> {t.downloadAppMenu}
                    </>
                  )}
                  {moreModal === 'help' && (
                    <>
                      <HelpCircle className="w-4 h-4 text-indigo-400" /> {t.helpTipsMenu}
                    </>
                  )}
                  {moreModal === 'feedback' && (
                    <>
                      <MessageSquarePlus className="w-4 h-4 text-indigo-400" /> {t.sendFeedbackMenu}
                    </>
                  )}
                </h3>
                <button onClick={() => setMoreModal(null)} className="text-gray-400 hover:text-white cursor-pointer">
                  ✕
                </button>
              </div>

              {moreModal === 'download' && (
                <div className="space-y-3 text-xs text-gray-300">
                  <p>{t.downloadModalIntro}</p>
                  <div className="grid grid-cols-1 gap-2">
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-white">{t.desktopAppTitle}</p>
                        <p className="text-[11px] text-gray-400">{t.desktopAppSub}</p>
                      </div>
                      <button
                        onClick={() => setMoreModal(null)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium cursor-pointer"
                      >
                        {t.downloadBtn}
                      </button>
                    </div>
                    <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-white">{t.mobileAppTitle}</p>
                        <p className="text-[11px] text-gray-400">{t.mobileAppSub}</p>
                      </div>
                      <button
                        onClick={() => setMoreModal(null)}
                        className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium cursor-pointer"
                      >
                        {t.installBtn}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {moreModal === 'help' && (
                <div className="space-y-2.5 text-xs text-gray-300 leading-relaxed">
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <p className="font-semibold text-white mb-0.5">{t.helpTip1Title}</p>
                    <p>{t.helpTip1Desc}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <p className="font-semibold text-white mb-0.5">{t.helpTip2Title}</p>
                    <p>{t.helpTip2Desc}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                    <p className="font-semibold text-white mb-0.5">{t.helpTip3Title}</p>
                    <p>{t.helpTip3Desc}</p>
                  </div>
                </div>
              )}

              {moreModal === 'feedback' && (
                <div className="space-y-3 text-xs">
                  {feedbackSent ? (
                    <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-center">
                      {t.feedbackSuccess}
                    </div>
                  ) : (
                    <>
                      <textarea
                        rows={4}
                        value={feedbackText}
                        onChange={(e) => setFeedbackText(e.target.value)}
                        placeholder={t.feedbackPlaceholder}
                        className="w-full p-3 rounded-xl bg-[#1a1a1c] border border-white/15 text-white placeholder-gray-500 focus:outline-none focus:border-indigo-400"
                      />
                      <button
                        onClick={() => {
                          if (feedbackText.trim()) setFeedbackSent(true);
                        }}
                        disabled={!feedbackText.trim()}
                        className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold cursor-pointer"
                      >
                        {t.sendFeedbackMenu}
                      </button>
                    </>
                  )}
                  <div className="pt-2 border-t border-white/10 text-center text-gray-300">
                    Hubungi langsung:{' '}
                    <a
                      href="tel:+6289606751000"
                      className="font-semibold text-indigo-400 hover:underline"
                    >
                      +62 896-0675-1000
                    </a>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* TINGKATKAN / NUSA CORPORATION DONATE MODAL (NUSA 365 STYLE + REAL PAYMENT) */}
      <AnimatePresence>
        {showUpgradeModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm"
            onClick={() => setShowUpgradeModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-5xl rounded-2xl border shadow-[0_24px_80px_rgba(0,0,0,0.75)] flex flex-col overflow-hidden max-h-[92vh] ${glassModal} ${
                darkMode ? 'text-white' : 'text-gray-900'
              }`}
            >
              {/* Top Brand Bar (NUSA corporation + View business plans + X) */}
              <div
                className={`px-6 py-4 flex items-center justify-between border-b shrink-0 ${
                  darkMode ? 'border-white/10' : 'border-gray-200'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="grid grid-cols-2 gap-0.5 w-5 h-5 shrink-0">
                    <span className="rounded-[2px] bg-[#F25022]" />
                    <span className="rounded-[2px] bg-[#7FBA00]" />
                    <span className="rounded-[2px] bg-[#00A4EF]" />
                    <span className="rounded-[2px] bg-[#FFB900]" />
                  </div>
                  <span className="text-base font-semibold tracking-tight">{t.nusaCorpBrand}</span>
                </div>

                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => setBusinessPlanBannerOpen((prev) => !prev)}
                    className="text-xs font-semibold opacity-85 hover:opacity-100 cursor-pointer transition"
                  >
                    {t.viewBusinessPlans}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowUpgradeModal(false);
                      setProPromptNotice('');
                    }}
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition ${
                      darkMode
                        ? 'border-white/25 hover:bg-white/10 text-gray-200'
                        : 'border-gray-300 hover:bg-gray-100 text-gray-700'
                    }`}
                    title={t.closeBtn}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto px-6 sm:px-10 py-7 space-y-7">
                {businessPlanBannerOpen && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                      darkMode
                        ? 'bg-sky-500/10 border-sky-400/25 text-sky-200'
                        : 'bg-sky-50 border-sky-200 text-sky-900'
                    }`}
                  >
                    <span>{t.businessPlanNotice}</span>
                    <button
                      type="button"
                      onClick={() => setBusinessPlanBannerOpen(false)}
                      className="opacity-70 hover:opacity-100 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {proPromptNotice && (
                  <div className="p-3 rounded-xl bg-indigo-500/15 border border-indigo-400/30 text-xs text-indigo-200 flex items-center justify-between gap-2">
                    <span>{proPromptNotice}</span>
                    <button
                      type="button"
                      onClick={() => setProPromptNotice('')}
                      className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {isProMember && activeUpgradeOrder?.status === 'paid' && (
                  <div className="max-w-3xl mx-auto p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-300 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{t.activeDonorDonate}</p>
                      <p className="text-[11px] opacity-80 mt-0.5 tabular-nums">
                        {activeUpgradeOrder.paymentLabel} · {activeUpgradeOrder.orderId} · Rp{' '}
                        {activeUpgradeOrder.amountIdr.toLocaleString('id-ID')}
                      </p>
                    </div>
                    <Check className="w-5 h-5 shrink-0" />
                  </div>
                )}

                {/* Hero Section: Direct Saweria Donation & Transfer */}
                <div className="text-center space-y-3">
                  <div className="flex items-center justify-center gap-3.5 sm:gap-5">
                    <OneDriveAppIcon className="w-6 h-6 sm:w-7 sm:h-7 opacity-85" />
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-sky-500/15 flex items-center justify-center text-sky-400">
                      <Shield className="w-4 h-4 sm:w-5 sm:h-5" />
                    </div>
                    <WordAppIcon className="w-7 h-7 sm:w-8 sm:h-8" />
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-indigo-500/20 via-sky-500/20 to-amber-500/20 border border-white/15 flex items-center justify-center shadow-xl">
                      <img src={NUSA_LOGO} alt="NUSA AI" className="w-10 h-10 sm:w-11 sm:h-11 object-contain" />
                    </div>
                    <ExcelAppIcon className="w-7 h-7 sm:w-8 sm:h-8" />
                    <PowerPointAppIcon className="w-7 h-7 sm:w-8 sm:h-8" />
                    <OutlookAppIcon className="w-6 h-6 sm:w-7 sm:h-7 opacity-90" />
                  </div>

                  <h2 className="text-2xl sm:text-[30px] font-bold tracking-tight leading-tight max-w-2xl mx-auto">
                    {t.donateHeroTitle}
                  </h2>
                  <p className="text-xs sm:text-[13px] text-gray-400 max-w-xl mx-auto leading-relaxed">
                    {t.donateHeroSubtitle}
                  </p>
                </div>

                {!activeUpgradeOrder ? (
                  /* HALAMAN DIRECT TRANSFER KE SAWERIA (TANPA SLOT) */
                  <div className="max-w-2xl mx-auto space-y-6">
                    {/* 1. PILIH NOMINAL TRANSFER */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-semibold uppercase tracking-wider opacity-80">
                          {t.transferAmountTitle}
                        </label>
                        <span className="text-xs font-bold tabular-nums text-emerald-400">
                          Rp {Number(customDonationAmount || 0).toLocaleString('id-ID')}
                        </span>
                      </div>

                      {/* Quick Nominal Chips */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {[
                          { amount: 10000, label: 'Secangkir Kopi', icon: '☕' },
                          { amount: 25000, label: 'Dukungan Semangat', icon: '💛' },
                          { amount: 50000, label: 'Supporter NUSA', icon: '🚀' },
                          { amount: 100000, label: 'Sponsor Server', icon: '💎' },
                        ].map((chip) => {
                          const isSelected = Number(customDonationAmount) === chip.amount;
                          return (
                            <button
                              key={chip.amount}
                              type="button"
                              onClick={() => setCustomDonationAmount(String(chip.amount))}
                              className={`py-3 px-3 rounded-2xl border text-center transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
                                isSelected
                                  ? `${activeTheme.bg} text-white border-transparent shadow-lg scale-[1.02]`
                                  : darkMode
                                  ? 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08] text-gray-200'
                                  : 'bg-gray-100 border-gray-200 hover:bg-gray-200 text-gray-800'
                              }`}
                            >
                              <span className="text-base">{chip.icon}</span>
                              <span className="text-xs font-bold tabular-nums">
                                Rp {chip.amount.toLocaleString('id-ID')}
                              </span>
                              <span className="text-[10px] opacity-75">{chip.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Custom Input */}
                      <div
                        className={`mt-2 p-3 rounded-2xl border flex items-center gap-3 ${
                          darkMode ? 'bg-white/[0.02] border-white/10' : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        <span className="text-xs font-medium opacity-70 whitespace-nowrap">{t.nominalCustomLabel}:</span>
                        <span className="text-xs font-bold opacity-80">Rp</span>
                        <input
                          type="number"
                          min={5000}
                          step={5000}
                          value={customDonationAmount}
                          onChange={(e) => setCustomDonationAmount(e.target.value)}
                          placeholder="25000"
                          className={`flex-1 min-w-0 px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold tabular-nums focus:outline-none ${
                            darkMode
                              ? 'bg-[#18181a] border-white/15 text-white'
                              : 'bg-white border-gray-300 text-gray-900'
                          }`}
                        />
                        <span className="text-[11px] text-gray-400 whitespace-nowrap hidden sm:inline">Min. Rp 5.000</span>
                      </div>
                    </div>

                    {/* 2. MAU TRANSFER VIA APA? */}
                    <div className="space-y-2.5">
                      <label className="text-xs font-semibold uppercase tracking-wider opacity-80 block">
                        {t.transferViaTitle}
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { id: 'saweria' as const, label: 'Saweria Langsung', sub: 'Tautan Profil / Web', badge: 'Utama' },
                          { id: 'qris' as const, label: 'QRIS Instan', sub: 'Semua E-Wallet & Bank', badge: 'Scan' },
                          { id: 'gopay' as const, label: 'GoPay', sub: 'Gojek / QR' },
                          { id: 'dana' as const, label: 'DANA', sub: 'E-Wallet DANA' },
                          { id: 'ovo' as const, label: 'OVO', sub: 'Transfer OVO' },
                          { id: 'shopeepay' as const, label: 'ShopeePay', sub: 'ShopeePay & LinkAja' },
                          { id: 'mandiri' as const, label: 'Bank Mandiri', sub: 'Virtual Account' },
                          { id: 'bca' as const, label: 'Bank BCA', sub: 'Virtual Account' },
                          { id: 'bni' as const, label: 'Bank BNI', sub: 'Virtual Account' },
                          { id: 'bri' as const, label: 'Bank BRI', sub: 'Virtual Account' },
                        ].map((pm) => {
                          const isSelected = selectedPaymentMethod === pm.id;
                          return (
                            <button
                              key={pm.id}
                              type="button"
                              onClick={() => setSelectedPaymentMethod(pm.id)}
                              className={`p-3 rounded-2xl border text-left transition cursor-pointer relative overflow-hidden ${
                                isSelected
                                  ? darkMode
                                    ? 'bg-white/15 border-white/40 text-white shadow-md'
                                    : 'bg-gray-900 text-white border-gray-900 shadow-md'
                                  : darkMode
                                  ? 'bg-white/[0.03] border-white/10 text-gray-200 hover:bg-white/[0.07]'
                                  : 'bg-white border-gray-200 text-gray-800 hover:bg-gray-50'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 mb-1">
                                <p className="text-xs font-bold truncate">{pm.label}</p>
                                {pm.badge && (
                                  <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30">
                                    {pm.badge}
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] opacity-65 truncate">{pm.sub}</p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 3. DATA PENGIRIM & PESAN (OPSIONAL) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium opacity-70 mb-1">
                          {t.senderNameLabel}
                        </label>
                        <input
                          type="text"
                          value={upgradeBuyerName}
                          onChange={(e) => setUpgradeBuyerName(e.target.value)}
                          placeholder={activeAccount?.name || 'Teman NUSA'}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${
                            darkMode
                              ? 'bg-[#18181a] border-white/15 text-white placeholder-gray-500'
                              : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium opacity-70 mb-1">
                          {t.emailAddressLabel}
                        </label>
                        <input
                          type="email"
                          value={upgradeBuyerEmail}
                          onChange={(e) => setUpgradeBuyerEmail(e.target.value)}
                          placeholder={activeAccount?.email || 'email@anda.com'}
                          className={`w-full px-3.5 py-2.5 rounded-xl border text-xs focus:outline-none ${
                            darkMode
                              ? 'bg-[#18181a] border-white/15 text-white placeholder-gray-500'
                              : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400'
                          }`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium opacity-70 mb-1">
                        {t.supportMessageLabel}
                      </label>
                      <textarea
                        rows={2}
                        value={upgradeBuyerMessage}
                        onChange={(e) => setUpgradeBuyerMessage(e.target.value)}
                        placeholder={t.supportMessagePlaceholder}
                        className={`w-full px-3.5 py-2 rounded-xl border text-xs focus:outline-none resize-none ${
                          darkMode
                            ? 'bg-[#18181a] border-white/15 text-white placeholder-gray-500'
                            : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-400'
                        }`}
                      />
                    </div>

                    {upgradeError && <p className="text-xs text-rose-400 text-center">{upgradeError}</p>}

                    {/* 4. TOMBOL AKSI UTAMA */}
                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => handleCreateUpgradeOrder()}
                        disabled={isCreatingUpgradeOrder}
                        className={`w-full py-3.5 px-6 rounded-2xl ${activeTheme.bg} ${activeTheme.hover} disabled:opacity-50 text-sm font-bold text-white cursor-pointer transition shadow-lg flex items-center justify-center gap-2`}
                      >
                        {isCreatingUpgradeOrder ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <Heart className="w-4 h-4 fill-current text-rose-300" />
                        )}
                        <span>
                          {isCreatingUpgradeOrder
                            ? t.connectingGateway
                            : `${t.continueTransferSaweria} (Rp ${Number(customDonationAmount || 0).toLocaleString('id-ID')})`}
                        </span>
                      </button>

                      <div className="flex items-center justify-center gap-4 text-xs">
                        <a
                          href={upgradeConfig?.saweriaUrl || 'https://saweria.co/ernandaprasetyo'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-sky-400 hover:underline cursor-pointer"
                        >
                          <span>{t.openSaweriaDirectly}</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>

                    <p className="text-center text-[11px] opacity-55">
                      {t.donateFooterDisclaimer}{' '}
                      <span className="font-mono text-gray-300">
                        {upgradeConfig?.developerEmail || 'ernanda.prasetyo12@gmail.com'}
                      </span>
                    </p>
                  </div>
                ) : (
                  /* HALAMAN KONFIRMASI / RINCIAN TRANSFER */
                  <div className="max-w-xl mx-auto space-y-5">
                    <div
                      className={`p-5 rounded-2xl border space-y-3 text-xs ${
                        darkMode ? 'bg-[#18181a] border-white/10' : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-white/10">
                        <span className="font-semibold text-sm">Rincian Transfer Saweria</span>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            activeUpgradeOrder.status === 'paid'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                          }`}
                        >
                          {activeUpgradeOrder.status === 'paid' ? 'LUNAS / BERHASIL' : 'Menunggu Transfer'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="opacity-70">Nominal Donasi</span>
                        <span className="font-bold text-base text-emerald-400 tabular-nums">
                          Rp {activeUpgradeOrder.amountIdr.toLocaleString('id-ID')}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="opacity-70">Saluran / Metode</span>
                        <span className="font-medium">{activeUpgradeOrder.paymentLabel}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="opacity-70">Penerima Saweria</span>
                        <span className="font-mono">{activeUpgradeOrder.recipientEmail || 'ernanda.prasetyo12@gmail.com'}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="opacity-70">Kode Referensi Donasi</span>
                        <div className="flex items-center gap-2">
                          <code className="font-mono font-bold">{activeUpgradeOrder.orderId}</code>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(activeUpgradeOrder.orderId);
                              setCopiedOrderId(true);
                              setTimeout(() => setCopiedOrderId(false), 1800);
                            }}
                            className="p-1 rounded hover:bg-white/10 transition cursor-pointer"
                            title="Salin Kode Referensi"
                          >
                            {copiedOrderId ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* QR Code / VA details if available */}
                    {activeUpgradeOrder.qrCodeUrl && activeUpgradeOrder.status !== 'paid' && (
                      <div
                        className={`p-4 rounded-2xl border text-center space-y-2.5 ${
                          darkMode ? 'bg-white/[0.04] border-white/10' : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        <p className="text-xs font-semibold">Scan QRIS via GoPay / DANA / OVO / BCA / Mandiri</p>
                        <div className="w-48 h-48 mx-auto rounded-xl bg-white p-2.5 flex items-center justify-center shadow-md">
                          <img
                            src={activeUpgradeOrder.qrCodeUrl}
                            alt="QRIS NUSA AI"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      </div>
                    )}

                    {activeUpgradeOrder.vaNumber && (
                      <div
                        className={`p-4 rounded-2xl border space-y-2 text-xs ${
                          darkMode ? 'bg-white/[0.04] border-white/10' : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        <p className="font-semibold">Nomor Virtual Account</p>
                        <div className="flex items-center justify-between gap-2">
                          <code className="font-mono font-bold text-base tracking-wider">
                            {activeUpgradeOrder.vaNumber}
                          </code>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(activeUpgradeOrder.vaNumber || '');
                              setCopiedOrderId(true);
                              setTimeout(() => setCopiedOrderId(false), 1800);
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer bg-white/10 hover:bg-white/15"
                          >
                            {copiedOrderId ? t.copiedBtn : t.copyBtn}
                          </button>
                        </div>
                      </div>
                    )}

                    {upgradeError && <p className="text-xs text-rose-400 text-center">{upgradeError}</p>}

                    {/* Tombol Aksi Pesanan */}
                    <div className="space-y-2.5">
                      {activeUpgradeOrder.status !== 'paid' ? (
                        <>
                          <a
                            href={
                              activeUpgradeOrder.saweriaUrl ||
                              upgradeConfig?.saweriaUrl ||
                              'https://saweria.co/ernandaprasetyo'
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`w-full py-3.5 px-6 rounded-2xl ${activeTheme.bg} ${activeTheme.hover} text-sm font-bold text-white transition flex items-center justify-center gap-2 shadow-lg`}
                          >
                            <span>{t.openSaweriaDirectly}</span>
                            <ExternalLink className="w-4 h-4" />
                          </a>

                          <button
                            type="button"
                            onClick={handleConfirmSaweriaTransfer}
                            disabled={isConfirmingSaweria}
                            className="w-full py-3 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-xs sm:text-sm font-bold text-white cursor-pointer transition flex items-center justify-center gap-2 shadow-md"
                          >
                            {isConfirmingSaweria ? (
                              <RefreshCw className="w-4 h-4 animate-spin" />
                            ) : (
                              <Check className="w-4 h-4" />
                            )}
                            <span>{t.confirmSaweriaPaid}</span>
                          </button>
                        </>
                      ) : (
                        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-center space-y-1">
                          <p className="text-sm font-bold text-emerald-300">🎉 Donasi Sukses Dikonfirmasi!</p>
                          <p className="text-xs text-emerald-200/80">{t.donorActiveActivated}</p>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setActiveUpgradeOrder(null)}
                        className="w-full text-xs text-gray-400 hover:text-white cursor-pointer py-1.5 transition text-center"
                      >
                        {t.changeTransferMethod}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* PUSTAKA QUICK-CREATE MODAL */}
      <AnimatePresence>
        {pustakaModalType && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
            onClick={() => setPustakaModalType(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl space-y-4 ${glassModal} ${
                darkMode ? 'text-white' : 'text-gray-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold capitalize">
                  {t.createWithNusaTitle} ({pustakaModalType.replace('-', ' ')})
                </h3>
                <button onClick={() => setPustakaModalType(null)} className="text-gray-400 hover:text-white cursor-pointer">
                  ✕
                </button>
              </div>
              <textarea
                rows={4}
                value={pustakaPrompt}
                onChange={(e) => setPustakaPrompt(e.target.value)}
                placeholder={t.pustakaPromptPlaceholder}
                className="w-full p-3 rounded-xl bg-[#18181a] border border-white/15 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-400"
              />
              {pustakaError && <p className="text-xs text-rose-400">{pustakaError}</p>}
              <button
                onClick={handleCreatePustakaItem}
                disabled={isCreatingPustaka || !pustakaPrompt.trim()}
                className={`w-full py-2.5 rounded-xl ${activeTheme.bg} ${activeTheme.hover} disabled:opacity-50 text-xs font-semibold text-white cursor-pointer transition flex items-center justify-center gap-2`}
              >
                {isCreatingPustaka ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>{isCreatingPustaka ? t.creatingRealtimeBtn : t.createNowBtn}</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* INTEGRATED FILE PREVIEW & AI ANALYSIS MODAL */}
      <AnimatePresence>
        {selectedSearchFileId && (() => {
          const selectedFile = integratedFiles.find((f) => f.id === selectedSearchFileId);
          if (!selectedFile) return null;
          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
              onClick={() => setSelectedSearchFileId(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl space-y-4 ${glassModal} ${
                  darkMode ? 'text-white' : 'text-gray-900'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {selectedFile.source === 'word' ? (
                      <WordAppIcon className="w-7 h-7 shrink-0" />
                    ) : selectedFile.source === 'excel' ? (
                      <ExcelAppIcon className="w-7 h-7 shrink-0" />
                    ) : selectedFile.source === 'powerpoint' ? (
                      <PowerPointAppIcon className="w-7 h-7 shrink-0" />
                    ) : selectedFile.source === 'outlook' ? (
                      <OutlookAppIcon className="w-7 h-7 shrink-0" />
                    ) : (
                      <OneDriveAppIcon className="w-7 h-7 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold truncate">{selectedFile.name}</h3>
                      <p className="text-[11px] opacity-60 tabular-nums capitalize">
                        {selectedFile.source} · {selectedFile.sizeLabel} · {selectedFile.updatedAt}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedSearchFileId(null)}
                    className="p-1 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div
                  className={`p-3.5 rounded-xl border max-h-60 overflow-y-auto text-xs leading-relaxed whitespace-pre-wrap ${
                    darkMode ? 'bg-[#18181a] border-white/10 text-gray-200' : 'bg-gray-50 border-gray-200 text-gray-800'
                  }`}
                >
                  {selectedFile.content
                    ? selectedFile.content
                    : `${selectedFile.name} (${selectedFile.source.toUpperCase()} · ${selectedFile.sizeLabel})`}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={() => setSelectedSearchFileId(null)}
                    className={`px-4 py-2 rounded-xl text-xs font-medium cursor-pointer transition ${
                      darkMode ? 'bg-white/10 hover:bg-white/15 text-gray-200' : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
                    }`}
                  >
                    {t.closeBtn}
                  </button>
                  <button
                    onClick={() => {
                      const promptText = selectedFile.content
                        ? `${t.aiLanguageHint}\n"${selectedFile.name}" (${selectedFile.source}):\n\n${selectedFile.content.slice(0, 4000)}`
                        : `${t.aiLanguageHint}\n"${selectedFile.name}" (${selectedFile.source}, ${selectedFile.sizeLabel})`;
                      const newChatId = String(Date.now());
                      setChats((prev) => [
                        { id: newChatId, title: selectedFile.name, updatedAt: t.justNow, messages: [] },
                        ...prev,
                      ]);
                      setActiveChatId(newChatId);
                      setInputMessage(promptText);
                      setSelectedSearchFileId(null);
                      setActiveTab('chat');
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl ${activeTheme.bg} ${activeTheme.hover} text-xs font-semibold text-white cursor-pointer transition`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t.askNusaAiBtn}</span>
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* REAL-TIME GOOGLE LIVE VOICE CHAT MODAL */}
      <AnimatePresence>
        {showVoiceChatModal && (() => {
          const hasVoiceConversation =
            voiceTurns.length > 0 || Boolean(voiceInputTranscript) || Boolean(voiceOutputTranscript);

          return (
            <div
              className="fixed inset-0 z-50 flex flex-col items-center justify-center p-3 sm:p-6 bg-[#18181a]/95 backdrop-blur-2xl overflow-hidden"
              onClick={() => stopVoiceChat(false)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.16 }}
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-2xl flex flex-col items-center text-white relative select-none ${
                  hasVoiceConversation
                    ? 'h-[100dvh] sm:h-[90dvh] justify-between py-4 sm:py-6 px-2 sm:px-6'
                    : 'rounded-3xl p-4 sm:p-8 justify-center text-center my-auto'
                }`}
              >
                {/* Glowing Peach/Gold Orb (compact at top during active conversation, centered & larger initially) */}
                <div className={`relative flex items-center justify-center shrink-0 ${hasVoiceConversation ? 'mb-3 mt-1' : 'mb-5 sm:mb-6'}`}>
                  <motion.div
                    animate={
                      voiceStatus === 'speaking'
                        ? { scale: [1, 1.28, 1], opacity: [0.6, 0.95, 0.6] }
                        : voiceStatus === 'listening' && !isVoiceMuted
                        ? { scale: 1 + voiceMicLevel * 0.45, opacity: 0.45 + voiceMicLevel * 0.45 }
                        : { scale: [1, 1.12, 1], opacity: [0.35, 0.6, 0.35] }
                    }
                    transition={
                      voiceStatus === 'listening' && !isVoiceMuted
                        ? { duration: 0.1 }
                        : { repeat: Infinity, duration: voiceStatus === 'speaking' ? 0.9 : 3, ease: 'easeInOut' }
                    }
                    className={`${
                      hasVoiceConversation ? 'w-24 h-24 sm:w-28 sm:h-28' : 'w-36 h-36 sm:w-44 sm:h-44'
                    } rounded-full blur-3xl absolute ${
                      voiceStatus === 'error'
                        ? 'bg-gradient-to-tr from-rose-600/60 via-red-500/40 to-amber-500/30'
                        : 'bg-gradient-to-tr from-amber-600/55 via-orange-500/45 to-pink-500/35'
                    }`}
                  />
                  <motion.div
                    animate={
                      voiceStatus === 'listening' && !isVoiceMuted
                        ? { scale: 1 + voiceMicLevel * 0.14 }
                        : voiceStatus === 'speaking'
                        ? { scale: [1, 1.08, 1] }
                        : { scale: 1 }
                    }
                    transition={{ duration: voiceStatus === 'speaking' ? 0.7 : 0.1, repeat: voiceStatus === 'speaking' ? Infinity : 0 }}
                    className={`relative rounded-full bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600 shadow-[0_0_50px_rgba(249,115,22,0.45)] flex items-center justify-center overflow-hidden border border-white/25 ${
                      hasVoiceConversation ? 'w-14 h-14 sm:w-16 sm:h-16' : 'w-28 h-28 sm:w-36 sm:h-36'
                    }`}
                  >
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(255,255,255,0.45),transparent_60%)]" />
                    {(!hasVoiceConversation || voiceStatus === 'connecting') && (
                      <div
                        className={`rounded-full bg-black/25 backdrop-blur-md flex items-center justify-center text-white ${
                          hasVoiceConversation ? 'w-9 h-9' : 'w-14 h-14 sm:w-16 sm:h-16'
                        }`}
                      >
                        {voiceStatus === 'connecting' ? (
                          <svg
                            className={`${hasVoiceConversation ? 'w-5 h-5' : 'w-7 h-7'} nusa-boot-spinner`}
                            viewBox="0 0 24 24"
                            fill="none"
                            aria-hidden="true"
                          >
                            <circle
                              cx="12"
                              cy="12"
                              r="9.5"
                              stroke="#ffffff"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                              className="nusa-boot-spinner-arc"
                            />
                          </svg>
                        ) : voiceStatus === 'speaking' ? (
                          <Volume2 className="w-7 h-7 sm:w-8 sm:h-8 animate-pulse" />
                        ) : isVoiceMuted ? (
                          <MicOff className="w-7 h-7 sm:w-8 sm:h-8 text-rose-300" />
                        ) : (
                          <Mic className="w-7 h-7 sm:w-8 sm:h-8" />
                        )}
                      </div>
                    )}
                  </motion.div>
                </div>

                {!hasVoiceConversation ? (
                  <>
                    {/* Initial Welcome State */}
                    <h2 className="text-xl sm:text-[32px] font-normal tracking-tight mb-2 px-2">
                      Mari kita bicara! Apa yang Anda pikirkan?
                    </h2>
                    <p className="text-xs text-gray-300/85 mb-5 max-w-md px-2">
                      {voiceStatus === 'connecting'
                        ? t.voiceConnecting
                        : voiceStatus === 'speaking'
                        ? t.voiceSpeaking
                        : isVoiceMuted
                        ? `${t.voiceMuted} — ketuk ikon mikrofon di bawah untuk berbicara`
                        : voiceStatus === 'error'
                        ? voiceError || t.voiceErrorMic
                        : `${t.voiceListening} (Mikrofon aktif — langsung bicara saja)`}
                    </p>

                    {voiceStatus === 'error' && (
                      <button
                        type="button"
                        onClick={() => startVoiceChat(language as LanguageCode, selectedGoogleVoice)}
                        className="mb-5 px-5 py-2.5 rounded-full bg-white text-black hover:bg-gray-200 text-xs font-semibold flex items-center gap-2 cursor-pointer transition shadow-lg"
                      >
                        <Mic className="w-4 h-4" />
                        <span>Izinkan Mikrofon &amp; Coba Lagi</span>
                      </button>
                    )}

                    {/* Prompt Chips */}
                    <div className="flex items-center justify-center gap-2 sm:gap-2.5 flex-wrap max-w-lg mb-6 sm:mb-8">
                      {[
                        'Apa saja tren terbaru dalam berita teknologi?',
                        'Bantu saya berpikir keras untuk menyelesaikan masalah',
                        'Bantu saya berlatih berbicara dalam bahasa baru',
                      ].map((promptText, pIdx) => (
                        <button
                          key={pIdx}
                          type="button"
                          onClick={() => {
                            if (voiceOutputCtxRef.current?.state === 'suspended') {
                              voiceOutputCtxRef.current.resume().catch(() => {});
                            }
                            if (voiceWsRef.current && voiceWsRef.current.readyState === WebSocket.OPEN) {
                              interruptVoicePlayback();
                              voiceTranscriptBufferRef.current.user = promptText;
                              voiceTranscriptBufferRef.current.model = '';
                              setVoiceInputTranscript(promptText);
                              setVoiceOutputTranscript('');
                              voiceWsRef.current.send(JSON.stringify({ type: 'text', text: promptText }));
                            } else {
                              startVoiceChat(language as LanguageCode, selectedGoogleVoice, promptText);
                            }
                          }}
                          className="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full border border-white/15 bg-white/[0.05] hover:bg-white/[0.1] text-[11px] sm:text-xs text-gray-200 transition cursor-pointer italic"
                        >
                          &ldquo;{promptText}&rdquo;
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  /* Active Real-Time Voice Conversation Transcript View */
                  <div className="w-full flex-1 min-h-0 overflow-y-auto px-2 sm:px-4 py-3 space-y-6 text-left">
                    {voiceTurns.map((turn) =>
                      turn.role === 'user' ? (
                        <div key={turn.id} className="flex justify-end">
                          <div className="max-w-[82%] px-4 py-2.5 rounded-2xl bg-white/[0.08] border border-white/[0.05] text-[15px] text-gray-100 italic leading-relaxed">
                            {turn.text}
                          </div>
                        </div>
                      ) : (
                        <div key={turn.id} className="flex flex-col items-start max-w-[92%] space-y-2.5">
                          <p className="text-[15px] sm:text-base leading-relaxed text-gray-100 whitespace-pre-wrap">
                            {formatPlainAiText(turn.text)}
                          </p>
                          <div className="flex items-center gap-3 text-gray-400">
                            <button
                              type="button"
                              onClick={() =>
                                setVoiceTurns((prev) =>
                                  prev.map((item) =>
                                    item.id === turn.id
                                      ? { ...item, feedback: item.feedback === 'up' ? null : 'up' }
                                      : item
                                  )
                                )
                              }
                              className={`p-1 rounded-md transition cursor-pointer ${
                                turn.feedback === 'up' ? 'text-emerald-400' : 'hover:text-white'
                              }`}
                              title="Bagus"
                            >
                              <ThumbsUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setVoiceTurns((prev) =>
                                  prev.map((item) =>
                                    item.id === turn.id
                                      ? { ...item, feedback: item.feedback === 'down' ? null : 'down' }
                                      : item
                                  )
                                )
                              }
                              className={`p-1 rounded-md transition cursor-pointer ${
                                turn.feedback === 'down' ? 'text-rose-400' : 'hover:text-white'
                              }`}
                              title="Kurang tepat"
                            >
                              <ThumbsDown className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      )
                    )}

                    {/* Live streaming transcripts while speaking/listening */}
                    {voiceInputTranscript && (
                      <div className="flex justify-end">
                        <div className="max-w-[82%] px-4 py-2.5 rounded-2xl bg-white/[0.08] border border-white/[0.05] text-[15px] text-gray-100 italic leading-relaxed">
                          {voiceInputTranscript}
                        </div>
                      </div>
                    )}

                    {voiceOutputTranscript && (
                      <div className="flex flex-col items-start max-w-[92%]">
                        <p className="text-[15px] sm:text-base leading-relaxed text-gray-100 whitespace-pre-wrap">
                          {formatPlainAiText(voiceOutputTranscript)}
                        </p>
                      </div>
                    )}

                    {voiceStatus === 'error' && (
                      <div className="flex flex-col items-center gap-2.5 pt-2 text-center">
                        <p className="text-xs text-rose-300">{voiceError || t.voiceErrorMic}</p>
                        <button
                          type="button"
                          onClick={() => startVoiceChat(language as LanguageCode, selectedGoogleVoice)}
                          className="px-4 py-2 rounded-full bg-white text-black hover:bg-gray-200 text-xs font-semibold flex items-center gap-2 cursor-pointer transition"
                        >
                          <Mic className="w-3.5 h-3.5" />
                          <span>Izinkan Mikrofon &amp; Coba Lagi</span>
                        </button>
                      </div>
                    )}

                    <div ref={voiceTranscriptEndRef} />
                  </div>
                )}

                {/* Bottom Control Pill Bar */}
                <div className="shrink-0 pt-3 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
                  <div className="flex items-center gap-3 px-5 sm:px-6 py-2.5 sm:py-3 rounded-full border border-white/15 bg-black/50 backdrop-blur-xl shadow-2xl">
                    <button
                      type="button"
                      onClick={toggleVoiceMute}
                      className="p-2 text-white hover:text-gray-300 cursor-pointer transition"
                      title={isVoiceMuted ? t.voiceUnmuteBtn : t.voiceMuteBtn}
                    >
                      {isVoiceMuted ? <MicOff className="w-5 h-5 text-rose-400" /> : <Mic className="w-5 h-5" />}
                    </button>
                    <div className="w-px h-5 bg-white/20" />
                    <button
                      type="button"
                      onClick={() => {
                        const voices = ['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir'] as const;
                        const nextIdx = (voices.indexOf(selectedGoogleVoice) + 1) % voices.length;
                        const nextVoice = voices[nextIdx];
                        setSelectedGoogleVoice(nextVoice);
                        try {
                          localStorage.setItem('nusa_google_voice', nextVoice);
                        } catch {
                          // ignore
                        }
                        startVoiceChat(language as LanguageCode, nextVoice);
                      }}
                      className="flex items-center gap-1.5 text-xs font-medium text-gray-300 hover:text-white cursor-pointer transition"
                      title="Ganti Suara Google Live"
                    >
                      <span>{selectedGoogleVoice}</span>
                      <ChevronDown className="w-3.5 h-3.5 opacity-75" />
                    </button>
                    <div className="w-px h-5 bg-white/20" />
                    <button
                      type="button"
                      onClick={() => stopVoiceChat(false)}
                      className="p-1.5 rounded-full bg-white text-black hover:bg-gray-200 cursor-pointer transition"
                      title={t.closeBtn}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
}
