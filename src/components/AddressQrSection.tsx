import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, Lock, LockOpen, MapPin } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { resolveAssetUrl } from '../utils/duration.ts';
import { UsagiEarsPeek } from './UsagiMotifs.tsx';

const MAPS_URL = 'https://maps.app.goo.gl/8TiXRyRgTFDxJyx68?g_st=ic';
const FULL_ADDRESS =
  'B7 Lot 2 Diamond Street, Phase 2A, Pacita 2, San Lorenzo Ruiz, San Pedro, Laguna';
const CORNER_NOTE = "I'm in the corner lot of Diamond Street and Onyx Street.";
const USAGI_CENTER_IMG = '/assets/aistudio/usagi_dbf830f9.webp';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function isFinderModule(row: number, col: number, count: number): boolean {
  const inTopLeft = row < 7 && col < 7;
  const inTopRight = row < 7 && col >= count - 7;
  const inBottomLeft = row >= count - 7 && col < 7;
  return inTopLeft || inTopRight || inBottomLeft;
}

function isFinderCenter(row: number, col: number, count: number): boolean {
  const inTopLeft = row >= 2 && row <= 4 && col >= 2 && col <= 4;
  const inTopRight = row >= 2 && row <= 4 && col >= count - 5 && col <= count - 3;
  const inBottomLeft = row >= count - 5 && row <= count - 3 && col >= 2 && col <= 4;
  return inTopLeft || inTopRight || inBottomLeft;
}

function paintLocationQr(
  ctx: CanvasRenderingContext2D,
  size: number,
  usagiImg: HTMLImageElement | null,
) {
  const qr = QRCode.create(MAPS_URL, { errorCorrectionLevel: 'H' });
  const count = qr.modules.size;
  const data = qr.modules.data;

  const quietModules = 2;
  const totalModules = count + quietModules * 2;
  const cell = size / totalModules;
  const offset = quietModules * cell;

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 0, 0, size, size, size * 0.06);
  ctx.fill();

  const centerClearRadius = count * 0.135;
  const centerIdx = (count - 1) / 2;

  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      const idx = r * count + c;
      if (!data[idx]) continue;

      const dx = Math.abs(c - centerIdx);
      const dy = Math.abs(r - centerIdx);
      if (usagiImg && dx < centerClearRadius && dy < centerClearRadius) {
        continue;
      }

      const x = offset + c * cell;
      const y = offset + r * cell;

      if (isFinderModule(r, c, count)) {
        ctx.fillStyle = isFinderCenter(r, c, count) ? '#D84B76' : '#3D2B24';
        drawRoundedRect(ctx, x, y, cell + 0.3, cell + 0.3, cell * 0.28);
        ctx.fill();
      } else {
        ctx.fillStyle = '#3D2B24';
        const pad = cell * 0.08;
        drawRoundedRect(ctx, x + pad, y + pad, cell - pad * 2, cell - pad * 2, cell * 0.32);
        ctx.fill();
      }
    }
  }

  if (usagiImg) {
    const badgeSize = size * 0.24;
    const badgeX = (size - badgeSize) / 2;
    const badgeY = (size - badgeSize) / 2;

    ctx.fillStyle = '#FFFDF7';
    drawRoundedRect(ctx, badgeX - 4, badgeY - 4, badgeSize + 8, badgeSize + 8, badgeSize * 0.28);
    ctx.fill();

    ctx.strokeStyle = '#EDC8D4';
    ctx.lineWidth = Math.max(2, size * 0.008);
    ctx.stroke();

    const imgPad = badgeSize * 0.08;
    ctx.drawImage(
      usagiImg,
      badgeX + imgPad,
      badgeY + imgPad,
      badgeSize - imgPad * 2,
      badgeSize - imgPad * 2,
    );
  }
}

function LocationQrCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let active = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const displaySize = 264;
    canvas.width = displaySize * dpr;
    canvas.height = displaySize * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    paintLocationQr(ctx, displaySize, null);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, displaySize, displaySize);
      paintLocationQr(ctx, displaySize, img);
    };
    img.src = resolveAssetUrl(USAGI_CENTER_IMG);

    return () => {
      active = false;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-label="QR code opening the pinned Google Maps location"
      className="h-[264px] w-[264px] block"
    />
  );
}

export function AddressQrSection() {
  const [revealed, setRevealed] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(FULL_ADDRESS);
      setCopiedAddress(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedAddress(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      id="my-address"
      aria-label="My address and location QR code"
      className="py-16 sm:py-20 border-t border-[#E8D9BC]"
    >
      <div className="relative mx-auto max-w-4xl overflow-hidden rounded-2xl border-2 border-[#EDC8D4] bg-[#FDEBF0]/55 p-6 sm:p-10">
        <AnimatePresence mode="wait" initial={false}>
          {!revealed ? (
            <motion.div
              key="locked"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="relative flex min-h-[340px] items-center justify-center py-8 sm:min-h-[360px]"
            >
              {/* Soft blurred silhouette hint (contains no real address or QR data) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid grid-cols-1 items-center gap-10 opacity-45 blur-md select-none md:grid-cols-12"
              >
                <div className="space-y-4 md:col-span-7">
                  <div className="h-4 w-36 rounded-md bg-[#EDC8D4]" />
                  <div className="h-8 w-4/5 rounded-lg bg-[#E6BCC8]" />
                  <div className="h-4 w-3/4 rounded-md bg-[#EDC8D4]" />
                  <div className="mt-4 h-28 w-full rounded-xl bg-[#FFFDF7]" />
                  <div className="flex gap-3 pt-2">
                    <div className="h-10 w-36 rounded-xl bg-[#F5C242]/70" />
                    <div className="h-10 w-44 rounded-xl bg-[#FFFDF7]" />
                  </div>
                </div>
                <div className="hidden justify-center md:col-span-5 md:flex">
                  <div className="h-64 w-64 rounded-2xl border-2 border-[#EDC8D4] bg-[#FFFDF7] p-6">
                    <div className="grid h-full w-full grid-cols-5 grid-rows-5 gap-2.5 opacity-60">
                      <div className="col-span-2 row-span-2 rounded-md bg-[#765D52]/50" />
                      <div className="rounded-sm bg-[#765D52]/30" />
                      <div className="col-span-2 row-span-2 rounded-md bg-[#765D52]/50" />
                      <div className="rounded-sm bg-[#765D52]/30" />
                      <div className="rounded-sm bg-[#765D52]/35" />
                      <div className="rounded-sm bg-[#D84B76]/40" />
                      <div className="rounded-sm bg-[#765D52]/35" />
                      <div className="rounded-sm bg-[#765D52]/25" />
                      <div className="rounded-sm bg-[#765D52]/30" />
                      <div className="col-span-2 row-span-2 rounded-md bg-[#765D52]/50" />
                      <div className="rounded-sm bg-[#765D52]/35" />
                      <div className="rounded-sm bg-[#765D52]/30" />
                      <div className="rounded-sm bg-[#765D52]/40" />
                      <div className="rounded-sm bg-[#765D52]/30" />
                      <div className="rounded-sm bg-[#765D52]/35" />
                      <div className="rounded-sm bg-[#765D52]/25" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Centered lock cover with heading and unlock button */}
              <div className="relative z-10 mx-auto flex max-w-md flex-col items-center rounded-2xl border-2 border-[#EDC8D4] bg-[#FFFDF7]/92 px-6 py-8 text-center shadow-sm backdrop-blur-xs sm:px-10 sm:py-10">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#EDC8D4] bg-[#FDEBF0]">
                  <Lock className="h-7 w-7 text-[#D84B76]" aria-hidden="true" />
                </div>

                <h2 className="mt-5 font-[var(--font-display)] text-2xl font-semibold tracking-tight text-[#3D2B24] text-balance sm:text-3xl">
                  Okay, don&apos;t hate me anymore. Here is my address.
                </h2>

                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#F5C242] px-6 py-3 text-sm font-semibold text-[#3D2B24] transition-colors duration-150 hover:bg-[#EBB32B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16] whitespace-nowrap"
                >
                  <LockOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Unlock &amp; Reveal</span>
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="unlocked"
              initial={{ opacity: 0, y: 10, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              className="grid grid-cols-1 items-center gap-10 md:grid-cols-12"
            >
              <div className="md:col-span-7">
                <div className="flex items-center gap-2 text-sm font-medium text-[#765D52]">
                  <MapPin className="h-4 w-4 text-[#D84B76] shrink-0" aria-hidden="true" />
                  <span>
                    Location QR <span aria-hidden="true">·</span> Secret&apos;s Out
                  </span>
                </div>

                <h2 className="mt-3 font-[var(--font-display)] text-3xl font-semibold tracking-tight text-[#3D2B24] text-balance">
                  Okay, don&apos;t hate me anymore. Here is my address.
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-[#5C4338] sm:text-base">
                  No more keeping it a secret from you, pookie. Scan the QR code for the exact
                  pinned coordinates on Google Maps.
                </p>

                <div className="mt-5 rounded-xl border border-[#EDC8D4] bg-[#FFFDF7] p-4 sm:p-5">
                  <p className="text-xs font-semibold text-[#765D52]">My Address</p>
                  <p className="mt-1.5 font-[var(--font-display)] text-base font-medium leading-relaxed text-[#3D2B24] sm:text-lg">
                    {FULL_ADDRESS}
                  </p>
                  <p className="mt-3 border-t border-[#E8D9BC] pt-3 text-xs leading-relaxed text-[#5C4338] sm:text-sm">
                    <span className="font-semibold text-[#3D2B24]">Note:</span> {CORNER_NOTE}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCopyAddress}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F5C242] px-5 py-2.5 text-sm font-semibold text-[#3D2B24] transition-colors duration-150 hover:bg-[#EBB32B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16] whitespace-nowrap shrink-0"
                  >
                    {copiedAddress ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span>{copiedAddress ? 'Copied!' : 'Copy Address'}</span>
                  </button>

                  <a
                    href={MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border border-[#EDC8D4] bg-[#FFFDF7] px-4 py-2.5 text-sm font-semibold text-[#3D2B24] transition-colors duration-150 hover:bg-[#FFF8E1] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16] whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="h-4 w-4 text-[#D84B76]" aria-hidden="true" />
                    <span>Open in Google Maps</span>
                  </a>
                </div>
              </div>

              <div className="flex flex-col items-center md:col-span-5">
                <div className="relative pt-7">
                  <UsagiEarsPeek className="pointer-events-none absolute top-0 left-1/2 z-10 h-12 w-24 -translate-x-1/2" />
                  <div className="rounded-2xl border-2 border-[#EDC8D4] bg-[#FFFDF7] p-4 shadow-xs">
                    <LocationQrCanvas />
                  </div>
                </div>
                <p className="mt-3 text-center text-xs text-[#765D52]">
                  Scan to open pinned location
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
