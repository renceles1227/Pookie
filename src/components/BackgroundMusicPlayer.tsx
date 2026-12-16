import { useCallback, useEffect, useRef, useState } from 'react';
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
  const [isPlaying, setIsPlaying] = useState(false);
  const [waitingForGesture, setWaitingForGesture] = useState(false);
  const resolvedSrc = resolveAssetUrl(src || FALLBACK_BGM_PATH);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    if (!waitingForGesture) {
      audio.muted = volume === 0;
    }
    if (volume > 0) {
      lastNonZeroVolumeRef.current = volume;
    }
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(volume));
    } catch {
      // Ignore storage write errors
    }
  }, [volume, waitingForGesture]);

  const attemptUnmutedPlay = useCallback(async (): Promise<boolean> => {
    const audio = audioRef.current;
    if (!audio || userPausedRef.current) return false;

    const targetVolume = volumeRef.current;
    audio.volume = targetVolume;
    audio.muted = targetVolume === 0;

    try {
      await audio.play();
      setIsPlaying(true);
      setWaitingForGesture(false);
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let cancelled = false;
    const gestureEvents: Array<keyof WindowEventMap> = [
      'pointerdown',
      'mousedown',
      'touchstart',
      'touchend',
      'click',
      'keydown',
    ];

    const cleanupListeners = () => {
      for (const evt of gestureEvents) {
        window.removeEventListener(evt, handleFirstInteraction, true);
      }
    };

    const startPlayback = async () => {
      if (cancelled || userPausedRef.current) return;
      const started = await attemptUnmutedPlay();
      if (cancelled) return;

      if (started) {
        cleanupListeners();
        return;
      }

      // Browser blocked unmuted autoplay before a user gesture; pre-start muted if allowed
      setWaitingForGesture(true);
      try {
        audio.muted = true;
        await audio.play();
      } catch {
        // Wait for first gesture
      }
    };

    function handleFirstInteraction(e: Event) {
      if (playerRef.current && e.target instanceof Node && playerRef.current.contains(e.target)) {
        return;
      }
      void attemptUnmutedPlay().then((started) => {
        if (started && !cancelled) {
          cleanupListeners();
        }
      });
    }

    const handleCanPlay = () => {
      if (!isPlaying && !userPausedRef.current && !waitingForGesture) {
        void startPlayback();
      }
    };

    void startPlayback();
    audio.addEventListener('canplay', handleCanPlay);
    for (const evt of gestureEvents) {
      window.addEventListener(evt, handleFirstInteraction, { capture: true, passive: true });
    }

    return () => {
      cancelled = true;
      audio.removeEventListener('canplay', handleCanPlay);
      cleanupListeners();
    };
  }, [resolvedSrc, attemptUnmutedPlay]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused && !waitingForGesture) {
      userPausedRef.current = true;
      audio.pause();
      setIsPlaying(false);
      return;
    }

    userPausedRef.current = false;
    if (volume === 0) {
      setVolume(lastNonZeroVolumeRef.current || 0.35);
      volumeRef.current = lastNonZeroVolumeRef.current || 0.35;
    }
    await attemptUnmutedPlay();
  };

  const toggleMute = () => {
    if (waitingForGesture) {
      userPausedRef.current = false;
      void attemptUnmutedPlay();
      return;
    }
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
    volumeRef.current = next;
    if (waitingForGesture && next > 0) {
      userPausedRef.current = false;
      void attemptUnmutedPlay();
    }
  };

  const volumePercent = Math.round(volume * 100);
  const activelyAudible = isPlaying && !waitingForGesture;

  return (
    <>
      <audio
        ref={audioRef}
        src={resolvedSrc}
        autoPlay
        loop
        preload="auto"
        playsInline
        onPlay={() => {
          if (!audioRef.current?.muted || volumeRef.current === 0) {
            setIsPlaying(true);
          }
        }}
        onPause={() => setIsPlaying(false)}
      />

      <div
        ref={playerRef}
        role="region"
        aria-label="Background music player"
        className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-1.5 sm:right-6 sm:bottom-6"
      >
        {waitingForGesture && (
          <button
            type="button"
            onClick={() => void togglePlay()}
            className="rounded-lg border border-[#EDC8D4] bg-[#FDEBF0]/95 px-2.5 py-1 text-[11px] font-medium text-[#3D2B24] shadow-xs backdrop-blur-xs transition-colors hover:bg-[#FAD7E2]"
          >
            Tap anywhere to hear {title}
          </button>
        )}

        <div className="flex items-center gap-2.5 rounded-xl border border-[#EDC8D4] bg-[#FFF8E1]/95 px-3 py-2 text-xs font-semibold text-[#3D2B24] shadow-sm backdrop-blur-xs">
          <button
            type="button"
            onClick={() => void togglePlay()}
            aria-pressed={activelyAudible}
            aria-label={activelyAudible ? `Pause ${title}` : `Play ${title}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5C242] px-2.5 py-1.5 text-xs font-semibold text-[#3D2B24] transition-colors hover:bg-[#EBB32B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D99B16] whitespace-nowrap"
          >
            {activelyAudible ? (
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
      </div>
    </>
  );
}
