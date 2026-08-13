"use client";

import { useState, useEffect } from "react";
import NepaliDate from "nepali-date-converter";

export function LiveClock() {
  const [time, setTime] = useState("");
  const [date, setDate] = useState("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();

      // Format time in 12-hour Nepali format
      const timeFormatter = new Intl.DateTimeFormat("ne-NP", {
        timeZone: "Asia/Kathmandu",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      });

      // Format date in Bikram Sambat
      const npDate = new NepaliDate();
      const bsDate = npDate.format("YYYY MMMM DD, ddd", "np");

      setTime(timeFormatter.format(now));
      setDate(bsDate);
    };

    // Initial update
    updateTime();

    // Update every second
    const interval = setInterval(updateTime, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="fixed safe-top safe-left z-30 rounded-full px-2 py-1 sm:px-4 sm:py-2 backdrop-blur-sm shadow-lg"
      style={{
        background: "rgba(30, 15, 5, 0.45)",
      }}
    >
      <div className="flex flex-col items-center gap-0.5">
        <div
          className="text-xs sm:text-lg font-mono font-semibold tabular-nums"
          style={{ color: "#f5ead7" }}
        >
          {time}
        </div>
        <div
          className="text-[8px] sm:text-xs font-[family-name:var(--font-noto-sans-devanagari)]"
          style={{ color: "rgba(245, 234, 215, 0.7)" }}
        >
          {date}
        </div>
      </div>
    </div>
  );
}
