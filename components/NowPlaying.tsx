"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { Draggable } from "gsap/Draggable";
import { SkipBack, SkipForward, Volume2, VolumeX, Minimize2, Maximize2, X } from "lucide-react";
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
  const animationIdRef = useRef(`marquee-${Math.random().toString(36).substr(2, 9)}`);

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

      // Force reflow to get accurate measurements
      outer.offsetHeight;
      
      // Compare inner text width against outer container width
      const outerWidth = outer.clientWidth;
      const innerWidth = inner.scrollWidth;
      
      setOverflows(innerWidth > outerWidth + 5); // Increased tolerance for better detection
    };

    let rafId: number;
    const scheduleCheck = () => {
      rafId = requestAnimationFrame(() => {
        requestAnimationFrame(checkOverflow);
      });
    };

    // Initial check with delay to ensure DOM is ready
    setTimeout(scheduleCheck, 50);

    // ResizeObserver watches the outer container directly for layout changes
    const resizeObserver = new ResizeObserver(() => {
      setTimeout(scheduleCheck, 10); // Small delay to allow layout to settle
    });
    
    if (outerRef.current) {
      resizeObserver.observe(outerRef.current);
    }

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [children]);

  const shouldAnimate = overflows && !reducedMotion;
  const duration = innerRef.current
    ? Math.max(6, Math.min(15, innerRef.current.scrollWidth / 40)) // Better speed calculation
    : 10;

  return (
    <div ref={outerRef} className={`relative overflow-hidden w-full ${className ?? ""}`}>
      {shouldAnimate ? (
        <div
          className="inline-flex whitespace-nowrap"
          style={{
            animation: `${animationIdRef.current} ${duration}s linear infinite`,
            animationDelay: "1s", // Delay before starting animation
            animationFillMode: "both",
          }}
        >
          <span ref={innerRef} className="inline-block pr-8">
            {children}
          </span>
          <span className="inline-block pr-8" aria-hidden="true">
            {children}
          </span>
        </div>
      ) : (
        <span 
          ref={innerRef} 
          className="block truncate whitespace-nowrap text-center sm:text-left"
        >
          {children}
        </span>
      )}

      {shouldAnimate && (
        <style>{`
          @keyframes ${animationIdRef.current} {
            0% {
              transform: translateX(0%);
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
  isReady: boolean;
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
  isReady,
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
  const [expanded, setExpanded] = useState(false);
  const [closing, setClosing] = useState(false);
  const [iframeSize, setIframeSize] = useState({ w: 640, h: 360 });

  // Refs for vinyl and spin decoration
  const vinylContainerRef = useRef<HTMLDivElement>(null);
  const iframeOverlayRef = useRef<HTMLDivElement>(null);
  const spinDecoRef = useRef<HTMLDivElement>(null);
  const albumArtRef = useRef<HTMLDivElement>(null);
  const albumImgRef = useRef<HTMLImageElement>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const songDetailsRef = useRef<HTMLDivElement>(null);
  const spinIndicatorRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const spinTweenRef = useRef<gsap.core.Tween | null>(null);
  const isDraggingRef = useRef(false);
  const prevVideoIdRef = useRef<string>("");
  const isMountedRef = useRef(false);

  // Initialize kettle whistle audio
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        audioRef.current = new Audio("/sounds/kettle-whistle.mp3");
        audioRef.current.volume = 0.5;
      } catch (e) {
        console.warn("Failed to initialize kettle whistle audio:", e);
        audioRef.current = null;
      }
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

  // Responsive iframe sizing calculations
  useEffect(() => {
    const updateSize = () => {
      const vw = window.innerWidth || 1024; // Fallback for undefined window dimensions
      let baseW, baseH;

      // Calculate base dimensions based on viewport
      if (vw <= 400) {
        baseW = 280;
        baseH = 158;
      } else if (vw <= 639) {
        baseW = 320;
        baseH = 180;
      } else if (vw <= 1023) {
        baseW = 480;
        baseH = 270;
      } else {
        baseW = 640;
        baseH = 360;
      }

      // Apply safety constraints with fallbacks for undefined window dimensions
      const maxW = (window.innerWidth || 1024) * 0.9;
      const maxH = (window.innerHeight || 768) * 0.8;

      let finalW = baseW;
      let finalH = baseH;

      // Preserve aspect ratio when applying constraints
      if (finalW > maxW) {
        finalW = maxW;
        finalH = (finalW * baseH) / baseW;
      }
      if (finalH > maxH) {
        finalH = maxH;
        finalW = (finalH * baseW) / baseH;
      }

      setIframeSize({ w: Math.floor(finalW), h: Math.floor(finalH) });
    };

    updateSize();
    
    try {
      window.addEventListener("resize", updateSize);
      return () => window.removeEventListener("resize", updateSize);
    } catch (e) {
      console.warn("Failed to register resize event listener:", e);
      return () => {}; // No-op cleanup
    }
  }, []);


  // Expand/collapse event handlers
  const handleExpandClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (closing) return;
    // Enable iframe on all devices including mobile
    setExpanded(true);
  };

  const handleClose = () => {
    setClosing(true);
    setExpanded(false);
    setTimeout(() => setClosing(false), 300);
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  // ESC key handler for closing expanded overlay
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && expanded) {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expanded]);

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

  // Continuous spinning loop tied to isPlaying state - targets spinDecoRef
  const startSpinning = () => {
    if (!spinDecoRef.current) return;
    if (spinTweenRef.current) spinTweenRef.current.kill();
    spinTweenRef.current = gsap.to(spinDecoRef.current, {
      duration: 8,
      rotation: "+=360",
      repeat: -1,
      ease: "none",
    });
  };

  const stopSpinning = () => {
    if (!spinDecoRef.current) return;
    if (spinTweenRef.current) {
      spinTweenRef.current.kill();
      const currentRot = Number(gsap.getProperty(spinDecoRef.current, "rotation")) || 0;
      gsap.to(spinDecoRef.current, {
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

  // Interactive Draggable vinyl (spin to seek) - proper rotation-based seeking
  useEffect(() => {
    registerGsapOnce();
    if (!vinylContainerRef.current || !spinDecoRef.current) {
      console.log("❌ Draggable: Missing refs", {
        vinylContainer: !!vinylContainerRef.current,
        spinDeco: !!spinDecoRef.current,
      });
      return;
    }

    console.log("✅ Draggable: Creating rotation-based draggable instance");
    
    let startRotation = 0;
    let startSeekTime = 0;
    
    const draggableInstances = Draggable.create(vinylContainerRef.current, {
      type: "rotation",
      inertia: true,
      lockAxis: false,
      onDragStart: function (this: any) {
        console.log("🎯 Draggable: Rotation drag started");
        isDraggingRef.current = true;
        setIsSeeking(true);
        
        // Capture starting positions
        startRotation = this.rotation || 0;
        startSeekTime = seekValueRef.current;
        setSeekDelta(0);

        // Stop any existing spin animation
        if (spinTweenRef.current) spinTweenRef.current.kill();

        // Show seek indicator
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
        const currentRotation = this.rotation || 0;
        const rotationDiff = currentRotation - startRotation;
        
        // Apply the rotation formula: (angle / 360) * 10 seconds
        const seekChange = (rotationDiff / 360) * 10;
        
        console.log("🎯 Draggable: Rotating, rotation:", currentRotation, "diff:", rotationDiff, "seekChange:", seekChange);
        
        // Apply visual rotation to the vinyl decoration
        if (spinDecoRef.current) {
          gsap.set(spinDecoRef.current, { rotation: currentRotation });
        }
        
        // Update seek position
        const newSeekTime = Math.max(0, Math.min(durationRef.current || 100, startSeekTime + seekChange));
        setSeekValue(newSeekTime);
        
        // Update delta display
        const delta = newSeekTime - startSeekTime;
        setSeekDelta(delta);
      },
      onDragEnd: function (this: any) {
        console.log("🎯 Draggable: Rotation drag ended");
        isDraggingRef.current = false;
        
        // Hide seek indicator
        if (spinIndicatorRef.current) {
          gsap.to(spinIndicatorRef.current, {
            duration: 0.3,
            opacity: 0,
            y: 0,
            scale: 0.8,
            ease: "power2.out",
          });
        }

        // Apply the seek
        setTimeout(() => {
          onSeekRef.current(seekValueRef.current);
          setIsSeeking(false);
        }, 0);

        // Resume spinning if playing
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

    if (spinDecoRef.current) {
      if (spinTweenRef.current) spinTweenRef.current.kill();
      const currentRot = Number(gsap.getProperty(spinDecoRef.current, "rotation")) || 0;
      const targetRot = Math.round((currentRot + 720) / 360) * 360;

      gsap.to(spinDecoRef.current, {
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
            const imgElement = albumImgRef.current.querySelector('img');
            if (imgElement && imgElement.src !== newSrc) {
              imgElement.src = newSrc;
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

  // Expanded overlay (always in DOM, visibility toggled with CSS)
  const expandedOverlay = (
    <div
      className={`fixed inset-0 z-[60] flex items-center justify-center transition-all duration-300 ${
        expanded ? "bg-black/90 backdrop-blur-md opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`}
      onClick={handleBackdropClick}
    >
      {/* Close button */}
      <button
        onClick={handleClose}
        className={`absolute top-4 right-4 z-[70] p-2 rounded-full bg-black/50 hover:bg-white/20 text-white/80 hover:text-white transition-all ${
          expanded ? "pointer-events-auto" : "pointer-events-none"
        }`}
        aria-label="Close expanded player"
      >
        <X size={24} />
      </button>

      {/* Instructional text */}
      <p className="absolute top-4 left-1/2 -translate-x-1/2 text-sm text-white/60 font-medium">
        Tap anywhere to minimize
      </p>

      {/* Centered iframe container - always in DOM, visibility controlled by parent */}
      <div
        ref={iframeOverlayRef}
        className={`rounded-lg overflow-hidden shadow-2xl ${
          expanded ? "pointer-events-auto" : "pointer-events-none"
        }`}
        style={{
          width: `${iframeSize.w}px`,
          height: `${iframeSize.h}px`,
        }}
      >
        <div id="youtube-player" className="w-full h-full" />
      </div>
    </div>
  );

  return (
    <>
      {expandedOverlay}
      
      {/* Compact player UI - always in DOM, CSS visibility toggle */}
      <div className={`w-full max-w-[95vw] sm:max-w-lg mx-auto px-2 sm:px-4 select-none pt-2 sm:pt-4 transition-all duration-300 ${
        isCompact ? "flex" : "hidden"
      }`}>
        <div
          ref={containerRef}
          className="rounded-full px-2 py-1.5 sm:px-5 sm:py-3 flex items-center gap-1.5 sm:gap-4 relative transition-all duration-300 shadow-2xl border"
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

          {/* Compact mode thumbnail image */}
          <div
            onClick={handleExpandClick}
            className="shrink-0 w-6 h-6 sm:w-7 sm:h-7 rounded-md overflow-hidden cursor-pointer relative z-10 ring-1 ring-white/20 hover:ring-white/40 transition-all active:scale-95 group"
          >
            <img
              src={artSrc}
              alt="Album art"
              className="w-full h-full object-cover"
            />
            {/* Instructional tooltip - show on hover */}
            <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[8px] text-white/60 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
              Tap to view video
            </div>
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
              className="p-1.5 sm:p-2 rounded-full hover:bg-white/15 active:scale-95 transition text-white/80 hover:text-white"
            >
              <SkipBack size={14} fill="currentColor" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <KettleIcon
              isPlaying={isPlaying}
              accent={accent}
              onToggle={onTogglePlayPause}
              onWhistle={handleWhistle}
              size="compact"
            />

            <button
              onClick={onNext}
              aria-label="Next track"
              className="p-1.5 sm:p-2 rounded-full hover:bg-white/15 active:scale-95 transition text-white/80 hover:text-white"
            >
              <SkipForward size={14} fill="currentColor" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>

          {/* Mute Button - Hidden on mobile */}
          <button
            onClick={onToggleMute}
            aria-label={isMuted ? "Unmute" : "Mute"}
            className="hidden sm:flex w-11 h-11 rounded-full hover:bg-white/15 transition text-white/75 hover:text-white shrink-0 relative z-10 items-center justify-center"
          >
            {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          {/* Expand Button - hidden on mobile */}
          <button
            onClick={toggleCompact}
            aria-label="Expand Player"
            className="hidden sm:flex w-11 h-11 rounded-full hover:bg-white/15 transition text-white/75 hover:text-white shrink-0 relative z-10 items-center justify-center"
            title="Expand Player"
          >
            <Maximize2 size={18} />
          </button>
        </div>
      </div>

      {/* Full vinyl player UI - always in DOM, CSS visibility toggle */}
      <div className={`w-[90vw] sm:w-full sm:max-w-[640px] sm:min-w-[520px] md:w-[44rem] md:min-w-[42rem] md:max-w-[44rem] mx-auto px-2 sm:px-4 select-none pt-8 sm:pt-16 relative ${
        isCompact ? "hidden" : "flex"
      }`}>
        <div
          ref={containerRef}
          className="rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row items-center sm:items-stretch gap-4 sm:gap-6 relative transition-all duration-300"
          style={{
            ...glassStyle,
            borderColor: `${accent}40`
          }}
        >
          {/* Smooth Radial Ambient Glow */}
          <div
            className="absolute inset-0 rounded-3xl pointer-events-none transition-colors duration-500 opacity-30"
            style={{
              background: `radial-gradient(circle at 25% 50%, ${accent}60 0%, transparent 65%)`,
              filter: "blur(20px)",
            }}
          />

          {/* Minimize Button in Full View Header - Top Right Corner (Outside flow) */}
          <button
            onClick={toggleCompact}
            className="absolute -top-1 -right-1 sm:top-0 sm:right-0 z-50 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-black/50 hover:bg-black/70 text-white/70 hover:text-white transition-all flex items-center justify-center shadow-xl border border-white/10"
            title="Minimize Player"
            aria-label="Minimize Player"
          >
            <Minimize2 size={14} className="sm:w-4 sm:h-4" />
          </button>

          {/* LEFT: Vinyl Record with layer architecture */}
          {/* Static wrapper - doesn't rotate, holds text overlays */}
          <div className="relative shrink-0 w-28 h-28 sm:w-32 sm:h-32 -mt-16 sm:-mt-20 group">
            
            {/* Instructional tooltip - stays upright (outside rotating container) */}
            <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-[10px] text-white/60 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-40">
              Drag to seek · Tap to view video
            </div>
            
            {/* Spin to Seek Timeframe Indicator Badge - stays upright (outside rotating container) */}
            <div
              ref={spinIndicatorRef}
              className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] sm:text-xs font-bold tracking-wide px-3 py-1 rounded-full bg-black/80 border border-white/20 opacity-0 pointer-events-none whitespace-nowrap z-40 shadow-xl"
              style={{ color: accent, textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}
            >
              {indicatorText}
            </div>

            {/* Rotatable vinyl container - GSAP Draggable target */}
            <div
              ref={vinylContainerRef}
              onClick={handleExpandClick}
              className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none z-10"
            >
              {/* Rotating container - contains both album art and groove rings */}
              <div
                ref={spinDecoRef}
                className="absolute inset-0 w-full h-full rounded-full pointer-events-none"
              >
                {/* Thumbnail image layer */}
                <div
                  ref={albumArtRef}
                  className="absolute inset-0 w-full h-full rounded-full overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.8)] ring-2 ring-white/25 pointer-events-none"
                  style={{
                    boxShadow: `0 12px 40px rgba(0,0,0,0.8), 0 0 24px ${accent}50`,
                  }}
                >
                  <img
                    ref={albumImgRef}
                    src={artSrc}
                    alt="Album art"
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Groove rings overlay */}
                <div className="absolute inset-0 w-full h-full rounded-full pointer-events-none">
                  <div className="absolute inset-0 rounded-full border-[6px] border-black/25" />
                  <div className="absolute inset-2 rounded-full border-2 border-white/8" />
                  <div className="absolute inset-4 rounded-full border border-black/15" />
                  
                  {/* Center hole ring at 24% dimensions */}
                  <div
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/40 shadow-inner"
                    style={{ width: "24%", height: "24%", background: "rgba(15,10,5,0.95)" }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Track Details, Seek Bar, and Controls */}
          <div className="flex-1 w-full sm:min-w-[280px] sm:max-w-[500px] flex flex-col justify-center pb-1 sm:pb-0 overflow-hidden">
            
            {/* Top Row of Right Section: Info & Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-2 mb-4">
              
              {/* Music Info (Title & Artist) */}
              <div ref={songDetailsRef} className="w-full max-w-full overflow-hidden text-center sm:text-left sm:flex-1 sm:max-w-[400px]">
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
                    className="p-[13px] rounded-full hover:bg-white/15 active:scale-90 hover:scale-105 transition-all duration-200 text-white/80 hover:text-white"
                  >
                    <SkipBack size={18} fill="currentColor" />
                  </button>

                  <KettleIcon
                    isPlaying={isPlaying}
                    accent={accent}
                    onToggle={onTogglePlayPause}
                    onWhistle={handleWhistle}
                    size="full"
                  />

                  <button
                    onClick={onNext}
                    aria-label="Next track"
                    className="p-[13px] rounded-full hover:bg-white/15 active:scale-90 hover:scale-105 transition-all duration-200 text-white/80 hover:text-white"
                  >
                    <SkipForward size={18} fill="currentColor" />
                  </button>
                </div>

                {/* Separator */}
                <div className="w-px h-8 bg-white/10 mx-1" />

                {/* Volume Control with Vertical Hover Slider */}
                <div className="relative group">
                  <button
                    onClick={onToggleMute}
                    aria-label={isMuted ? "Unmute" : "Mute"}
                    className="w-11 h-11 rounded-full hover:bg-white/15 transition text-white/75 hover:text-white flex items-center justify-center"
                  >
                    {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  </button>
                  
                  {/* Vertical Volume Slider - Appears on Hover (Goes Upward) */}
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 opacity-0 scale-95 pointer-events-none group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto transition-all duration-300 z-50">
                    <div className="bg-black/90 backdrop-blur-md rounded-2xl p-3 shadow-2xl border border-white/20 flex flex-col items-center gap-2">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={isMuted ? 0 : volume}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          onVolumeChange(val);
                          if (isMuted && val > 0) {
                            onToggleMute();
                          }
                        }}
                        className="h-24 w-2 bg-white/20 rounded-lg appearance-none cursor-pointer [writing-mode:bt-lr] [-webkit-appearance:slider-vertical]"
                        style={{ accentColor: accent }}
                      />
                      <span className="text-[10px] font-bold text-white/60 tracking-wider">
                        {volume}%
                      </span>
                    </div>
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

          {/* Loading skeleton overlay - appears OVER the vinyl when !isReady */}
          {!isReady && (
            <div className="absolute inset-0 rounded-3xl flex flex-col sm:flex-row items-center sm:items-stretch gap-4 sm:gap-6 p-4 sm:p-5"
              style={{
                ...glassStyle,
                borderColor: `${accent}40`
              }}
            >
              {/* Loading vinyl placeholder */}
              <div className="relative shrink-0 w-28 h-28 sm:w-32 sm:h-32 -mt-16 sm:-mt-20">
                <div className="w-full h-full rounded-full overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.8)] ring-2 ring-white/25 bg-neutral-900 animate-pulse" />
              </div>

              {/* Loading content */}
              <div className="flex-1 min-w-0 flex flex-col justify-center w-full pb-1 sm:pb-0 opacity-40">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-2 mb-4">
                  <div className="flex-1 min-w-0 text-center sm:text-left">
                    <p className="text-lg sm:text-xl font-bold text-white/60 pointer-events-none">
                      Loading player...
                    </p>
                  </div>
                  <div className="flex items-center justify-center sm:justify-end gap-2 sm:gap-3 shrink-0 bg-black/20 rounded-full p-1.5 border border-white/5 shadow-inner pointer-events-none">
                    <button disabled className="p-2 rounded-full text-white/40">
                      <SkipBack size={18} fill="currentColor" />
                    </button>
                    <div className="w-10 h-10 rounded-full bg-white/20" />
                    <button disabled className="p-2 rounded-full text-white/40">
                      <SkipForward size={18} fill="currentColor" />
                    </button>
                    <div className="w-px h-8 bg-white/10 mx-1" />
                    <button disabled className="p-1 rounded-full text-white/40">
                      <Volume2 size={16} />
                    </button>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 w-full">
                  <div className="w-full h-1.5 rounded-full bg-black/40" />
                  <div className="flex items-center justify-between text-[11px] font-mono text-white/40 px-0.5">
                    <span>0:00</span>
                    <span>0:00</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
