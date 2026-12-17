import { useEffect, useRef, useState } from 'react';
import { Check, Heart, ImagePlus, Pencil } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import initialKeepsake from './data/keepsake.json';
import type { KeepsakeData } from './types/keepsake.ts';
import { isEditableEnvironment, parseLocalDate, resolveAssetUrl } from './utils/duration.ts';
import { TimeTogetherStrip } from './components/TimeTogetherStrip.tsx';
import { KeepsakePairSection } from './components/KeepsakePairSection.tsx';
import { EditorDrawer } from './components/EditorDrawer.tsx';
import { UsagiQrSection } from './components/UsagiQrSection.tsx';
import { AddressQrSection } from './components/AddressQrSection.tsx';
import { BackgroundMusicPlayer } from './components/BackgroundMusicPlayer.tsx';
import {
  UsagiCheeringFace,
  UsagiPuddingIcon,
  UsagiStarIcon,
} from './components/UsagiMotifs.tsx';

/**
 * HIDDEN NOTE — Editing the start date directly in code:
 * Update `"startDate": "2026-07-13"` in `src/data/keepsake.json` (and `DEFAULT_START_DATE`
 * in `src/utils/duration.ts`) to change the anniversary date permanently.
 */

const CHEER_PHRASES = ['Yaha!', 'Una!', 'For you!', 'Forever!'];
const USAGI_POKE_QUOTES = ['Yaha! ♡', 'Una una!', 'For pookie!', 'Mwah! ♡', 'I love u!'];

interface HeroBurst {
  id: number;
  quote: string;
}

export default function App() {
  const editable = isEditableEnvironment();
  const [keepsake, setKeepsake] = useState<KeepsakeData>(initialKeepsake as KeepsakeData);
  const [editorOpen, setEditorOpen] = useState(false);
  const [heroImageError, setHeroImageError] = useState(false);
  const [heroUploading, setHeroUploading] = useState(false);
  const [heroUploadSaved, setHeroUploadSaved] = useState(false);
  const [heroUploadError, setHeroUploadError] = useState<string | null>(null);
  const heroFileInputRef = useRef<HTMLInputElement | null>(null);
  const [cheerCount, setCheerCount] = useState(0);
  const [cheerBurst, setCheerBurst] = useState<{ id: number; phrase: string } | null>(null);
  const [heroBursts, setHeroBursts] = useState<HeroBurst[]>([]);
  const heroBurstIdRef = useRef(0);

  useEffect(() => {
    if (!editable) return;
    let active = true;
    fetch('/api/keepsake')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: KeepsakeData | null) => {
        if (active && data) {
          setKeepsake(data);
        }
      })
      .catch(() => {
        // Keep bundled initial data if server is unavailable
      });
    return () => {
      active = false;
    };
  }, [editable]);

  useEffect(() => {
    setHeroImageError(false);
  }, [keepsake.heroImageUrl]);

  const handleUsagiCheer = () => {
    const next = cheerCount + 1;
    setCheerCount(next);
    setCheerBurst({
      id: next,
      phrase: CHEER_PHRASES[(next - 1) % CHEER_PHRASES.length],
    });
  };

  const handleHeroUsagiPoke = () => {
    const id = heroBurstIdRef.current + 1;
    heroBurstIdRef.current = id;
    const quote = USAGI_POKE_QUOTES[(id - 1) % USAGI_POKE_QUOTES.length];
    setHeroBursts((prev) => [...prev.slice(-3), { id, quote }]);
    window.setTimeout(() => {
      setHeroBursts((prev) => prev.filter((item) => item.id !== id));
    }, 1400);
  };

  const scrollToLetter = () => {
    const el = document.getElementById('our-keepsake');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDirectHeroFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    if (file.size > 8 * 1024 * 1024) {
      setHeroUploadError('Image must be smaller than 8 MB.');
      return;
    }

    setHeroUploadError(null);
    setHeroUploadSaved(false);
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      setHeroUploading(true);
      try {
        const res = await fetch('/api/keepsake', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...keepsake,
            heroImageDataUrl: dataUrl,
          }),
        });
        const result = await res.json();
        if (!res.ok) {
          throw new Error(result.error || 'Could not save picture.');
        }
        setKeepsake(result as KeepsakeData);
        setHeroUploadSaved(true);
        window.setTimeout(() => setHeroUploadSaved(false), 2500);
      } catch (err) {
        setHeroUploadError(err instanceof Error ? err.message : 'Could not save picture.');
      } finally {
        setHeroUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const formattedSinceDate = parseLocalDate(keepsake.startDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div id="top" className="min-h-screen bg-[#FFFDF7] text-[#3D2B24]">
      <header className="sticky top-0 z-30 border-b border-[#EDC8D4] bg-gradient-to-r from-[#FFF5D6]/95 via-[#FDEBF0]/95 to-[#FFF5D6]/95 shadow-xs backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <a
            href="#top"
            className="font-[var(--font-display)] text-xl font-bold tracking-tight text-[#3D2B24] whitespace-nowrap shrink-0"
          >
            {keepsake.brandTitle}
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C4338]"
          >
            <a
              href="#our-time"
              className="transition-colors duration-150 hover:text-[#3D2B24] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Time Together
            </a>
            <a
              href="#our-keepsake"
              className="transition-colors duration-150 hover:text-[#3D2B24] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Our Photo
            </a>
            <a
              href="#our-keepsake"
              className="transition-colors duration-150 hover:text-[#3D2B24] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Love Letter
            </a>
            <a
              href="#sweet-notes"
              className="transition-colors duration-150 hover:text-[#3D2B24] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Sweet Notes
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            {editable ? (
              <button
                type="button"
                onClick={() => setEditorOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F5C242] px-4 py-2 text-sm font-semibold text-[#3D2B24] transition-colors duration-150 hover:bg-[#EBB32B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16] whitespace-nowrap shrink-0"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                <span>Edit Keepsake</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={scrollToLetter}
                className="inline-flex items-center gap-2 rounded-xl bg-[#F5C242] px-4 py-2 text-sm font-semibold text-[#3D2B24] transition-colors duration-150 hover:bg-[#EBB32B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16] whitespace-nowrap shrink-0"
              >
                <Heart className="h-4 w-4 fill-[#EC7094] text-[#3D2B24]" aria-hidden="true" />
                <span>Read Letter</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="pt-10 pb-6 sm:pt-14">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-[#765D52]">
                {keepsake.coupleNames} <span aria-hidden="true">·</span> Together Since {formattedSinceDate}
              </p>

              <h1 className="mt-4 font-[var(--font-display)] text-4xl leading-[1.12] font-semibold tracking-tight text-[#3D2B24] text-balance sm:text-5xl">
                {keepsake.heroHeadline}
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#765D52] sm:text-lg">
                {keepsake.heroSubtitle}
              </p>

              <div className="relative mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleUsagiCheer}
                  className="inline-flex items-center gap-2.5 rounded-xl bg-[#F5C242] px-5 py-3 text-sm font-semibold text-[#3D2B24] transition-transform duration-150 active:scale-[0.98] hover:bg-[#EBB32B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16] whitespace-nowrap shrink-0"
                >
                  <Heart className="h-4 w-4 fill-[#EC7094] text-[#3D2B24]" aria-hidden="true" />
                  <span>Send a Usagi Cheer</span>
                </button>

                <AnimatePresence mode="wait">
                  {cheerBurst && (
                    <motion.div
                      key={cheerBurst.id}
                      initial={{ opacity: 0, y: 6, scale: 0.92 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.2 }}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#EDC8D4] bg-[#FDEBF0] px-3.5 py-2 text-sm font-medium text-[#3D2B24]"
                    >
                      <UsagiCheeringFace className="h-6 w-6 shrink-0" />
                      <span>
                        {cheerBurst.phrase} ({cheerCount} {cheerCount === 1 ? 'hug' : 'hugs'} sent)
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full overflow-hidden rounded-2xl border border-[#E8D9BC] bg-[#FFF8E1] p-3 sm:p-4">
                {!heroImageError ? (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={handleHeroUsagiPoke}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleHeroUsagiPoke();
                      }
                    }}
                    aria-label="Tap Chiikawa Usagi for a cute cheer"
                    className="group relative flex aspect-[4/3] w-full cursor-pointer select-none items-center justify-center overflow-hidden rounded-xl bg-white lg:h-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16]"
                  >
                    {/* Subtle twinkling stars & floating blush hearts */}
                    <motion.div
                      aria-hidden="true"
                      animate={{ y: [0, -5, 0], rotate: [-8, 8, -8], scale: [1, 1.12, 1] }}
                      transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
                      className="pointer-events-none absolute top-4 left-4 z-10"
                    >
                      <UsagiStarIcon className="h-7 w-7 opacity-85" />
                    </motion.div>

                    <motion.div
                      aria-hidden="true"
                      animate={{ y: [0, 5, 0], rotate: [8, -8, 8], scale: [1, 1.14, 1] }}
                      transition={{ duration: 4.1, repeat: Infinity, ease: 'easeInOut', delay: 0.5 }}
                      className="pointer-events-none absolute top-5 right-5 z-10"
                    >
                      <Heart className="h-5 w-5 fill-[#F8B4C4] text-[#4A3428]/70" />
                    </motion.div>

                    <motion.div
                      aria-hidden="true"
                      animate={{ y: [0, -4, 0], scale: [0.95, 1.1, 0.95] }}
                      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.9 }}
                      className="pointer-events-none absolute bottom-5 left-5 z-10"
                    >
                      <Heart className="h-4 w-4 fill-[#F5C242]/80 text-[#4A3428]/65" />
                    </motion.div>

                    {/* Gentle floating & interactive Usagi */}
                    <motion.img
                      src={resolveAssetUrl(keepsake.heroImageUrl)}
                      alt="Chiikawa Usagi holding a pink rose"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImageError(true)}
                      animate={{ y: [0, -7, 0], rotate: [-0.8, 0.8, -0.8] }}
                      transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
                      whileHover={{ scale: 1.05, rotate: -2 }}
                      whileTap={{ scale: 0.93, rotate: 2 }}
                      className="h-full w-full object-contain p-2 transition-shadow"
                    />

                    {/* Tap burst particles & speech bubble */}
                    <AnimatePresence>
                      {heroBursts.map((burst) => (
                        <motion.div
                          key={burst.id}
                          aria-hidden="true"
                          initial={{ opacity: 0, y: 12, scale: 0.7 }}
                          animate={{ opacity: [0, 1, 1, 0], y: -56, scale: [0.7, 1.06, 1] }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 1.25, ease: 'easeOut' }}
                          className="pointer-events-none absolute inset-x-0 top-10 z-20 flex flex-col items-center gap-1"
                        >
                          <div className="flex items-center gap-2">
                            <Heart className="h-4 w-4 fill-[#EC7094] text-[#4A3428]" />
                            <span className="rounded-xl border border-[#EDC8D4] bg-[#FDEBF0] px-3 py-1 font-[var(--font-display)] text-sm font-semibold text-[#3D2B24] shadow-xs">
                              {burst.quote}
                            </span>
                            <Heart className="h-4 w-4 fill-[#F5C242] text-[#4A3428]" />
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    {!editable && (
                      <span className="pointer-events-none absolute right-3 bottom-3 rounded-lg border border-[#EDC8D4]/80 bg-[#FFF8E1]/90 px-2.5 py-1 text-[11px] font-medium text-[#765D52] opacity-80 transition-opacity group-hover:opacity-100">
                        Tap Usagi ♡
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-xl bg-[#FEF0B8]/50 p-8 text-center lg:h-full">
                    <UsagiCheeringFace className="h-28 w-28" />
                    <p className="mt-3 font-[var(--font-display)] text-lg font-medium text-[#3D2B24]">
                      Sunny Usagi Picnic
                    </p>
                  </div>
                )}
                {editable && (
                  <>
                    <input
                      ref={heroFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleDirectHeroFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={heroUploading}
                      onClick={(e) => {
                        e.stopPropagation();
                        heroFileInputRef.current?.click();
                      }}
                      className="absolute right-6 bottom-6 z-20 inline-flex items-center gap-1.5 rounded-xl border border-[#E8D9BC] bg-[#FFFDF7]/95 px-3.5 py-2 text-xs font-semibold text-[#3D2B24] shadow-xs transition-colors hover:bg-[#FEF0B8] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16] whitespace-nowrap"
                    >
                      {heroUploadSaved ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {heroUploading
                          ? 'Saving...'
                          : heroUploadSaved
                            ? 'Saved!'
                            : 'Change Picture'}
                      </span>
                    </button>
                    {heroUploadError && (
                      <p className="mt-2 px-1 text-xs font-medium text-[#C24163]">
                        {heroUploadError}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          <TimeTogetherStrip startDate={keepsake.startDate} />
        </section>

        <KeepsakePairSection
          photoUrl={keepsake.photoUrl}
          photoCaption={keepsake.photoCaption}
          photoDate={keepsake.photoDate}
          coupleNames={keepsake.coupleNames}
          letterGreeting={keepsake.letterGreeting}
          letterBody={keepsake.letterBody}
          letterClosing={keepsake.letterClosing}
          letterSignature={keepsake.letterSignature}
          editable={editable}
          onOpenEditor={() => setEditorOpen(true)}
        />

        <section id="sweet-notes" className="py-16 sm:py-20 border-t border-[#E8D9BC]">
          <div className="mb-8">
            <h2 className="font-[var(--font-display)] text-3xl font-semibold tracking-tight text-[#3D2B24] text-balance sm:text-4xl">
              Three sweet notes to keep close.
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {keepsake.littleNotes.map((note, idx) => {
              return (
                <div
                  key={idx}
                  className="flex flex-col justify-between rounded-2xl border border-[#E8D9BC] bg-[#FFF8E1] p-6"
                >
                  <div>
                    {idx === 0 ? (
                      <UsagiPuddingIcon className="h-10 w-10" />
                    ) : idx === 1 ? (
                      <UsagiStarIcon className="h-10 w-10" />
                    ) : (
                      <img
                        src={resolveAssetUrl('/assets/aistudio/usagi__1__78611912.png')}
                        alt="Chiikawa Usagi"
                        referrerPolicy="no-referrer"
                        className="h-11 w-11 object-contain"
                      />
                    )}
                    <h3 className="mt-4 font-[var(--font-display)] text-lg font-semibold text-[#3D2B24]">
                      {note.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#765D52]">{note.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <AddressQrSection />

        <UsagiQrSection />
      </main>

      <footer className="border-t border-[#E8D9BC] bg-[#FFF8E1]/60 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-sm text-[#765D52] sm:px-6">
          <p>
            Made with love for {keepsake.coupleNames} <span aria-hidden="true">·</span> Since{' '}
            {formattedSinceDate}
          </p>
          <a
            href="#top"
            className="font-medium text-[#3D2B24] transition-colors hover:underline underline-offset-4 whitespace-nowrap"
          >
            Back to top
          </a>
        </div>
      </footer>

      {editable && (
        <EditorDrawer
          isOpen={editorOpen}
          data={keepsake}
          onClose={() => setEditorOpen(false)}
          onSaved={(updated) => setKeepsake(updated)}
        />
      )}

      <BackgroundMusicPlayer
        src={keepsake.bgmUrl}
        title={keepsake.bgmTitle}
        defaultVolume={keepsake.bgmVolume}
      />
    </div>
  );
}
