import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft, ArrowRight, Check, Search, Sparkles, MessageSquare,
  Briefcase, GraduationCap, Lightbulb, Code2, Coffee, Shield,
  Compass, Clock, FileText, List, Table, Layers, ChevronRight
} from 'lucide-react';

const NUSA_LOGO = `${import.meta.env.BASE_URL}assets/aistudio/Gemini_Generated_Image_gkkgfpgkkgfpgkkg-removebg-preview_ba72d517.png`;

export interface NusaUserPersona {
  nickname: string;
  primaryGoal: string;
  vibe: string;
  language: string;
  interests: string[];
  depth: string;
  role: string;
  outputFormat: string;
  activeTime: string;
  completedAt?: string;
}

export interface NusaOnboardingScreenProps {
  initialName?: string;
  onComplete: (persona: NusaUserPersona, initialPrompt?: string) => void;
  onSkip?: () => void;
}

const WORLD_LANGUAGES = [
  'Bahasa Indonesia',
  'English (US/UK)',
  'Basa Jawa',
  'Basa Sunda',
  'Bahasa Minangkabau',
  'Bahasa Bali',
  'Bahasa Batak',
  'Bahasa Bugis',
  'Bahasa Banjar',
  'Español (Spanyol)',
  '日本語 (Jepang)',
  'العربية (Arab)',
  '한국어 (Korea)',
  'Deutsch (Jerman)',
  'Français (Prancis)',
  '中文 (Mandarin)',
  'Русский (Rusia)',
  'Português (Portugis)',
  'Italiano (Italia)',
  'Nederlands (Belanda)',
  'Türkçe (Turki)',
  'Tiếng Việt (Vietnam)',
  'ไทย (Thai)',
  'हिन्दी (Hindi)',
  'বাংলা (Bengali)',
  'Polski (Polandia)',
  'Svenska (Swedia)',
  'Українська (Ukraina)',
  'Ελληνικά (Yunani)',
  'עברית (Ibrani)',
  'Dansk (Denmark)',
  'Suomi (Finlandia)',
  'Norsk (Norwegia)',
  'Čeština (Ceko)',
  'Magyar (Hungaria)',
  'Română (Rumania)',
  'Tagalog (Filipina)',
  'Bahasa Melayu',
  'اردو (Urdu)',
  'فارسی (Persia/Farsi)',
  'Kiswahili (Swahili)',
  'Afrikaans',
  'Shqip (Albania)',
  'Հայերեն (Armenia)',
  'Azərbaycan (Azerbaijan)',
  'Euskara (Basque)',
  'Беларуская (Belarusia)',
  'Bosanski (Bosnia)',
  'Български (Bulgaria)',
  'Català (Katalan)',
  'Hrvatski (Kroasia)',
  'Eesti (Estonia)',
  'Galego (Galisia)',
  'ქართული (Georgia)',
  'ગુજરાતી (Gujarati)',
  'Kreyòl Ayisyen (Haiti)',
  'Hausa',
  'Íslenska (Islandia)',
  'Gaeilge (Irlandia)',
  'ಕನ್ನಡ (Kannada)',
  'Қазақша (Kazakh)',
  'ភាសាខ្មែរ (Khmer)',
  'Kurdî (Kurdi)',
  'Кыргызча (Kyrgyz)',
  'Lao (Laos)',
  'Latviešu (Latvia)',
  'Lietuvių (Lithuania)',
  'Македонски (Makedonia)',
  'മലയാളം (Malayalam)',
  'Malti (Malta)',
  'मराठी (Marathi)',
  'Монгол (Mongolia)',
  'မြန်မာ (Burma/Myanmar)',
  'नेपाली (Nepali)',
  'Pashto',
  'ਪੰਜਾਬੀ (Punjabi)',
  'Српски (Serbia)',
  'Slovenčina (Slowakia)',
  'Slovenščina (Slovenia)',
  'Somali',
  'தமிழ் (Tamil)',
  'తెలుగు (Telugu)',
  'O‘zbek (Uzbek)',
  'Cymraeg (Wales)',
  'Yorùbá',
  'Zulu',
  'Xhosa',
  'Latina (Latin)',
  'Esperanto',
  'Amharic (Etiopia)',
  'Tibetan',
  'Sinhala (Sri Lanka)',
  'Māori'
];

export const NusaOnboardingScreen: React.FC<NusaOnboardingScreenProps> = ({
  initialName = '',
  onComplete,
  onSkip,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Form state for all 10 steps
  const [nickname, setNickname] = useState(initialName || '');
  const [primaryGoal, setPrimaryGoal] = useState<string>('Kerja/Produktivitas');
  const [vibe, setVibe] = useState<string>('Santai & Gaul kayak temen');
  const [language, setLanguage] = useState<string>('Bahasa Indonesia');
  const [langSearch, setLangSearch] = useState<string>('');
  const [interests, setInterests] = useState<string[]>(['Teknologi', 'Bisnis']);
  const [depth, setDepth] = useState<string>('Standar');
  const [role, setRole] = useState<string>('Asisten Pribadi');
  const [outputFormat, setOutputFormat] = useState<string>('Paragraf cerita');
  const [activeTime, setActiveTime] = useState<string>('Malam');

  // Filtered languages for Step 4
  const filteredLanguages = useMemo(() => {
    if (!langSearch.trim()) return WORLD_LANGUAGES;
    const q = langSearch.toLowerCase();
    return WORLD_LANGUAGES.filter((l) => l.toLowerCase().includes(q));
  }, [langSearch]);

  // Tailored quick prompts for Step 10
  const tailoredQuickPrompts = useMemo(() => {
    const list: Array<{ title: string; prompt: string }> = [];

    const candidateMap: Record<string, Array<{ title: string; prompt: string }>> = {
      Teknologi: [
        {
          title: 'Tren AI & Inovasi 2026',
          prompt: 'Jelaskan tren perkembangan kecerdasan buatan dan teknologi mutakhir paling penting di tahun 2026.',
        },
        {
          title: 'Rekomendasi Tech Stack Modern',
          prompt: 'Rekomendasikan arsitektur tech stack modern terbaik untuk membangun aplikasi berskala tinggi.',
        },
      ],
      Bisnis: [
        {
          title: 'Validasi Ide Bisnis Baru',
          prompt: 'Bantu aku menyusun langkah-langkah praktis untuk memvalidasi ide bisnis baru dengan modal minim.',
        },
        {
          title: 'Strategi Marketing Digital',
          prompt: 'Buatkan konsep kampanye pemasaran digital organik yang efektif untuk menjangkau audiens tertarget.',
        },
      ],
      'Desain/Kreatif': [
        {
          title: 'Konsep Visual & Branding Modern',
          prompt: 'Bantu buatkan konsep visual branding modern yang clean, futuristik, dan memiliki identitas kuat.',
        },
        {
          title: 'Ide Konten Kreatif Mingguan',
          prompt: 'Susun kalender ide konten kreatif selama 7 hari ke depan untuk meningkatkan engagement.',
        },
      ],
      Pendidikan: [
        {
          title: 'Rangkuman Konsep Kompleks',
          prompt: 'Jelaskan konsep sains atau matematika yang rumit menggunakan perumpamaan sehari-hari yang mudah dipahami.',
        },
        {
          title: 'Rencana Belajar 4 Minggu',
          prompt: 'Susun rencana belajar terstruktur selama 4 minggu untuk mendalami keahlian baru secara konsisten.',
        },
      ],
      'Game/Hiburan': [
        {
          title: 'Rekomendasi Game & Alur Cerita',
          prompt: 'Rekomendasikan game dengan visual memukau dan narasi mendalam yang sangat layak dimainkan.',
        },
        {
          title: 'Analisis Tren Industri Game',
          prompt: 'Bagaimana tren perkembangan video game dan esports saat ini serta peluang kreatif di dalamnya?',
        },
      ],
      'Otomotif/Hobi': [
        {
          title: 'Tips Perawatan Kendaraan',
          prompt: 'Berikan panduan perawatan rutin mesin kendaraan agar performa tetap prima dan konsumsi bahan bakar efisien.',
        },
        {
          title: 'Inspirasi Hobi Baru',
          prompt: 'Rekomendasikan hobi produktif yang menyenangkan untuk mengasah fokus dan kreativitas di waktu luang.',
        },
      ],
    };

    // Gather from selected interests
    interests.forEach((item) => {
      if (candidateMap[item]) {
        candidateMap[item].forEach((p) => {
          if (list.length < 3 && !list.some((existing) => existing.title === p.title)) {
            list.push(p);
          }
        });
      }
    });

    // Fallbacks if fewer than 3
    const fallbacks = [
      {
        title: 'Mulai Percakapan Bebas',
        prompt: `Halo Nusa! Namaku ${nickname || 'teman baru'}. Ceritakan apa saja kelebihanmu dan bagaimana kamu bisa membantuku hari ini.`,
      },
      {
        title: 'Brainstorming Ide Segar',
        prompt: 'Bantu aku brainstorming ide menarik untuk proyek baru yang bermanfaat dan relevan.',
      },
      {
        title: 'Tips Produktivitas Harian',
        prompt: 'Berikan 3 kebiasaan harian sederhana yang bisa meningkatkan fokus dan ketajaman berpikir secara nyata.',
      },
    ];

    for (const fb of fallbacks) {
      if (list.length >= 3) break;
      if (!list.some((ex) => ex.title === fb.title)) {
        list.push(fb);
      }
    }

    return list.slice(0, 3);
  }, [interests, nickname]);

  const toggleInterest = (val: string) => {
    setInterests((prev) =>
      prev.includes(val) ? (prev.length > 1 ? prev.filter((i) => i !== val) : prev) : [...prev, val]
    );
  };

  const handleNext = () => {
    if (currentStep < 10) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const constructPersona = (): NusaUserPersona => ({
    nickname: nickname.trim() || initialName || 'Sahabat Nusa',
    primaryGoal,
    vibe,
    language,
    interests,
    depth,
    role,
    outputFormat,
    activeTime,
    completedAt: new Date().toISOString(),
  });

  const handleFinishWithPrompt = (promptText?: string) => {
    const persona = constructPersona();
    onComplete(persona, promptText);
  };

  return (
    <div className="fixed inset-0 z-50 min-h-[100dvh] w-full bg-[#0d0e12] text-gray-100 flex flex-col items-center justify-between overflow-y-auto select-none p-4 sm:p-6 md:p-8">
      {/* Background ambient lighting */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(99, 102, 241, 0.16) 0%, rgba(20, 184, 166, 0.10) 35%, transparent 70%), linear-gradient(180deg, #0b0c10 0%, #11131a 50%, #0d0e12 100%)',
        }}
      />
      <div
        className="fixed inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(115deg, rgba(255,255,255,0.03) 0%, transparent 40%, rgba(255,255,255,0.02) 41%, transparent 80%)',
        }}
      />

      {/* Top Bar with Step Counter & Progress Bar */}
      <div className="relative z-10 w-full max-w-2xl mx-auto flex flex-col gap-2.5 pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src={NUSA_LOGO} alt="Nusa AI" className="w-7 h-7 object-contain" />
            <span className="text-xs font-bold uppercase tracking-wider text-white/90">NUSA AI</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-indigo-400">
              Langkah {currentStep} dari 10
            </span>
            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="text-xs text-gray-400 hover:text-white px-2.5 py-1 rounded-md hover:bg-white/[0.05] transition cursor-pointer"
              >
                Lewati
              </button>
            )}
          </div>
        </div>

        {/* Continuous Progress Bar */}
        <div className="w-full h-1.5 bg-white/[0.08] rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-teal-400 via-indigo-500 to-purple-500 rounded-full"
            initial={false}
            animate={{ width: `${(currentStep / 10) * 100}%` }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Main Step Container */}
      <div className="relative z-10 w-full max-w-2xl mx-auto my-auto py-6 sm:py-8 flex flex-col">
        <AnimatePresence mode="wait">
          {/* ================= STEP 1: Sapaan & Nama Panggilan ================= */}
          {currentStep === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-400 mb-2">
                Step 1 · Sapaan & Nama Panggilan
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Halo! Kenalan dulu yuk, Nusa enaknya manggil kamu siapa?
              </h2>
              <p className="text-sm text-gray-400 mt-2">
                Nusa akan menggunakan nama ini untuk menyapa dan berinteraksi secara personal denganmu.
              </p>

              <div className="mt-8">
                <input
                  type="text"
                  autoFocus
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && nickname.trim()) {
                      handleNext();
                    }
                  }}
                  placeholder="Ketik nama panggilanmu (contoh: Alex, Budi, Maya)..."
                  className="w-full px-5 py-4 rounded-xl bg-white/[0.05] border border-white/15 focus:border-indigo-400 focus:bg-white/[0.08] text-white text-lg placeholder-gray-500 focus:outline-none transition shadow-inner"
                />
              </div>
            </motion.div>
          )}

          {/* ================= STEP 2: Tujuan Utama Pakai Nusa AI ================= */}
          {currentStep === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-400 mb-2">
                Step 2 · Tujuan Utama Pakai Nusa AI
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Lagi butuh bantuan buat apa nih?
              </h2>
              <p className="text-sm text-gray-400 mt-2">
                Pilih fokus utama agar Nusa dapat mengoptimalkan kecerdasan dan gaya solusinya untukmu.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
                {[
                  {
                    id: 'Kerja/Produktivitas',
                    icon: Briefcase,
                    desc: 'Efisiensi pekerjaan kantor, email, analisis dokumen & laporan',
                  },
                  {
                    id: 'Tugas Kuliah/Sekolah',
                    icon: GraduationCap,
                    desc: 'Bantuan riset akademik, tugas, esai & pemahaman materi',
                  },
                  {
                    id: 'Cari Ide Konten',
                    icon: Lightbulb,
                    desc: 'Brainstorming ide media sosial, naskah video & konsep kreatif',
                  },
                  {
                    id: 'Ngobrol Santai',
                    icon: Coffee,
                    desc: 'Teman bertukar pikiran, santai, cerita & hiburan harian',
                  },
                  {
                    id: 'Coding/Teknis',
                    icon: Code2,
                    desc: 'Pemrograman, debugging, arsitektur software & scripting',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = primaryGoal === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPrimaryGoal(item.id)}
                      className={`p-4 rounded-xl border text-left transition cursor-pointer flex items-start gap-3.5 ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-500/15 text-white shadow-[0_4px_20px_rgba(99,102,241,0.25)]'
                          : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-gray-200'
                      }`}
                    >
                      <div
                        className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                          isSelected ? 'bg-indigo-500 text-white' : 'bg-white/10 text-gray-400'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-base">{item.id}</div>
                        <div className="text-xs text-gray-400 mt-1 leading-snug">{item.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ================= STEP 3: Gaya Bahasa (Vibe) AI ================= */}
          {currentStep === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-400 mb-2">
                Step 3 · Gaya Bahasa (Vibe) AI
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Kamu lebih nyaman Nusa ngobrol pakai gaya kayak gimana?
              </h2>
              <p className="text-sm text-gray-400 mt-2">
                Nusa bisa menyesuaikan nada bicara dari yang santai hingga profesional.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
                {[
                  {
                    id: 'Formal & Profesional',
                    desc: 'Sopan, terstruktur, tata bahasa rapi untuk urusan resmi & profesional',
                  },
                  {
                    id: 'Santai & Gaul kayak temen',
                    desc: 'Akrab, luwes, pakai bahasa santai layaknya sahabat bertukar pikiran',
                  },
                  {
                    id: 'Singkat to the point',
                    desc: 'Cepat, padat, langsung menjawab inti tanpa basa-basi berlebih',
                  },
                  {
                    id: 'Humoris',
                    desc: 'Ceria, hangat, dan diselingi sentuhan humor ringan yang menyegarkan',
                  },
                ].map((item) => {
                  const isSelected = vibe === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setVibe(item.id)}
                      className={`p-4 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-500/15 text-white shadow-[0_4px_20px_rgba(99,102,241,0.25)]'
                          : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-gray-200'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1.5">
                        <span className="font-semibold text-base">{item.id}</span>
                        {isSelected && <Check className="w-4 h-4 text-indigo-400" />}
                      </div>
                      <span className="text-xs text-gray-400 leading-snug">{item.desc}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ================= STEP 4: Bahasa Utama & Daerah ================= */}
          {currentStep === 4 && (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-400 mb-2">
                Step 4 · Bahasa Utama & Daerah
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Mau pakai bahasa apa sehari-hari?
              </h2>
              <p className="text-sm text-gray-400 mt-2">
                Pilih bahasa nasional, bahasa daerah Nusantara, atau cari dari 100+ bahasa dunia.
              </p>

              {/* Search bar */}
              <div className="relative mt-5">
                <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={langSearch}
                  onChange={(e) => setLangSearch(e.target.value)}
                  placeholder="Cari bahasa di seluruh dunia (contoh: Jawa, Sunda, Jepang, Spanyol)..."
                  className="w-full pl-11 pr-4 py-3 rounded-xl bg-white/[0.05] border border-white/15 focus:border-indigo-400 text-sm text-white placeholder-gray-500 focus:outline-none transition"
                />
              </div>

              {/* Language list grid */}
              <div className="max-h-[260px] overflow-y-auto mt-3 pr-1 space-y-1.5 rounded-xl border border-white/10 p-2 bg-black/30">
                {filteredLanguages.map((l) => {
                  const isSelected = language === l;
                  return (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLanguage(l)}
                      className={`w-full px-3.5 py-2.5 rounded-lg text-sm text-left transition flex items-center justify-between cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 text-white font-semibold'
                          : 'text-gray-300 hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      <span>{l}</span>
                      {isSelected && <Check className="w-4 h-4" />}
                    </button>
                  );
                })}
                {filteredLanguages.length === 0 && (
                  <div className="p-4 text-center text-xs text-gray-400">
                    Bahasa tidak ditemukan dalam daftar cepat. Ketik bahasa lain atau pilih dari daftar.
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ================= STEP 5: Bidang / Minat Utama (Multi-select) ================= */}
          {currentStep === 5 && (
            <motion.div
              key="step-5"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-400 mb-2">
                Step 5 · Bidang / Minat Utama
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Topik apa yang paling sering bakal kita obrolin?
              </h2>
              <p className="text-sm text-gray-400 mt-2">
                Bisa pilih lebih dari satu. Ini akan menentukan prompt awal dan konteks obrolanmu.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
                {[
                  { id: 'Teknologi', desc: 'AI, Gadget, Software, Internet & Inovasi masa depan' },
                  { id: 'Bisnis', desc: 'Startup, Finansial, Manajemen, Marketing & Karier' },
                  { id: 'Desain/Kreatif', desc: 'UI/UX, Seni Visual, Fotografi & Pembuatan Konten' },
                  { id: 'Pendidikan', desc: 'Sains, Matematika, Bahasa, Sejarah & Riset' },
                  { id: 'Game/Hiburan', desc: 'Video Game, Film, Musik, Budaya Pop & Esports' },
                  { id: 'Otomotif/Hobi', desc: 'Kendaraan, Modifikasi, Traveling & Aktivitas Luang' },
                ].map((item) => {
                  const isChecked = interests.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleInterest(item.id)}
                      className={`p-4 rounded-xl border text-left transition cursor-pointer flex items-start gap-3.5 ${
                        isChecked
                          ? 'border-indigo-500 bg-indigo-500/15 text-white shadow-[0_4px_20px_rgba(99,102,241,0.2)]'
                          : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-gray-200'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition ${
                          isChecked
                            ? 'bg-indigo-500 border-indigo-500 text-white'
                            : 'border-white/30 bg-white/[0.04]'
                        }`}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-base">{item.id}</div>
                        <div className="text-xs text-gray-400 mt-1 leading-snug">{item.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ================= STEP 6: Tingkat Kedalaman Jawaban ================= */}
          {currentStep === 6 && (
            <motion.div
              key="step-6"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-400 mb-2">
                Step 6 · Tingkat Kedalaman Jawaban
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Kalau Nusa ngejelasin sesuatu, sukanya seberapa detail?
              </h2>
              <p className="text-sm text-gray-400 mt-2">
                Sesuaikan panjang dan kerincian setiap respons yang kamu terima.
              </p>

              <div className="space-y-3 mt-6">
                {[
                  {
                    id: 'Ringkas/Poin-poin aja',
                    desc: 'Langsung pada pokok bahasan, mudah dipindai cepat dalam hitungan detik.',
                  },
                  {
                    id: 'Standar',
                    desc: 'Kombinasi ideal antara kejelasan konteks, alasan, dan kesimpulan praktis.',
                  },
                  {
                    id: 'Super Detail + Contoh',
                    desc: 'Pembahasan komprehensif mendalam dilengkapi studi kasus nyata dan contoh langkah demi langkah.',
                  },
                ].map((item) => {
                  const isSelected = depth === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setDepth(item.id)}
                      className={`w-full p-4 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-500/15 text-white shadow-[0_4px_20px_rgba(99,102,241,0.25)]'
                          : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-gray-200'
                      }`}
                    >
                      <div>
                        <div className="font-semibold text-base">{item.id}</div>
                        <div className="text-xs text-gray-400 mt-1">{item.desc}</div>
                      </div>
                      {isSelected && <Check className="w-5 h-5 text-indigo-400 shrink-0 ml-3" />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ================= STEP 7: Peran (Role) Favorit AI ================= */}
          {currentStep === 7 && (
            <motion.div
              key="step-7"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-400 mb-2">
                Step 7 · Peran (Role) Favorit AI
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Pengen Nusa jadi apa buat kamu?
              </h2>
              <p className="text-sm text-gray-400 mt-2">
                Peran ini akan membentuk kepribadian dan pendekatan Nusa dalam mendampingimu.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
                {[
                  {
                    id: 'Asisten Pribadi',
                    desc: 'Membantu organisasi harian, pengingat, riset cepat, dan eksekusi tugas.',
                  },
                  {
                    id: 'Guru/Mentor',
                    desc: 'Membimbing pemahaman, mengoreksi kekeliruan, dan memicu wawasan baru.',
                  },
                  {
                    id: 'Partner Brainstorming',
                    desc: 'Teman kolaboratif penemu ide radikal, strategi segar, dan sudut pandang baru.',
                  },
                  {
                    id: 'Temen Curhat',
                    desc: 'Pendengar setia yang empatik, menghibur, dan mendukung tanpa menghakimi.',
                  },
                ].map((item) => {
                  const isSelected = role === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setRole(item.id)}
                      className={`p-4 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-500/15 text-white shadow-[0_4px_20px_rgba(99,102,241,0.25)]'
                          : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-gray-200'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="font-semibold text-base">{item.id}</span>
                        {isSelected && <Check className="w-4 h-4 text-indigo-400" />}
                      </div>
                      <span className="text-xs text-gray-400 leading-snug">{item.desc}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ================= STEP 8: Preferensi Format Output ================= */}
          {currentStep === 8 && (
            <motion.div
              key="step-8"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-400 mb-2">
                Step 8 · Preferensi Format Output
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Bentuk jawaban kayak gimana yang paling gampang kamu baca?
              </h2>
              <p className="text-sm text-gray-400 mt-2">
                Pilih format presentasi data utama yang paling nyaman untuk matamu.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
                {[
                  {
                    id: 'Paragraf cerita',
                    icon: FileText,
                    desc: 'Narasi mengalir lancar seperti percakapan membaca buku atau artikel.',
                  },
                  {
                    id: 'List/Bullet points',
                    icon: List,
                    desc: 'Poin-poin terurut rapi memudahkan memindai intisari materi.',
                  },
                  {
                    id: 'Tabel perbandingan',
                    icon: Table,
                    desc: 'Matriks kolom dan baris untuk komparasi pro/kontra atau spesifikasi.',
                  },
                  {
                    id: 'Kode/Teknis',
                    icon: Code2,
                    desc: 'Struktur kode dengan highlight sintaksis dan parameter teknis yang presisi.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const isSelected = outputFormat === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setOutputFormat(item.id)}
                      className={`p-4 rounded-xl border text-left transition cursor-pointer flex items-start gap-3.5 ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-500/15 text-white shadow-[0_4px_20px_rgba(99,102,241,0.25)]'
                          : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-gray-200'
                      }`}
                    >
                      <div
                        className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                          isSelected ? 'bg-indigo-500 text-white' : 'bg-white/10 text-gray-400'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-base">{item.id}</div>
                        <div className="text-xs text-gray-400 mt-1 leading-snug">{item.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ================= STEP 9: Zona Waktu & Kebiasaan Aktif ================= */}
          {currentStep === 9 && (
            <motion.div
              key="step-9"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-400 mb-2">
                Step 9 · Zona Waktu & Kebiasaan Aktif
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Biasanya kamu paling aktif produktif jam berapa?
              </h2>
              <p className="text-sm text-gray-400 mt-2">
                Berguna untuk salam otomatis yang hangat, seperti &quot;Semangat begadangnya!&quot; saat kamu bekerja larut malam.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
                {[
                  {
                    id: 'Pagi',
                    range: '05:00 - 11:00',
                    desc: 'Energi segar di awal hari, fokus menyusun rencana dan misi utama.',
                  },
                  {
                    id: 'Siang',
                    range: '11:00 - 17:00',
                    desc: 'Puncak jam kerja produktif, rapat, studi, dan eksekusi proyek.',
                  },
                  {
                    id: 'Malam',
                    range: '17:00 - 22:00',
                    desc: 'Waktu santai mereview hari, membaca, dan menyelesaikan tugas.',
                  },
                  {
                    id: 'Begadang/Kalong',
                    range: '22:00 - 04:00',
                    desc: 'Ketenangan malam hening untuk fokus mendalam tanpa gangguan.',
                  },
                ].map((item) => {
                  const isSelected = activeTime === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTime(item.id)}
                      className={`p-4 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-500/15 text-white shadow-[0_4px_20px_rgba(99,102,241,0.25)]'
                          : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07] text-gray-200'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full mb-1">
                        <span className="font-semibold text-base">{item.id}</span>
                        <span className="text-[11px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                          {item.range}
                        </span>
                      </div>
                      <span className="text-xs text-gray-400 leading-snug">{item.desc}</span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ================= STEP 10: Konfirmasi & Prompt Pertama (Ice Breaker) ================= */}
          {currentStep === 10 && (
            <motion.div
              key="step-10"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="flex flex-col"
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                  Step 10 · Konfirmasi & Prompt Pertama
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase">
                  Siap Meluncur
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Sip, Nusa udah siap! Mau langsung cobain tanya sesuatu sekarang?
              </h2>
              <p className="text-sm text-gray-400 mt-2">
                Berikut 3 rekomendasi pertanyaan awal yang telah disesuaikan dengan minat topik yang kamu pilih ({interests.join(', ')}):
              </p>

              {/* 3 Clickable Quick Prompt Cards */}
              <div className="space-y-3 mt-6">
                {tailoredQuickPrompts.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleFinishWithPrompt(item.prompt)}
                    className="w-full p-4 rounded-xl border border-white/15 bg-white/[0.04] hover:bg-indigo-600/20 hover:border-indigo-400/80 text-left transition duration-200 cursor-pointer flex items-center justify-between group shadow-lg shadow-black/20"
                  >
                    <div className="flex items-start gap-3.5 pr-3">
                      <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-300 group-hover:bg-indigo-500 group-hover:text-white transition shrink-0 mt-0.5">
                        <MessageSquare className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-semibold text-sm sm:text-base text-white group-hover:text-indigo-200 transition">
                          {item.title}
                        </div>
                        <div className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                          &quot;{item.prompt}&quot;
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-500 group-hover:text-white group-hover:translate-x-1 transition-transform shrink-0" />
                  </button>
                ))}
              </div>

              {/* Blank Chat Alternative */}
              <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => handleFinishWithPrompt(undefined)}
                  className="text-xs sm:text-sm font-medium text-gray-400 hover:text-white transition cursor-pointer underline-offset-4 hover:underline"
                >
                  Atau Mulai Obrolan Kosong Tanpa Prompt Awal
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Navigation Buttons */}
      <div className="relative z-10 w-full max-w-2xl mx-auto flex items-center justify-between pt-4 border-t border-white/10">
        <button
          type="button"
          onClick={handleBack}
          disabled={currentStep === 1}
          className={`py-2.5 px-5 rounded-xl border text-sm font-medium transition cursor-pointer flex items-center gap-2 ${
            currentStep === 1
              ? 'opacity-30 border-transparent text-gray-500 cursor-not-allowed'
              : 'border-white/15 text-gray-300 hover:text-white hover:bg-white/[0.06]'
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali</span>
        </button>

        {currentStep < 10 ? (
          <button
            type="button"
            onClick={handleNext}
            className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-teal-500 via-indigo-600 to-purple-600 hover:from-teal-400 hover:via-indigo-500 hover:to-purple-500 text-white font-semibold text-sm shadow-[0_4px_20px_rgba(99,102,241,0.35)] flex items-center gap-2 transition cursor-pointer active:scale-[0.98]"
          >
            <span>Lanjut</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => handleFinishWithPrompt(undefined)}
            className="py-2.5 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-[0_4px_20px_rgba(16,185,129,0.35)] flex items-center gap-2 transition cursor-pointer active:scale-[0.98]"
          >
            <span>Mulai Sekarang</span>
            <Check className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
