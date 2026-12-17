import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy } from 'lucide-react';
import { resolveAssetUrl } from '../utils/duration.ts';
import { UsagiEarsPeek, UsagiStarIcon } from './UsagiMotifs.tsx';

const TARGET_URL = 'https://renceles1227.github.io/Pookie/';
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

function paintUsagiQr(
  ctx: CanvasRenderingContext2D,
  size: number,
  usagiImg: HTMLImageElement | null,
) {
  const qr = QRCode.create(TARGET_URL, { errorCorrectionLevel: 'H' });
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

export function UsagiQrSection() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [copied, setCopied] = useState(false);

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

    paintUsagiQr(ctx, displaySize, null);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, displaySize, displaySize);
      paintUsagiQr(ctx, displaySize, img);
    };
    img.src = resolveAssetUrl(USAGI_CENTER_IMG);

    return () => {
      active = false;
    };
  }, []);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(TARGET_URL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section
      id="qr-code"
      aria-label="Usagi QR Code for our keepsake"
      className="py-16 sm:py-20 border-t border-[#E8D9BC]"
    >
      <div className="mx-auto grid max-w-4xl grid-cols-1 items-center gap-10 rounded-2xl border-2 border-[#EDC8D4] bg-[#FFF8E1] p-6 sm:p-10 md:grid-cols-12">
        <div className="flex flex-col items-center md:col-span-5">
          <div className="relative pt-7">
            <UsagiEarsPeek className="pointer-events-none absolute top-0 left-1/2 z-10 h-12 w-24 -translate-x-1/2" />
            <div className="rounded-2xl border-2 border-[#EDC8D4] bg-[#FFFDF7] p-4 shadow-xs">
              <canvas
                ref={canvasRef}
                aria-label={`QR code linking to ${TARGET_URL}`}
                className="h-[264px] w-[264px] block"
              />
            </div>
          </div>
        </div>

        <div className="md:col-span-7">
          <div className="flex items-center gap-2 text-sm font-medium text-[#765D52]">
            <UsagiStarIcon className="h-5 w-5 shrink-0" />
            <span>
              Scan &amp; Open <span aria-hidden="true">·</span> Keepsake QR
            </span>
          </div>

          <h2 className="mt-3 font-[var(--font-display)] text-3xl font-semibold tracking-tight text-[#3D2B24] text-balance">
            A little Usagi QR code.
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-[#5C4338] sm:text-base">
            Copy this link so you can come back here anytime.
          </p>

          <p className="mt-3 font-[var(--font-mono)] text-xs text-[#765D52] break-all">
            {TARGET_URL}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyUrl}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F5C242] px-5 py-2.5 text-sm font-semibold text-[#3D2B24] transition-colors duration-150 hover:bg-[#EBB32B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16] whitespace-nowrap shrink-0"
            >
              {copied ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Copy className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{copied ? 'Copied!' : 'Copy Link'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
