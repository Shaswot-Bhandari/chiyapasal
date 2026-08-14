"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { morningTracks, nightTracks, rainTracks, type Track } from "@/lib/tracks";
import { trackOverrides } from "@/lib/track-overrides";

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

const TRACKS_BY_MOOD: Record<string, Track[]> = {
  morning: morningTracks,
  night: nightTracks,
  rain: rainTracks,
};

function shuffledIndices(length: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function resolveTrack(track: Track): Track {
  const override = trackOverrides[track.videoId];
  return override ? { ...track, ...override } : track;
}

const EMPTY_TRACK: Track = { id: "", videoId: "", title: "Loading...", artist: "", duration: 0 };

export function useYouTubePlayer(initialMoodId: string) {
  const playerRef = useRef<any>(null);
  const initializedRef = useRef(false);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<Track>(EMPTY_TRACK);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(70);
  const [isMuted, setIsMuted] = useState(false);

  // Load saved music volume on mount (SSR safe)
  useEffect(() => {
    try {
      const saved = localStorage.getItem("chiyapasal_music_volume");
      if (saved !== null) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 0 && parsed <= 100) {
          setVolumeState(parsed);
        }
      }
    } catch (e) {
      console.warn("Failed to read music volume from localStorage:", e);
    }
  }, []);

  const currentMoodRef = useRef(initialMoodId);
  const queueRef = useRef<number[]>(shuffledIndices(TRACKS_BY_MOOD[initialMoodId].length));
  const queuePosRef = useRef(0);

  const playIndexInQueue = useCallback(() => {
    const mood = currentMoodRef.current;
    const tracks = TRACKS_BY_MOOD[mood];
    const queue = queueRef.current;
    if (queuePosRef.current >= queue.length) {
      queueRef.current = shuffledIndices(tracks.length);
      queuePosRef.current = 0;
    }
    const trackIndex = queueRef.current[queuePosRef.current];
    const track = resolveTrack(tracks[trackIndex]);
    if (playerRef.current?.loadVideoById && track) {
      playerRef.current.loadVideoById(track.videoId);
      setCurrentTrack(track);
      setCurrentTime(0);
    }
  }, []);

  const advance = useCallback((direction: 1 | -1) => {
    queuePosRef.current += direction;
    if (queuePosRef.current < 0) queuePosRef.current = 0;
    playIndexInQueue();
  }, [playIndexInQueue]);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    function createPlayer() {
      const tracks = TRACKS_BY_MOOD[currentMoodRef.current];
      const firstIndex = queueRef.current[0];
      const firstTrack = resolveTrack(tracks[firstIndex]);

      playerRef.current = new window.YT.Player("youtube-player", {
        height: "100%",
        width: "100%",
        videoId: firstTrack.videoId,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
        },
        events: {
          onReady: (event: any) => {
            setIsReady(true);
            setCurrentTrack(firstTrack);
            event.target.setVolume(80);
            event.target.playVideo();
          },
          onStateChange: (event: any) => {
            const state = event.data;
            const playing = state === window.YT.PlayerState.PLAYING;
            setIsPlaying(playing);

            if (
              state === window.YT.PlayerState.PLAYING ||
              state === window.YT.PlayerState.CUED
            ) {
              setTimeout(() => {
                if (playerRef.current?.getDuration) {
                  const dur = playerRef.current.getDuration();
                  if (dur && dur > 0) setDuration(dur);
                }
              }, 300);
            } else if (state === window.YT.PlayerState.ENDED) {
              advance(1);
            }
          },
          onError: (event: any) => {
            console.error("YouTube player error, code:", event.data);
            advance(1);
          },
        },
      });
    }

    if (window.YT && window.YT.Player) {
      createPlayer();
    } else {
      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existingScript) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(tag);
      }
      window.onYouTubeIframeAPIReady = createPlayer;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isReady || !isPlaying) return;
    const interval = setInterval(() => {
      if (playerRef.current?.getCurrentTime) {
        const time = playerRef.current.getCurrentTime();
        if (typeof time === "number") {
          setCurrentTime(time);
        }
      }
    }, 500);
    return () => clearInterval(interval);
  }, [isReady, isPlaying]);

  const togglePlayPause = () => {
    if (!playerRef.current) return;
    if (isPlaying) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  };

  const nextTrack = () => advance(1);
  const previousTrack = () => advance(-1);

  const seekTo = (seconds: number) => {
    setCurrentTime(seconds);
    if (playerRef.current?.seekTo) {
      playerRef.current.seekTo(seconds, true);
    }
  };

  const setVolume = (v: number) => {
    setVolumeState(v);
    try {
      localStorage.setItem("chiyapasal_music_volume", v.toString());
    } catch (e) {
      console.warn("Failed to save music volume to localStorage:", e);
    }
    if (playerRef.current?.setVolume) {
      playerRef.current.setVolume(v);
    }
    if (v === 0) {
      setIsMuted(true);
      playerRef.current?.mute?.();
    } else if (isMuted) {
      setIsMuted(false);
      playerRef.current?.unMute?.();
    }
  };

  const toggleMute = () => {
    if (!playerRef.current) return;
    if (isMuted) {
      playerRef.current.unMute?.();
      setIsMuted(false);
    } else {
      playerRef.current.mute?.();
      setIsMuted(true);
    }
  };

  const loadPlaylist = (moodId: string) => {
    currentMoodRef.current = moodId;
    queueRef.current = shuffledIndices(TRACKS_BY_MOOD[moodId].length);
    queuePosRef.current = 0;
    playIndexInQueue();
    if (playerRef.current?.playVideo) {
      playerRef.current.playVideo();
    }
  };

  return {
    isReady,
    isPlaying,
    currentTrack,
    currentTime,
    duration,
    volume,
    isMuted,
    togglePlayPause,
    nextTrack,
    previousTrack,
    seekTo,
    setVolume,
    toggleMute,
    loadPlaylist,
  };
}