"use client";

import { useEffect, useState } from "react";
import { Coffee } from "lucide-react";
// (Removed KettleIcon import)

interface SplashScreenProps {
  isReady: boolean;
  onStart?: () => void;
}

export function SplashScreen({ isReady, onStart }: SplashScreenProps) {
  const [shouldRender, setShouldRender] = useState(true);
  const [opacity, setOpacity] = useState(1);
  const [canStart, setCanStart] = useState(false);

  useEffect(() => {
    if (isReady && !canStart) {
      setCanStart(true);
    }
  }, [isReady, canStart]);

  const handleClick = () => {
    if (canStart && onStart) {
      onStart();
      setOpacity(0);
      setTimeout(() => {
        setShouldRender(false);
      }, 700);
    }
  };

  if (!shouldRender) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] bg-[#1a1a1a] flex flex-col items-center justify-center transition-opacity duration-700 ease-in-out cursor-pointer"
      style={{ opacity }}
      onClick={handleClick}
    >
      <div className="relative animate-pulse flex flex-col items-center gap-6">
        <Coffee size={80} className="text-[#d97b3f] opacity-80" />
        
        {/* Steam animation */}
        <div className="absolute -top-12 flex gap-4">
          <div className="w-1 h-8 bg-white/20 blur-sm rounded-full animate-[steam_2s_ease-in-out_infinite]" />
          <div className="w-1 h-12 bg-white/20 blur-sm rounded-full animate-[steam_2.5s_ease-in-out_infinite_0.5s]" />
          <div className="w-1 h-6 bg-white/20 blur-sm rounded-full animate-[steam_1.8s_ease-in-out_infinite_1s]" />
        </div>

        <h1 className="text-3xl font-[family-name:var(--font-yatra-one)] text-white/90">
          चिया पसल
        </h1>
        <p className="text-sm font-[family-name:var(--font-noto-sans-devanagari)] text-white/50 tracking-wider">
          {canStart ? "Tap anywhere to start" : "Brewing your experience..."}
        </p>
      </div>

      <style jsx>{`
        @keyframes steam {
          0% { transform: translateY(0) scaleX(1); opacity: 0; }
          50% { opacity: 0.5; }
          100% { transform: translateY(-30px) scaleX(3); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
