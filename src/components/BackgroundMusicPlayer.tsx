import { useEffect, useRef, useState } from 'react';
import { Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';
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
  const playerRef = useRef<HTMLDivElement | null>(null);
  const userPausedRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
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
  const lastNonZeroVolumeRef = useRef<number>(volume > 0 ? volume : clampVolume(defaultVolume) || 0.35);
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

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let cancelled = false;

    const cleanupListeners = () => {
      window.removeEventListener('pointerdown', handleFirstInteraction, true);
      window.removeEventListener('keydown', handleFirstInteraction, true);
    };

    const tryPlay = async () => {
      if (cancelled || userPausedRef.current) return;
      try {
        await audio.play();
        if (!cancelled) {
          setIsPlaying(true);
          cleanupListeners();
        }
      } catch {
        // Browser blocked autoplay before user gesture; wait for first interaction
      }
    };

    function handleFirstInteraction(e: Event) {
      if (playerRef.current && e.target instanceof Node && playerRef.current.contains(e.target)) {
        return;
      }
      void tryPlay();
    }

    void tryPlay();
    window.addEventListener('pointerdown', handleFirstInteraction, true);
    window.addEventListener('keydown', handleFirstInteraction, true);

    return () => {
      cancelled = true;
      cleanupListeners();
    };
  }, [resolvedSrc]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused) {
      userPausedRef.current = true;
      audio.pause();
      setIsPlaying(false);
      return;
    }

    userPausedRef.current = false;
    if (volume === 0) {
      setVolume(lastNonZeroVolumeRef.current || 0.35);
    }
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    if (volume > 0) {
      lastNonZeroVolumeRef.current = volume;
      setVolume(0);
    } else {
      setVolume(lastNonZeroVolumeRef.current || 0.35);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = clampVolume(Number(e.target.value) / 100);
    setVolume(next);
  };

  const volumePercent = Math.round(volume * 100);

  return (
    <>
      <audio
        ref={audioRef}
        src={resolvedSrc}
        loop
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      <div
        ref={playerRef}
        role="region"
        aria-label="Background music player"
        className="fixed right-4 bottom-4 z-40 flex items-center gap-2.5 rounded-xl border border-[#EDC8D4] bg-[#FFF8E1]/95 px-3 py-2 text-xs font-semibold text-[#3D2B24] shadow-sm backdrop-blur-xs sm:right-6 sm:bottom-6"
      >
        <button
          type="button"
          onClick={() => void togglePlay()}
          aria-pressed={isPlaying}
          aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C242] px-2.5 py-1.5 text-xs font-semibold text-[#3D2B24] transition-colors hover:bg-[#EBB32B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16] whitespace-nowrap"
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-[#3D2B24]" aria-hidden="true" />
          )}
          <Music className="h-3.5 w-3.5 text-[#3D2B24]" aria-hidden="true" />
          <span>{title}</span>
        </button>

        <div className="flex items-center gap-1.5 pl-0.5">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={volume === 0 ? 'Unmute music' : 'Mute music'}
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
            aria-label="Background music volume"
            className="h-1.5 w-20 cursor-pointer accent-[#EC7094] sm:w-24"
          />
          <span className="w-8 text-right font-[var(--font-mono)] text-[11px] font-medium text-[#765D52] tabular-nums">
            {volumePercent}%
          </span>
        </div>
      </div>
    </>
  );
}
