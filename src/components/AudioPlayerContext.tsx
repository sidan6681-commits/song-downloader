"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

interface AudioPlayerContextValue {
  activeTrackId: string | null;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  errorTrackId: string | null;
  toggleTrack: (trackId: string, fallbackDuration?: number) => void;
  seek: (trackId: string, timeSeconds: number) => void;
}

const AudioPlayerContext = createContext<AudioPlayerContextValue>({
  activeTrackId: null,
  isPlaying: false,
  isLoading: false,
  currentTime: 0,
  duration: 0,
  errorTrackId: null,
  toggleTrack: () => {},
  seek: () => {},
});

export function AudioPlayerProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [errorTrackId, setErrorTrackId] = useState<string | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "none";
    audioRef.current = audio;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onPlaying = () => {
      setIsPlaying(true);
      setIsLoading(false);
    };
    const onWaiting = () => setIsLoading(true);
    const onPause = () => {
      setIsPlaying(false);
      setIsLoading(false);
    };
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const onError = () => {
      setIsPlaying(false);
      setIsLoading(false);
      setActiveTrackId((current) => {
        if (current) setErrorTrackId(current);
        return current;
      });
    };

    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("durationchange", onDurationChange);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      audio.pause();
      audio.src = "";
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("durationchange", onDurationChange);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
    };
  }, []);

  const toggleTrack = useCallback(
    (trackId: string, fallbackDuration = 0) => {
      const audio = audioRef.current;
      if (!audio) return;

      setErrorTrackId(null);

      if (activeTrackId === trackId) {
        if (audio.paused) {
          setIsLoading(true);
          audio.play().catch(() => {
            setIsLoading(false);
            setErrorTrackId(trackId);
          });
        } else {
          audio.pause();
        }
        return;
      }

      audio.pause();
      setActiveTrackId(trackId);
      setCurrentTime(0);
      setDuration(fallbackDuration);
      setIsLoading(true);
      setIsPlaying(false);

      audio.src = `/api/stream/${encodeURIComponent(trackId)}`;
      audio.load();
      audio.play().catch(() => {
        setIsLoading(false);
        setErrorTrackId(trackId);
      });
    },
    [activeTrackId]
  );

  const seek = useCallback(
    (trackId: string, timeSeconds: number) => {
      const audio = audioRef.current;
      if (!audio || activeTrackId !== trackId) return;
      if (Number.isFinite(timeSeconds)) {
        audio.currentTime = Math.max(0, timeSeconds);
        setCurrentTime(audio.currentTime);
      }
    },
    [activeTrackId]
  );

  return (
    <AudioPlayerContext.Provider
      value={{
        activeTrackId,
        isPlaying,
        isLoading,
        currentTime,
        duration,
        errorTrackId,
        toggleTrack,
        seek,
      }}
    >
      {children}
    </AudioPlayerContext.Provider>
  );
}

export function useAudioPlayer() {
  return useContext(AudioPlayerContext);
}
