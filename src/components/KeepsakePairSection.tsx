import { useEffect, useState } from 'react';
import { Expand, Heart, ImagePlus, MailOpen, Pencil, X } from 'lucide-react';
import {
  UsagiCheeringFace,
  UsagiEarsPeek,
  UsagiPuddingIcon,
  UsagiStarIcon,
} from './UsagiMotifs.tsx';
import { resolveAssetUrl } from '../utils/duration.ts';

interface KeepsakePairSectionProps {
  photoUrl: string;
  photoCaption: string;
  photoDate: string;
  coupleNames: string;
  letterGreeting: string;
  letterBody: string;
  letterClosing: string;
  letterSignature: string;
  editable: boolean;
  onOpenEditor: () => void;
}

export function KeepsakePairSection({
  photoUrl,
  photoCaption,
  photoDate,
  coupleNames,
  letterGreeting,
  letterBody,
  letterClosing,
  letterSignature,
  editable,
  onOpenEditor,
}: KeepsakePairSectionProps) {
  const [imageError, setImageError] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [folded, setFolded] = useState(true);

  useEffect(() => {
    setImageError(false);
  }, [photoUrl]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen]);

  const paragraphs = letterBody
    .replace(/<br\s*\/?>\s*/gi, '\n')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section
      aria-label="Our polaroid photo and love letter"
      className="py-16 sm:py-20 border-t border-[#E8D9BC]"
    >
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#765D52]">
            Our Keepsake <span aria-hidden="true">·</span> {coupleNames}
          </p>
          <h2
            id="our-keepsake"
            className="mt-2 scroll-mt-8 font-[var(--font-display)] text-3xl font-semibold tracking-tight text-[#3D2B24] text-balance sm:text-4xl"
          >
            A snapshot of us, paired with a letter for you.
          </h2>
        </div>

        {editable && (
          <button
            type="button"
            onClick={onOpenEditor}
            className="inline-flex items-center gap-2 rounded-xl border border-[#EDC8D4] bg-[#FDEBF0] px-4 py-2 text-sm font-semibold text-[#3D2B24] transition-colors duration-150 hover:bg-[#FAD7E2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16] whitespace-nowrap shrink-0"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            <span>Edit Photo &amp; Letter</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-10">
        {/* Left: Polaroid-style Photo Frame */}
        <div id="our-photo" className="lg:col-span-5">
          <div className="relative pt-8">
            <UsagiEarsPeek className="pointer-events-none absolute top-0 left-1/2 z-10 h-14 w-28 -translate-x-1/2" />

            <div className="relative rounded-2xl border-2 border-[#EDC8D4] bg-[#FFFDF7] p-4 pb-6 shadow-sm sm:p-5 sm:pb-7">
              <div
                aria-hidden="true"
                className="washi-tape pointer-events-none absolute -top-3 left-6 h-5 w-20 -rotate-3 rounded-sm border border-[#E8D9BC]/80"
              />
              <div
                aria-hidden="true"
                className="washi-tape pointer-events-none absolute -top-3 right-6 h-5 w-20 rotate-3 rounded-sm border border-[#EDC8D4]/80"
              />

              {!imageError ? (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="group relative block w-full overflow-hidden rounded-lg border border-[#E8D9BC] bg-[#FFF8E1] text-left transition-transform duration-200 ease-out hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16]"
                  aria-label="Open enlarged view of our photo"
                >
                  <img
                    src={resolveAssetUrl(photoUrl)}
                    alt={`${coupleNames} together`}
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="aspect-[4/4] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                  <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-lg border border-[#EDC8D4] bg-[#FFFDF7]/95 px-3 py-1.5 text-xs font-medium text-[#3D2B24] shadow-xs transition-opacity duration-200 group-hover:opacity-100 sm:opacity-90">
                    <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="whitespace-nowrap">View photo</span>
                  </span>
                </button>
              ) : (
                <div className="flex aspect-[4/4] w-full flex-col items-center justify-center rounded-lg border border-[#E8D9BC] bg-[#FDEBF0]/50 p-8 text-center">
                  <UsagiCheeringFace className="h-24 w-24" />
                  <p className="mt-3 font-[var(--font-display)] text-lg font-medium text-[#3D2B24]">
                    {coupleNames}
                  </p>
                  <p className="mt-1 text-sm text-[#765D52]">
                    {photoCaption || 'Our favorite snapshot together'}
                  </p>
                </div>
              )}

              {/* Polaroid bottom chin */}
              <div className="mt-5 px-1">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-[var(--font-display)] text-lg font-medium leading-snug text-[#3D2B24]">
                      {photoCaption}
                    </p>
                    <p className="mt-1 text-xs text-[#765D52]">
                      {coupleNames} <span aria-hidden="true">·</span> {photoDate}
                    </p>
                  </div>
                  <UsagiStarIcon className="h-7 w-7 shrink-0" />
                </div>

                {editable && (
                  <button
                    type="button"
                    onClick={onOpenEditor}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[#E8D9BC] bg-[#FFF8E1] px-3.5 py-2 text-xs font-semibold text-[#3D2B24] transition-colors hover:bg-[#FEF0B8] whitespace-nowrap"
                  >
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload Our Photo</span>
                  </button>
                )}
              </div>

              {/* Little Usagi corner motif along bottom border */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 -bottom-4 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#EDC8D4] bg-[#FDEBF0]"
              >
                <UsagiCheeringFace className="h-9 w-9" />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Cute Usagi-Decorated Love Letter Container */}
        <div id="love-letter" className="lg:col-span-7 lg:pt-8">
          <div className="relative rounded-2xl border-2 border-[#EDC8D4] bg-[#FFF8E1] p-6 shadow-sm sm:p-10">
            {/* Little Usagi & pink decorative border corners */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-4 -left-3 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#EDC8D4] bg-[#FDEBF0]"
            >
              <UsagiPuddingIcon className="h-7 w-7" />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3 left-8 flex items-center gap-1 rounded-full border border-[#EDC8D4] bg-[#FDEBF0] px-2.5 py-1"
            >
              <Heart className="h-3.5 w-3.5 fill-[#EC7094] text-[#4A3428]" />
              <Heart className="h-3 w-3 fill-[#F5C242] text-[#4A3428]" />
            </div>

            {folded ? (
              <div className="py-10 text-center">
                <img
                  src={resolveAssetUrl('/src/assets/images/usagi_wax_seal_1797327740999.jpg')}
                  alt="Usagi postage stamp seal"
                  referrerPolicy="no-referrer"
                  className="mx-auto h-24 w-24 rounded-xl border-2 border-[#EDC8D4] object-cover"
                />
                <p className="mt-5 font-[var(--font-display)] text-2xl font-medium text-[#3D2B24]">
                  For my pookie
                </p>
                <p className="mt-2 text-sm text-[#765D52]">
                  Sealed with butter-yellow sunshine and soft pink blush.
                </p>
                <button
                  type="button"
                  onClick={() => setFolded(false)}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F5C242] px-6 py-2.5 text-sm font-semibold text-[#3D2B24] transition-colors duration-150 hover:bg-[#EBB32B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16] whitespace-nowrap"
                >
                  <Heart className="h-4 w-4 fill-[#EC7094] text-[#4A3428]" aria-hidden="true" />
                  <span>Open Letter</span>
                </button>
              </div>
            ) : (
              <article>
                <div className="flex items-start justify-between gap-6 border-b border-[#EDC8D4] pb-5">
                  <div>
                    <p className="text-xs font-medium text-[#765D52]">
                      Love Letter <span aria-hidden="true">·</span> Wednesday, December 16, 2026 (Sydney, AEDT)
                    </p>
                    <p className="mt-1 font-[var(--font-display)] text-2xl font-medium italic text-[#3D2B24]">
                      {letterGreeting}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => setFolded(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#EDC8D4] bg-[#FFFDF7] px-3 py-1.5 text-xs font-medium text-[#3D2B24] transition-colors hover:bg-[#FDEBF0] whitespace-nowrap"
                    >
                      <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Fold</span>
                    </button>
                    <img
                      src={resolveAssetUrl('/src/assets/images/usagi_wax_seal_1797327740999.jpg')}
                      alt="Usagi postage stamp"
                      referrerPolicy="no-referrer"
                      className="h-16 w-16 rotate-2 rounded-lg border-2 border-[#EDC8D4] object-cover sm:h-20 sm:w-20"
                    />
                  </div>
                </div>

                <div className="stationery-lines mt-6 space-y-5 max-w-[65ch]">
                  {paragraphs.length > 0 ? (
                    paragraphs.map((paragraph, index) => (
                      <p
                        key={index}
                        className="whitespace-pre-line font-[var(--font-display)] text-lg leading-8 text-[#3D2B24]"
                      >
                        {paragraph}
                      </p>
                    ))
                  ) : (
                    <p className="font-[var(--font-display)] text-lg leading-8 text-[#765D52] italic">
                      Write your love letter in the editor here before publishing.
                    </p>
                  )}
                </div>

                <div className="mt-9 flex flex-wrap items-end justify-between gap-4 border-t border-[#EDC8D4] pt-6">
                  <div>
                    <p className="font-[var(--font-display)] text-lg italic text-[#765D52]">
                      {letterClosing}
                    </p>
                    <p className="mt-1 font-[var(--font-display)] text-2xl font-semibold text-[#3D2B24]">
                      {letterSignature}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-xs font-medium text-[#765D52]">
                    <UsagiStarIcon className="h-5 w-5 shrink-0" />
                    <span>Written just for you</span>
                  </div>
                </div>
              </article>
            )}
          </div>
        </div>
      </div>

      {lightboxOpen && !imageError && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Couple photo enlarged view"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#3D2B24]/80 p-4 backdrop-blur-xs"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-3xl rounded-2xl border-2 border-[#EDC8D4] bg-[#FFFDF7] p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-4">
              <div className="text-sm text-[#765D52]">
                <span className="font-medium text-[#3D2B24]">{coupleNames}</span>
                <span aria-hidden="true"> · </span>
                <span>{photoDate}</span>
              </div>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Close photo view"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#EDC8D4] bg-[#FDEBF0] text-[#3D2B24] transition-colors hover:bg-[#FAD7E2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <img
              src={resolveAssetUrl(photoUrl)}
              alt={`${coupleNames} together`}
              referrerPolicy="no-referrer"
              className="max-h-[72vh] w-full rounded-xl bg-[#FFF8E1] object-contain"
            />
            {photoCaption && (
              <p className="mt-3 text-center font-[var(--font-display)] text-base text-[#3D2B24]">
                {photoCaption}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
