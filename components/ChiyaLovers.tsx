"use client";

import { useState, useEffect } from "react";

interface ChiyaLoversProps {
  accent: string;
}

export function ChiyaLovers({ accent }: ChiyaLoversProps) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    // Generate or retrieve session ID for this tab
    let sessionId = sessionStorage.getItem("chiyapasal_session_id");
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      sessionStorage.setItem("chiyapasal_session_id", sessionId);
    }

    const updatePresence = async () => {
      try {
        const response = await fetch("/api/presence", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ sessionId }),
        });
        const data = await response.json();
        if (typeof data.count === 'number') {
          setCount(data.count);
        }
      } catch (error) {
        console.error("Failed to update presence:", error);
      }
    };

    // Initial heartbeat
    updatePresence();

    // Set up heartbeat interval every 15 seconds
    const intervalId = setInterval(updatePresence, 15000);

    return () => clearInterval(intervalId);
  }, []);

  return (
    <div
      className="fixed safe-top safe-right z-30 rounded-full px-1.5 py-1 sm:px-5 sm:py-3 backdrop-blur-[8px] shadow-lg flex items-center gap-1 sm:gap-3"
      style={{
        background: "rgba(0, 0, 0, 0.4)",
      }}
    >
      <div className="relative flex items-center justify-center">
        <div
          className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full transition-colors duration-300"
          style={{
            backgroundColor: accent,
            animation: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
          }}
        />
        <div
          className="absolute w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full transition-colors duration-300"
          style={{
            backgroundColor: accent,
            animation: "ping 2s cubic-bezier(0, 0, 0.2, 1) infinite",
          }}
        />
      </div>

      <div className="w-4 h-4 sm:w-6 sm:h-6 flex items-center justify-center">
        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full drop-shadow-sm">
          {/* Steam */}
          <path d="M9 7Q10 4 9 2" stroke="#f5ead7" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6" className="animate-pulse" />
          <path d="M13 6Q12 3 13 1" stroke="#f5ead7" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.6" className="animate-pulse" style={{ animationDelay: "0.5s" }} />
          
          {/* Saucer */}
          <ellipse cx="11" cy="20" rx="9" ry="2.5" fill="#f1f5f9" />
          <ellipse cx="11" cy="20" rx="7" ry="1.5" fill="#e2e8f0" />
          
          {/* Handle */}
          <path d="M17 11.5C20 11.5 21 12.5 21 14.5C21 16.5 19 17 17 17" stroke="#f1f5f9" strokeWidth="2" fill="none" />
          
          {/* Cup Body */}
          <path d="M4 10C4 16 6.5 19 11 19C15.5 19 18 16 18 10H4Z" fill="#f8fafc" />
          
          {/* Tea liquid */}
          <ellipse cx="11" cy="10" rx="7" ry="1.5" fill="#9a3412" />
        </svg>
      </div>

      <div className="flex flex-col items-start">
        <div
          className="text-[10px] sm:text-base font-bold font-[family-name:var(--font-noto-sans-devanagari)] whitespace-nowrap"
          style={{ color: "#f5ead7" }}
        >
          <span>~{count}</span>
          <span className="hidden sm:inline"> चिया प्रेमीहरू</span>
        </div>
      </div>

      <style jsx>{`
        @keyframes pulse {
          0%,
          100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }

        @keyframes ping {
          75%,
          100% {
            transform: scale(2);
            opacity: 0;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          div[style*="animation"] {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}
