"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { quotes, getRandomQuote, type Quote } from "@/lib/quotes";

const ROTATE_INTERVAL_MS = 12000;
const FADE_MS = 400;

// Marquee component for long quotes
function MarqueeQuote({ children }: { children: React.ReactNode }) {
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

      outer.offsetHeight;
      const outerWidth = outer.clientWidth;
      const innerWidth = inner.scrollWidth;
      setOverflows(innerWidth > outerWidth + 10);
    };

    let rafId: number;
    const scheduleCheck = () => {
      rafId = requestAnimationFrame(() => {
        requestAnimationFrame(checkOverflow);
      });
    };

    setTimeout(scheduleCheck, 100);

    const resizeObserver = new ResizeObserver(() => {
      setTimeout(scheduleCheck, 10);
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
    ? Math.max(8, Math.min(20, innerRef.current.scrollWidth / 30))
    : 12;

  return (
    <div ref={outerRef} className="relative overflow-hidden w-full">
      {shouldAnimate ? (
        <div
          className="inline-flex whitespace-nowrap"
          style={{
            animation: `marquee-quote ${duration}s linear infinite`,
            animationDelay: "1s",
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
        <span ref={innerRef} className="block">
          {children}
        </span>
      )}

      {shouldAnimate && (
        <style>{`
          @keyframes marquee-quote {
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

export function QuoteRotator() {
  const [quote, setQuote] = useState<Quote>(quotes[0]);
  const [visible, setVisible] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [lastReset, setLastReset] = useState(Date.now());
  const [quoteLength, setQuoteLength] = useState<'short' | 'medium' | 'long'>('medium');

  const showNextQuote = useCallback(() => {
    setVisible(false);
    setTimeout(() => {
      const newQuote = getRandomQuote(quote.text);
      setQuote(newQuote);
      setVisible(true);
      
      // Calculate quote length for dynamic sizing (desktop only)
      const totalLength = newQuote.text.length + (newQuote.author?.length || 0);
      if (totalLength < 30) {
        setQuoteLength('short');
      } else if (totalLength < 60) {
        setQuoteLength('medium');
      } else {
        setQuoteLength('long');
      }
    }, FADE_MS);
  }, [quote]);

  useEffect(() => {
    setMounted(true);
    const initialQuote = getRandomQuote();
    setQuote(initialQuote);
    
    // Set initial quote length
    const totalLength = initialQuote.text.length + (initialQuote.author?.length || 0);
    if (totalLength < 30) {
      setQuoteLength('short');
    } else if (totalLength < 60) {
      setQuoteLength('medium');
    } else {
      setQuoteLength('long');
    }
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

  // Dynamic font size based on quote length (desktop only)
  const textSizeClass = {
    short: 'sm:text-lg',     // Larger for short quotes
    medium: 'sm:text-base',  // Normal for medium quotes
    long: 'sm:text-sm',      // Smaller for long quotes
  }[quoteLength];

  return (
    <div className="relative z-20 flex justify-center mb-3 px-4 w-full">
      <button
        onClick={handleClick}
        className={`flex items-center gap-3 px-5 py-3 rounded-full max-w-[90vw] sm:max-w-[min(600px,80vw)] cursor-pointer transition-all active:scale-95 text-left`}
        style={{
          background: "rgba(0,0,0,0.35)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
          opacity: visible ? 1 : 0,
          transitionDuration: `${FADE_MS}ms`,
          width: 'fit-content',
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

        <MarqueeQuote>
          <span
            className={`font-[family-name:var(--font-noto-sans-devanagari)] text-sm ${textSizeClass} leading-snug`}
            style={{ color: "#f5ead7" }}
          >
            {quote.text}
            {quote.author && (
              <span className="opacity-60 text-xs sm:text-sm ml-1.5">— {quote.author}</span>
            )}
          </span>
        </MarqueeQuote>
      </button>
    </div>
  );
}
