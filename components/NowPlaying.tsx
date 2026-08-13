"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Draggable } from "gsap/Draggable";
import { SkipBack, SkipForward, Volume2, VolumeX, Minimize2, Maximize2 } from "lucide-react";
import { KettleIcon } from "@/components/KettleIcon";
import type { Track } from "@/lib/tracks";

let gsapRegistered = false;
function registerGsapOnce() {
  if (typeof window !== "undefined" && !gsapRegistered) {
    gsap.registerPlugin(Draggable);
    gsapRegistered = true;
  }
}

// Marquee component: only scrolls when text actually overflows the container
function MarqueeText({
  children,
  className,
  accent,
}: {
  children: React.ReactNode;
  className?: string;
  accent: string;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);
  const [overflows, setOverflows] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = () => setReducedMotion(mq.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    const checkOverflow = () => {
      const outer = outerRef.current;
      const inner = innerRef.current;
      if (!outer || !inner) return;

      // Compare inner text width against outer container width
      const outerWidth = outer.clientWidth;
      const innerWidth = inner.scrollWidth;
      
      setOverflows(innerWidth > outerWidth + 2);
    };

    // Double RAF to wait for font rendering & layout recalculation
    const rafId = requestAnimationFrame(() => {
      requestAnimationFrame(checkOverflow);
    });

    window.addEventListener("resize", checkOverflow);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", checkOverflow);
    };
  }, [children]);

  const shouldAnimate = overflows && !reducedMotion;
  const duration = innerRef.current
    ? Math.max(8, innerRef.current.scrollWidth / 35)
    : 10;

  return (
    <div ref={outerRef} className={`relative overflow-hidden w-full ${className ?? ""}`}>
      {shouldAnimate ? (
        <div
          className="inline-flex whitespace-nowrap"
          style={{
            animation: `marquee-scroll ${duration}s linear infinite`,
            animationDelay: "1.2s",
          }}
        >
          <span ref={innerRef} className="inline-block pr-10">
            {children}
          </span>
          <span className="inline-block pr-10" aria-hidden="true">
            {children}
          </span>
        </div>
      ) : (
        <span ref={innerRef} className="block truncate whitespace-nowrap">
          {children}
        </span>
      )}

      {shouldAnimate && (
        <style>{`
          @keyframes marquee-scroll {
            0% {
              transform: translateX(0);
            }
            100% {
              transform: translateX(-50%);
            }
          }
        `}</style>
      )}
    </div>
  );
}

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

interface NowPlayingProps {
  isPlaying: boolean;
  currentTrack: Track;
  playlistLabel: string;
  currentTime: number;
  duration: number;
  accent: string;
  volume: number;
  isMuted: boolean;
  onTogglePlayPause: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
}

export function NowPlaying({
  isPlaying,
  currentTrack,
  playlistLabel,
  currentTime,
  duration,
  accent,
  volume,
  isMuted,
  onTogglePlayPause,
  onPrevious,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
}: NowPlayingProps) {
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekValue, setSeekValue] = useState(0);
  const [seekDelta, setSeekDelta] = useState(0);
  const [isCompact, setIsCompact] = useState(false);

  // SSR-safe load of compact player preference
  useEffect(() => {
    try {
      const saved = localStorage.getItem("chiyapasal_compact_player");
      if (saved !== null) {
        setIsCompact(saved === "true");
      }
    } catch (e) {
      console.warn("Failed to read compact player state:", e);
    }
  }, []);

  const toggleCompact = () => {
    setIsCompact((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("chiyapasal_compact_player", next.toString());
      } catch (e) {
        console.warn("Failed to save compact player state:", e);
      }
      return next;
    });
  };

  const containerRef = useRef<HTMLDivElement>(null);
  const albumArtRef = useRef<HTMLDivElement>(null);
  const albumImgRef = useRef<HTMLImageElement>(null);
  const songDetailsRef = useRef<HTMLDivElement>(null);
  const spinIndicatorRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const spinTweenRef = useRef<gsap.core.Tween | null>(null);
  const isDraggingRef = useRef(false);
  const dragStartTimeRef = useRef(0);
  const lastSpinAngleRef = useRef(0);
  const prevVideoIdRef = useRef<string>("");
  const isMountedRef = useRef(false);

  // Initialize kettle whistle audio
  useEffect(() => {
    if (typeof window !== "undefined") {
      audioRef.current = new Audio("/sounds/kettle-whistle.mp3");
      audioRef.current.volume = 0.5;
    }
  }, []);

  const handleWhistle = () => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch((err) => {
        console.log("Whistle sound audio notice:", err?.message || err);
      });
    }
  };

  // Sync seek slider value with currentTime when not dragging
  useEffect(() => {
    if (!isSeeking) {
      setSeekValue(currentTime);
    }
  }, [currentTime, isSeeking]);

  // Entrance animation on mount
  useEffect(() => {
    registerGsapOnce();
    if (!containerRef.current) return;
    gsap.fromTo(
      containerRef.current,
      { opacity: 0, y: 40, scale: 0.95 },
      { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: "back.out(1.5)" }
    );
  }, []);

  // Continuous spinning loop tied to isPlaying state
  const startSpinning = () => {
    if (!albumArtRef.current) return;
    if (spinTweenRef.current) spinTweenRef.current.kill();
    spinTweenRef.current = gsap.to(albumArtRef.current, {
      duration: 8,
      rotation: "+=360",
      repeat: -1,
      ease: "none",
    });
  };

  const stopSpinning = () => {
    if (!albumArtRef.current) return;
    if (spinTweenRef.current) {
      spinTweenRef.current.kill();
      const currentRot = Number(gsap.getProperty(albumArtRef.current, "rotation")) || 0;
      gsap.to(albumArtRef.current, {
        duration: 0.5,
        rotation: Math.round(currentRot / 360) * 360,
        ease: "power2.out",
      });
    }
  };

  useEffect(() => {
    if (isDraggingRef.current) return;
    if (isPlaying) {
      startSpinning();
    } else {
      stopSpinning();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying]);

  const durationRef = useRef(duration);
  const isPlayingRef = useRef(isPlaying);
  const seekValueRef = useRef(seekValue);
  const onSeekRef = useRef(onSeek);

  useEffect(() => { durationRef.current = duration; }, [duration]);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { seekValueRef.current = seekValue; }, [seekValue]);
  useEffect(() => { onSeekRef.current = onSeek; }, [onSeek]);

  // Interactive Draggable vinyl (spin to seek)
  useEffect(() => {
    registerGsapOnce();
    if (!albumArtRef.current) return;

    const draggableInstances = Draggable.create(albumArtRef.current, {
      type: "rotation",
      onDragStart: function (this: any) {
        isDraggingRef.current = true;
        setIsSeeking(true);
        lastSpinAngleRef.current = this.rotation;
        
        // Capture exact time when drag started
        dragStartTimeRef.current = seekValueRef.current;
        setSeekDelta(0);

        if (spinTweenRef.current) spinTweenRef.current.kill();

        if (spinIndicatorRef.current) {
          gsap.to(spinIndicatorRef.current, {
            duration: 0.3,
            opacity: 1,
            y: -10,
            scale: 1,
            ease: "back.out(1.5)",
          });
        }
      },
      onDrag: function (this: any) {
        const angleDiff = this.rotation - lastSpinAngleRef.current;
        // 360 degree spin = 10 seconds seek shift
        const seekChange = (angleDiff / 360) * 10;
        
        setSeekValue((prev) => {
          const dur = durationRef.current || 100;
          const next = Math.max(0, Math.min(dur, prev + seekChange));
          
          // Calculate exact delta from start time
          const delta = next - dragStartTimeRef.current;
          setSeekDelta(delta);
          
          return next;
        });
        
        lastSpinAngleRef.current = this.rotation;
      },
      onDragEnd: function (this: any) {
        isDraggingRef.current = false;
        
        if (spinIndicatorRef.current) {
          gsap.to(spinIndicatorRef.current, {
            duration: 0.3,
            opacity: 0,
            y: 0,
            scale: 0.8,
            ease: "power2.out",
          });
        }

        setSeekValue((currentVal) => {
          onSeekRef.current(currentVal);
          setIsSeeking(false);
          return currentVal;
        });

        if (isPlayingRef.current) {
          setTimeout(() => {
            if (!isDraggingRef.current) startSpinning();
          }, 100);
        }
      },
    });

    return () => {
      draggableInstances.forEach((inst) => inst.kill());
    };
  }, []);

  // Track-change 720° spin transition animation
  useEffect(() => {
    if (!isMountedRef.current) {
      isMountedRef.current = true;
      prevVideoIdRef.current = currentTrack.videoId;
      return;
    }
    if (currentTrack.videoId === prevVideoIdRef.current || !currentTrack.videoId) return;
    prevVideoIdRef.current = currentTrack.videoId;

    // Fade out song details text
    if (songDetailsRef.current) {
      gsap.to(songDetailsRef.current, {
        duration: 0.3,
        opacity: 0,
        y: -10,
        ease: "power2.out",
      });
    }

    if (albumArtRef.current) {
      if (spinTweenRef.current) spinTweenRef.current.kill();
      const currentRot = Number(gsap.getProperty(albumArtRef.current, "rotation")) || 0;
      const targetRot = Math.round((currentRot + 720) / 360) * 360;

      gsap.to(albumArtRef.current, {
        duration: 1,
        rotation: targetRot,
        ease: "power3.out",
        onUpdate: function () {
          // Swap image at halfway point
          if (
            this.progress() >= 0.5 &&
            albumImgRef.current &&
            currentTrack.videoId
          ) {
            const newSrc = `https://img.youtube.com/vi/${currentTrack.videoId}/hqdefault.jpg`;
            if (albumImgRef.current.src !== newSrc) {
              albumImgRef.current.src = newSrc;
            }
          }
        },
        onComplete: () => {
          // Fade song details back in
          if (songDetailsRef.current) {
            gsap.to(songDetailsRef.current, {
              duration: 0.3,
              opacity: 1,
              y: 0,
              ease: "power2.out",
            });
          }
          if (isPlaying) {
            startSpinning();
          }
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack.videoId]);

  const displayTime = isSeeking ? seekValue : currentTime;
  const progressPct = duration > 0 ? Math.min(100, (displayTime / duration) * 100) : 0;
  const artSrc = currentTrack.videoId
    ? `https://img.youtube.com/vi/${currentTrack.videoId}/hqdefault.jpg`
    : "";

  const glassStyle: React.CSSProperties = {
    border: "1px solid rgba(255, 255, 255, 0.14)",
    background: "linear-gradient(135deg, rgba(28, 18, 10, 0.8), rgba(14, 9, 5, 0.72))",
    backdropFilter: "blur(28px) saturate(1.8)",
    WebkitBackdropFilter: "blur(28px) saturate(1.8)",
    boxShadow: "0 20px 50px -10px rgba(0, 0, 0, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.18)",
  };

  // Format indicator badge text
  const deltaFormatted = Math.abs(seekDelta).toFixed(1);
  const deltaSign = seekDelta > 0 ? "+" : seekDelta < 0 ? "-" : "";
  const indicatorText = `${deltaSign}${deltaFormatted}s (${formatTime(displayTime)})`;

  if (isCompact) {
    return (
      <div className="w-full max-w-lg mx-auto px-4 select-none pt-4 transition-all duration-300">
        <div
          ref={containerRef}
          className="rounded-full px-4 py-2.5 sm:px-5 sm:py-3 flex items-center gap-3 sm:gap-4 relative transition-all duration-300 shadow-2xl border"
          style={{
            ...glassStyle,
            borderColor: `${accent}40`,
          }}
        >
          {/* Smooth Radial Ambient Glow */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none opacity-30"
            style={{
              background: `radial-gradient(circle at center, ${accent}50 0%, transparent 70%)`,
              filter: "blur(12px)",
            }}
          />

          {/* Tea Cup Icon */}
          <div className="shrink-0 w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center relative z-10">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-sm">
              <path d="M9 7Q10 4 9 2" stroke="#f5ead7" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6" className="animate-pulse" />
              <path d="M13 6Q12 3 13 1" stroke="#f5ead7" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6" className="animate-pulse" style={{ animationDelay: "0.5s" }} />
              <ellipse cx="11" cy="20" rx="9" ry="2.5" fill="#f1f5f9" />
              <ellipse cx="11" cy="20" rx="7" ry="1.5" fill="#e2e8f0" />
              <path d="M17 11.5C20 11.5 21 12.5 21 14.5C21 16.5 19 17 17 17" stroke="#f1f5f9" strokeWidth="2" fill="none" />
              <path d="M4 10C4 16 6.5 19 11 19C15.5 19 18 16 18 10H4Z" fill="#f8fafc" />
              <ellipse cx="11" cy="10" rx="7" ry="1.5" fill="#9a3412" />
            </svg>
          </div>

          {/* Song Title & Artist Marquee */}
          <div className="flex-1 min-w-0 relative z-10">
            <MarqueeText
              key={`compact-${currentTrack.videoId}`}
              className="text-xs sm:text-sm font-bold text-white leading-tight"
              accent={accent}
            >
              {currentTrack.title || "Loading..."}
              {currentTrack.artist ? ` — ${currentTrack.artist}` : ""}
            </MarqueeText>
          </div>

          {/* Transport Controls */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 relative z-10">
            <button
              onClick={onPrevious}
              aria-label="Previous track"
              className="p-1.5 rounded-full hover:bg-white/15 active:scale-95 transition text-white/80 hover:text-white"
            >
              <SkipBack size={14} fill="currentColor" />
            </button>

            <KettleIcon
              isPlaying={isPlaying}
              accent={accent}
              onToggle={onTogglePlayPause}
              onWhistle={handleWhistle}
            />

            <button
              onClick={onNext}
              aria-label="Next track"
              className="p-1.5 rounded-full hover:bg-white/15 active:scale-95 transition text-white/80 hover:text-white"
            >
              <SkipForward size={14} fill="currentColor" />
            </button>
          </div>

          {/* Mute Button */}
          <button
            onClick={onToggleMute}
            aria-label={isMuted ? "Unmute" : "Mute"}
            className="p-1.5 rounded-full hover:bg-white/15 transition text-white/75 hover:text-white shrink-0 relative z-10"
          >
            {isMuted || volume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>

          {/* Expand Button */}
          <button
            onClick={toggleCompact}
            aria-label="Expand player"
            className="p-1.5 rounded-full hover:bg-white/15 transition text-white/75 hover:text-white shrink-0 relative z-10"
            title="Expand Player"
          >
            <Maximize2 size={14} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto px-4 select-none pt-12 sm:pt-16 relative">
      <div
        ref={containerRef}
        className="rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row items-center sm:items-stretch gap-4 sm:gap-6 relative transition-all duration-300"
        style={{
          ...glassStyle,
          borderColor: `${accent}40`
        }}
      >
        {/* Smooth Radial Ambient Glow (Replaces hard rectangle div) */}
        <div
          className="absolute inset-0 rounded-3xl pointer-events-none transition-colors duration-500 opacity-30"
          style={{
            background: `radial-gradient(circle at 25% 50%, ${accent}60 0%, transparent 65%)`,
            filter: "blur(20px)",
          }}
        />

        {/* Minimize Button in Full View Header */}
        <button
          onClick={toggleCompact}
          className="absolute top-3 right-3 z-30 p-1.5 rounded-full bg-black/30 hover:bg-white/20 text-white/70 hover:text-white transition-all"
          title="Minimize Player"
          aria-label="Minimize Player"
        >
          <Minimize2 size={15} />
        </button>

        {/* LEFT: Vinyl Record sticking out of the sleeve */}
        <div className="relative shrink-0 w-28 h-28 sm:w-32 sm:h-32 -mt-16 sm:-mt-20 cursor-grab active:cursor-grabbing touch-none group">
          
          {/* Spin to Seek Timeframe Indicator Badge */}
          <div
            ref={spinIndicatorRef}
            className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] sm:text-xs font-bold tracking-wide px-3 py-1 rounded-full bg-black/80 border border-white/20 opacity-0 pointer-events-none whitespace-nowrap z-30 shadow-xl"
            style={{ color: accent, textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}
          >
            {indicatorText}
          </div>

          <div
            ref={albumArtRef}
            className="w-full h-full rounded-full overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.8)] ring-2 ring-white/25 relative"
            style={{
              boxShadow: `0 12px 40px rgba(0,0,0,0.8), 0 0 24px ${accent}50`,
            }}
          >
            {artSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                ref={albumImgRef}
                src={artSrc}
                alt={currentTrack.title}
                draggable={false}
                className="w-full h-full object-cover pointer-events-none"
              />
            ) : (
              <div className="w-full h-full bg-neutral-900" />
            )}
            
            {/* Vinyl Groove Rings */}
            <div className="absolute inset-0 rounded-full border-[6px] border-black/30 pointer-events-none" />
            <div className="absolute inset-2 rounded-full border-2 border-white/10 pointer-events-none" />
            <div className="absolute inset-4 rounded-full border border-black/20 pointer-events-none" />
          </div>

          {/* Vinyl Center Hole Ring */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/40 shadow-inner pointer-events-none"
            style={{ width: "24%", height: "24%", background: "rgba(15,10,5,0.95)" }}
          />
        </div>

        {/* RIGHT: Track Details, Seek Bar, and Controls */}
        <div className="flex-1 min-w-0 flex flex-col justify-center w-full pb-1 sm:pb-0">
          
          {/* Top Row of Right Section: Info & Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-2 mb-4">
            
            {/* Music Info (Title & Artist) */}
            <div ref={songDetailsRef} className="flex-1 min-w-0 text-center sm:text-left">
              <p className="text-[10px] sm:text-[11px] font-bold tracking-widest uppercase text-white/50 mb-1 truncate">
                {playlistLabel}
              </p>
              <MarqueeText
                key={`title-${currentTrack.videoId}`}
                className="text-lg sm:text-xl font-bold text-white leading-tight drop-shadow-md"
                accent={accent}
              >
                {currentTrack.title || "Loading..."}
              </MarqueeText>
              {currentTrack.artist && (
                <MarqueeText
                  key={`artist-${currentTrack.videoId}`}
                  className="text-sm text-white/80 mt-0.5 font-medium drop-shadow-sm"
                  accent={accent}
                >
                  {currentTrack.artist}
                </MarqueeText>
              )}
            </div>

            {/* Transport & Volume Controls */}
            <div className="flex items-center justify-center sm:justify-end gap-2 sm:gap-3 shrink-0 bg-black/20 rounded-full p-1.5 border border-white/5 shadow-inner">
              
              {/* Transport Controls */}
              <div className="flex items-center gap-1 sm:gap-2">
                <button
                  onClick={onPrevious}
                  aria-label="Previous track"
                  className="p-2 rounded-full hover:bg-white/15 active:scale-90 hover:scale-105 transition-all duration-200 text-white/80 hover:text-white"
                >
                  <SkipBack size={18} fill="currentColor" />
                </button>

                <KettleIcon
                  isPlaying={isPlaying}
                  accent={accent}
                  onToggle={onTogglePlayPause}
                  onWhistle={handleWhistle}
                />

                <button
                  onClick={onNext}
                  aria-label="Next track"
                  className="p-2 rounded-full hover:bg-white/15 active:scale-90 hover:scale-105 transition-all duration-200 text-white/80 hover:text-white"
                >
                  <SkipForward size={18} fill="currentColor" />
                </button>
              </div>

              {/* Separator */}
              <div className="w-px h-8 bg-white/10 mx-1" />

              {/* Volume Control */}
              <div className="flex items-center gap-1.5 px-2">
                <button
                  onClick={onToggleMute}
                  aria-label={isMuted ? "Unmute" : "Mute"}
                  className="p-1 rounded-full hover:bg-white/15 transition text-white/75 hover:text-white"
                >
                  {isMuted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <div className="hidden sm:flex w-16 items-center">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => onVolumeChange(Number(e.target.value))}
                    className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
                    style={{ accentColor: accent }}
                  />
                </div>
              </div>

            </div>
          </div>

          {/* Bottom Row of Right Section: Full-Width Seek Bar & Timestamps */}
          <div className="flex flex-col gap-1.5 w-full">
            <div className="relative w-full flex items-center h-5 group">
              {/* Seek Track Background */}
              <div className="w-full h-1.5 rounded-full bg-black/40 overflow-hidden relative shadow-inner">
                <div
                  className="h-full rounded-full transition-all duration-75 relative"
                  style={{
                    width: `${progressPct}%`,
                    background: accent,
                    boxShadow: `0 0 12px ${accent}`,
                  }}
                >
                  {/* Subtle highlight inside the progress bar */}
                  <div className="absolute inset-0 bg-gradient-to-b from-white/30 to-transparent" />
                </div>
              </div>

              {/* Range Input for Instant Seeking */}
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.1}
                value={seekValue}
                onMouseDown={() => setIsSeeking(true)}
                onTouchStart={() => setIsSeeking(true)}
                onChange={(e) => setSeekValue(Number(e.target.value))}
                onMouseUp={(e) => {
                  setIsSeeking(false);
                  onSeek(Number((e.target as HTMLInputElement).value));
                }}
                onTouchEnd={(e) => {
                  setIsSeeking(false);
                  onSeek(Number((e.target as HTMLInputElement).value));
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer touch-none"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono text-white/60 px-0.5 tracking-wide">
              <span>{formatTime(displayTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
