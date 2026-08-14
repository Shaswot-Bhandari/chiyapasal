"use client";

import { useEffect, useRef, useState } from "react";

interface KettleIconProps {
  isPlaying: boolean;
  accent: string;
  onToggle: () => void;
  onWhistle: () => void;
  size?: 'compact' | 'full';
}

export function KettleIcon({ isPlaying, accent, onToggle, onWhistle, size = 'full' }: KettleIconProps) {
  const [isShaking, setIsShaking] = useState(false);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const lastClickTime = useRef<number>(0);
  const touchStartTime = useRef<number>(0);

  // Handle double-click (desktop)
  const handleClick = () => {
    const now = Date.now();
    const timeSinceLastClick = now - lastClickTime.current;

    if (timeSinceLastClick < 300) {
      // Double click detected
      triggerWhistle();
    } else {
      // Single click - toggle play/pause
      onToggle();
    }

    lastClickTime.current = now;
  };

  // Handle long-press (mobile)
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartTime.current = Date.now();
    longPressTimer.current = setTimeout(() => {
      triggerWhistle();
    }, 500);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const touchDuration = Date.now() - touchStartTime.current;
    
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }

    // If touch was shorter than 500ms, it's a tap - toggle play/pause
    if (touchDuration < 500) {
      onToggle();
    }
  };

  const triggerWhistle = () => {
    onWhistle();
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
  };

  // Size variants for responsive button sizing
  const sizeClasses = {
    compact: "w-10 h-10 sm:w-[52px] sm:h-[52px]", // 40px mobile, 52px desktop
    full: "w-12 h-12 sm:w-[60px] sm:h-[60px]"     // 48px mobile, 60px desktop
  };

  const iconSizes = {
    compact: 20, // Smaller icon for compact mode
    full: 24     // Current size for full mode
  };

  return (
    <button
      onClick={handleClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`relative ${sizeClasses[size]} rounded-full bg-white/20 hover:bg-white/30 transition-all flex items-center justify-center ${
        isShaking ? "animate-shake" : ""
      }`}
      style={{
        boxShadow: isPlaying ? `0 0 20px ${accent}60` : undefined,
      }}
      aria-label={isPlaying ? "Pause" : "Play"}
    >
      {/* Kettle SVG - responsive */}
      <svg
        width={iconSizes[size]}
        height={iconSizes[size]}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="transition-colors duration-300"
        style={{ color: accent }}
      >
        {/* Kettle body */}
        <path
          d="M6 9h10v8c0 1.1-.9 2-2 2H8c-1.1 0-2-.9-2-2V9z"
          fill="currentColor"
          opacity="0.9"
        />
        {/* Kettle bottom */}
        <rect x="5" y="17" width="12" height="2" rx="1" fill="currentColor" />
        {/* Kettle handle */}
        <path
          d="M16 11h1c1.1 0 2 .9 2 2v2c0 1.1-.9 2-2 2h-1"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
        />
        {/* Kettle spout */}
        <path d="M6 11L4 9v2l2 2" fill="currentColor" opacity="0.8" />
        {/* Kettle lid knob */}
        <circle cx="11" cy="7.5" r="1" fill="currentColor" />
      </svg>

      {/* Steam wisps - different amounts based on playing state */}
      {isPlaying ? (
        // 3-4 pronounced wisps when playing
        <>
          <div className="absolute left-1 -top-4 steam-wisp steam-wisp-playing-1" />
          <div className="absolute left-2.5 -top-4 steam-wisp steam-wisp-playing-2" />
          <div className="absolute left-4 -top-4 steam-wisp steam-wisp-playing-3" />
          <div className="absolute left-5.5 -top-4 steam-wisp steam-wisp-playing-4" />
        </>
      ) : (
        // 1-2 subtle wisps when paused
        <>
          <div className="absolute left-2 -top-3 steam-wisp steam-wisp-idle-1" />
          <div className="absolute left-4 -top-3 steam-wisp steam-wisp-idle-2" />
        </>
      )}

      <style jsx>{`
        @keyframes shake {
          0%,
          100% {
            transform: translateX(0);
          }
          25% {
            transform: translateX(-3px) rotate(-5deg);
          }
          75% {
            transform: translateX(3px) rotate(5deg);
          }
        }

        .animate-shake {
          animation: shake 0.3s ease-in-out;
        }

        .steam-wisp {
          width: 4px;
          height: 16px;
          background: linear-gradient(to top, rgba(255, 255, 255, 0.7), transparent);
          border-radius: 50%;
          filter: blur(1.5px);
        }

        /* Playing state - faster, more pronounced */
        @keyframes steam-rise-playing {
          0% {
            transform: translateY(0) scale(1);
            opacity: 0.7;
          }
          100% {
            transform: translateY(-28px) scale(0.4);
            opacity: 0;
          }
        }

        .steam-wisp-playing-1 {
          animation: steam-rise-playing 1.5s ease-out infinite;
          animation-delay: 0s;
        }

        .steam-wisp-playing-2 {
          animation: steam-rise-playing 1.5s ease-out infinite;
          animation-delay: 0.4s;
        }

        .steam-wisp-playing-3 {
          animation: steam-rise-playing 1.5s ease-out infinite;
          animation-delay: 0.8s;
        }

        .steam-wisp-playing-4 {
          animation: steam-rise-playing 1.5s ease-out infinite;
          animation-delay: 1.2s;
        }

        /* Idle state - slower, subtle */
        @keyframes steam-rise-idle {
          0% {
            transform: translateY(0) scale(1);
            opacity: 0.4;
          }
          100% {
            transform: translateY(-22px) scale(0.5);
            opacity: 0;
          }
        }

        .steam-wisp-idle-1 {
          animation: steam-rise-idle 2.5s ease-out infinite;
          animation-delay: 0s;
        }

        .steam-wisp-idle-2 {
          animation: steam-rise-idle 2.5s ease-out infinite;
          animation-delay: 1.2s;
        }

        @media (prefers-reduced-motion: reduce) {
          .steam-wisp {
            animation: none;
            opacity: 0.3;
          }
          .animate-shake {
            animation: none;
          }
        }
      `}</style>
    </button>
  );
}

