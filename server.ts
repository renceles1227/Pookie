import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import type { Request, Response } from 'express';
import type { KeepsakeData, LittleNote } from './src/types/keepsake.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_PATH = path.resolve(__dirname, 'src/data/keepsake.json');
const IMAGES_DIR = path.resolve(__dirname, 'src/assets/images');
const PORT = 3000;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function readKeepsakeFile(): KeepsakeData {
  const raw = fs.readFileSync(DATA_PATH, 'utf-8');
  return JSON.parse(raw) as KeepsakeData;
}

function sanitizeText(value: unknown, fallback: string, maxLength: number): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLength);
}

function sanitizeDate(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : fallback;
}

function sanitizeNotes(value: unknown, fallback: LittleNote[]): LittleNote[] {
  if (!Array.isArray(value)) return fallback;
  const cleaned = value
    .slice(0, 3)
    .map((item, idx) => {
      const fb = fallback[idx] ?? { title: 'Sweet note', detail: '' };
      if (!item || typeof item !== 'object') return fb;
      const obj = item as Record<string, unknown>;
      return {
        title: sanitizeText(obj.title, fb.title, 80) || fb.title,
        detail: sanitizeText(obj.detail, fb.detail, 220),
      };
    });
  return cleaned.length > 0 ? cleaned : fallback;
}

function isDevEditableRequest(req: Request): boolean {
  if (process.env.NODE_ENV === 'production') {
    return false;
  }
  const forwardedHost = String(req.headers['x-forwarded-host'] || '');
  const hostHeader = String(req.headers.host || '');
  const host = (forwardedHost || hostHeader).toLowerCase();
  if (!host) return true;
  if (host.startsWith('ais-pre-')) {
    return false;
  }
  return true;
}

function saveUploadedImage(dataUrl: string, prefix: string): string {
  const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('Invalid image format.');
  }
  const mime = match[1].toLowerCase();
  const ext = MIME_TO_EXT[mime];
  if (!ext) {
    throw new Error('Unsupported image type. Use JPG, PNG, WebP, or GIF.');
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.byteLength > MAX_IMAGE_BYTES) {
    throw new Error('Image must be smaller than 8 MB.');
  }

  fs.mkdirSync(IMAGES_DIR, { recursive: true });
  for (const file of fs.readdirSync(IMAGES_DIR)) {
    if (file.startsWith(prefix)) {
      try {
        fs.unlinkSync(path.join(IMAGES_DIR, file));
      } catch {
        // ignore cleanup errors
      }
    }
  }

  const filename = `${prefix}${Date.now()}.${ext}`;
  fs.writeFileSync(path.join(IMAGES_DIR, filename), buffer);
  return `/src/assets/images/${filename}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/keepsake', (_req: Request, res: Response) => {
    try {
      const data = readKeepsakeFile();
      res.json(data);
    } catch {
      res.status(500).json({ error: 'Unable to load keepsake data.' });
    }
  });

  app.post('/api/keepsake', (req: Request, res: Response) => {
    if (!isDevEditableRequest(req)) {
      res.status(403).json({ error: 'Editing is disabled on published builds.' });
      return;
    }

    try {
      const current = readKeepsakeFile();
      const body = (req.body ?? {}) as Record<string, unknown>;

      let nextHeroImageUrl = sanitizeText(body.heroImageUrl, current.heroImageUrl, 500) || current.heroImageUrl;
      if (typeof body.heroImageDataUrl === 'string' && body.heroImageDataUrl.startsWith('data:image/')) {
        try {
          nextHeroImageUrl = saveUploadedImage(body.heroImageDataUrl, 'hero_uploaded_');
        } catch (err) {
          res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid hero image.' });
          return;
        }
      }

      let nextPhotoUrl = sanitizeText(body.photoUrl, current.photoUrl, 500) || current.photoUrl;
      if (typeof body.photoDataUrl === 'string' && body.photoDataUrl.startsWith('data:image/')) {
        try {
          nextPhotoUrl = saveUploadedImage(body.photoDataUrl, 'couple_uploaded_');
        } catch (err) {
          res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid couple photo.' });
          return;
        }
      }

      const updated: KeepsakeData = {
        brandTitle: sanitizeText(body.brandTitle, current.brandTitle, 40) || current.brandTitle,
        coupleNames: sanitizeText(body.coupleNames, current.coupleNames, 80) || current.coupleNames,
        heroHeadline: sanitizeText(body.heroHeadline, current.heroHeadline, 140) || current.heroHeadline,
        heroSubtitle: sanitizeText(body.heroSubtitle, current.heroSubtitle, 320),
        heroImageUrl: nextHeroImageUrl,
        startDate: sanitizeDate(body.startDate, current.startDate),
        photoUrl: nextPhotoUrl,
        photoCaption: sanitizeText(body.photoCaption, current.photoCaption, 220),
        photoDate: sanitizeText(body.photoDate, current.photoDate, 60),
        letterGreeting: sanitizeText(body.letterGreeting, current.letterGreeting, 80),
        letterBody: sanitizeText(body.letterBody, current.letterBody, 6000),
        letterClosing: sanitizeText(body.letterClosing, current.letterClosing, 80),
        letterSignature: sanitizeText(body.letterSignature, current.letterSignature, 80),
        littleNotes: sanitizeNotes(body.littleNotes, current.littleNotes),
        bgmUrl: sanitizeText(body.bgmUrl, current.bgmUrl ?? '', 500) || current.bgmUrl,
        bgmTitle: sanitizeText(body.bgmTitle, current.bgmTitle ?? 'Hitorigotsu', 80) || current.bgmTitle,
        bgmVolume:
          typeof body.bgmVolume === 'number' && Number.isFinite(body.bgmVolume)
            ? Math.min(1, Math.max(0, body.bgmVolume))
            : current.bgmVolume ?? 0.35,
      };

      fs.writeFileSync(DATA_PATH, `${JSON.stringify(updated, null, 2)}\n`, 'utf-8');
      res.json(updated);
    } catch {
      res.status(500).json({ error: 'Failed to save keepsake changes.' });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    process.env.DISABLE_HMR = process.env.DISABLE_HMR || 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.get('/@vite/client', async (req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest(req.originalUrl);
        if (!result) {
          next();
          return;
        }
        const patchedCode = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR disabled: WebSocket transport skipped */',
        );
        res.status(200).setHeader('Content-Type', 'application/javascript; charset=utf-8').send(patchedCode);
      } catch {
        next();
      }
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
