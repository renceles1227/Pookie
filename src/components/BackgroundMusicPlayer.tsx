import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { resolveAssetUrl } from '../utils/duration.ts';

const FALLBACK_BGM_PATH =
  '/assets/aistudio/_Romanji__Hitorigotsu_by_Hachiware__Chiikawa__-_Full_lyrics___English___Vietnamese_Translation_893b8745.mp3';
const VOLUME_STORAGE_KEY = 'pookie-bgm-volume';

interface BackgroundMusicPlayerProps {
  src?: string;
  title?: string;
  defaultVolume?: number;
}

function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return 0.35;
  return Math.min(1, Math.max(0, value));
}

export function BackgroundMusicPlayer({
  src,
  title = 'Hitorigotsu',
  defaultVolume = 0.35,
}: BackgroundMusicPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const unlockedRef = useRef(false);
  const volumeRef = useRef<number>(0.35);

  const [volume, setVolume] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem(VOLUME_STORAGE_KEY);
      if (saved !== null) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed)) {
          return clampVolume(parsed);
        }
      }
    } catch {
      // Ignore storage access errors
    }
    return clampVolume(defaultVolume);
  });

  volumeRef.current = volume;
  const lastNonZeroVolumeRef = useRef<number>(
    volume > 0 ? volume : clampVolume(defaultVolume) || 0.35,
  );
  const resolvedSrc = resolveAssetUrl(src || FALLBACK_BGM_PATH);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = volume === 0;
    if (volume > 0) {
      lastNonZeroVolumeRef.current = volume;
    }
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(volume));
    } catch {
      // Ignore storage write errors
    }
  }, [volume]);

  const playNow = useCallback((): Promise<boolean> => {
    const audio = audioRef.current;
    if (!audio) return Promise.resolve(false);

    const targetVolume = volumeRef.current;
    audio.volume = targetVolume;
    audio.muted = targetVolume === 0;

    if (!audio.paused) {
      unlockedRef.current = true;
      return Promise.resolve(true);
    }

    return audio
      .play()
      .then(() => {
        unlockedRef.current = true;
        return true;
      })
      .catch(() => false);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let cancelled = false;
    const gestureEvents: Array<keyof DocumentEventMap> = [
      'pointerdown',
      'mousedown',
      'touchstart',
      'touchend',
      'click',
      'keydown',
    ];

    const cleanupListeners = () => {
      for (const evt of gestureEvents) {
        document.removeEventListener(evt, handleFirstInteraction, true);
      }
    };

    function handleFirstInteraction() {
      if (cancelled || unlockedRef.current) {
        cleanupListeners();
        return;
      }
      void playNow().then((started) => {
        if (started && !cancelled) {
          cleanupListeners();
        }
      });
    }

    // Attempt immediate autoplay on mount for browsers that permit it
    void playNow().then((started) => {
      if (started && !cancelled) {
        cleanupListeners();
      }
    });

    for (const evt of gestureEvents) {
      document.addEventListener(evt, handleFirstInteraction, { capture: true, passive: true });
    }

    return () => {
      cancelled = true;
      cleanupListeners();
    };
  }, [resolvedSrc, playNow]);

  const toggleMute = () => {
    if (volume > 0) {
      lastNonZeroVolumeRef.current = volume;
      setVolume(0);
    } else {
      const next = lastNonZeroVolumeRef.current || 0.35;
      volumeRef.current = next;
      setVolume(next);
      void playNow();
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = clampVolume(Number(e.target.value) / 100);
    volumeRef.current = next;
    setVolume(next);
    if (next > 0) {
      void playNow();
    }
  };

  const volumePercent = Math.round(volume * 100);

  return (
    <>
      <audio
        ref={audioRef}
        src={resolvedSrc}
        loop
        preload="auto"
        playsInline
      />

      <div
        role="region"
        aria-label={`${title} background music volume`}
        className="fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-xl border border-[#EDC8D4] bg-[#FFF8E1]/95 px-3 py-2 text-xs font-semibold text-[#3D2B24] shadow-sm backdrop-blur-xs sm:right-6 sm:bottom-6"
      >
        <button
          type="button"
          onClick={toggleMute}
          aria-label={volume === 0 ? `Unmute ${title}` : `Mute ${title}`}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#5C4338] transition-colors hover:bg-[#FDEBF0] hover:text-[#3D2B24] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16]"
        >
          {volume === 0 ? (
            <VolumeX className="h-4 w-4 text-[#C24163]" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4 text-[#EC7094]" aria-hidden="true" />
          )}
        </button>

        <input
          type="range"
          min={0}
          max={100}
          value={volumePercent}
          onChange={handleVolumeChange}
          aria-label={`${title} volume`}
          className="h-1.5 w-20 cursor-pointer accent-[#EC7094] sm:w-24"
        />
        <span className="w-8 text-right font-[var(--font-mono)] text-[11px] font-medium text-[#765D52] tabular-nums">
          {volumePercent}%
        </span>
      </div>
    </>
  );
}
