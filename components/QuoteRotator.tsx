"use client";

import { useState, useEffect, useCallback } from "react";
import { quotes, getRandomQuote, type Quote } from "@/lib/quotes";

const ROTATE_INTERVAL_MS = 12000;
const FADE_MS = 400;

export function QuoteRotator() {
  const [quote, setQuote] = useState<Quote>(quotes[0]);
  const [visible, setVisible] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [lastReset, setLastReset] = useState(Date.now());

  const showNextQuote = useCallback(() => {
    setVisible(false);
    setTimeout(() => {
      setQuote((current) => getRandomQuote(current.text));
      setVisible(true);
    }, FADE_MS);
  }, []);

  useEffect(() => {
    setMounted(true);
    setQuote(getRandomQuote());
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const interval = setInterval(() => {
      showNextQuote();
      setLastReset(Date.now());
    }, ROTATE_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [mounted, showNextQuote, lastReset]);

  const handleClick = () => {
    showNextQuote();
    setLastReset(Date.now());
  };

  return (
    <div className="relative z-20 flex justify-center mb-3 px-4 w-full">
      <button
        onClick={handleClick}
        className="flex items-center gap-3 px-5 py-3 rounded-full max-w-[90vw] sm:max-w-md cursor-pointer transition-all active:scale-95 text-left"
        style={{
          background: "rgba(0,0,0,0.35)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
          opacity: visible ? 1 : 0,
          transitionDuration: `${FADE_MS}ms`,
        }}
        aria-label="Show another quote"
      >
        <svg
          className="w-4 h-4 flex-shrink-0 opacity-70"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#f5ead7"
          strokeWidth="2"
        >
          <polyline points="17 1 21 5 17 9" />
          <path d="M3 11V9a4 4 0 0 1 4-4h14" />
          <polyline points="7 23 3 19 7 15" />
          <path d="M21 13v2a4 4 0 0 1-4 4H3" />
        </svg>

        <span
          className="font-[family-name:var(--font-noto-sans-devanagari)] text-sm sm:text-base leading-snug line-clamp-2"
          style={{ color: "#f5ead7" }}
        >
          {quote.text}
          {quote.author && (
            <span className="opacity-60 text-xs sm:text-sm ml-1.5">— {quote.author}</span>
          )}
        </span>
      </button>
    </div>
  );
}
