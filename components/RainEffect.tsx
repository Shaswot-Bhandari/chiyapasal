"use client";

import { useEffect, useState, useCallback } from "react";

interface Raindrop {
  id: number;
  left: number;
  duration: number;
  delay: number;
}

interface LensDrop {
  id: number;
  left: number;
  top: number;
  size: number;
  speed: number;
  status: "idle" | "splashing" | "gone";
}

interface LightningBolt {
  id: number;
  leftPercent: number;
  topPercent: number;
  pathD: string;
}

// Generate a jagged lightning path that goes DOWNWARD from click
function generateLightningPath(): string {
  let x = 0;
  let y = 0;
  let path = `M ${x} ${y}`;
  const segments = 8 + Math.floor(Math.random() * 4);
  for (let i = 0; i < segments; i++) {
    const dx = (Math.random() - 0.5) * 50;
    const dy = 20 + Math.random() * 25;
    x += dx;
    y += dy;
    path += ` L ${x} ${y}`;
  }
  return path;
}

export function RainEffect({ mouseX = 0, mouseY = 0 }: { mouseX?: number; mouseY?: number }) {
  const [raindrops, setRaindrops] = useState<Raindrop[]>([]);
  const [lensDrops, setLensDrops] = useState<LensDrop[]>([]);
  const [bolts, setBolts] = useState<LightningBolt[]>([]);
  const [flashOpacity, setFlashOpacity] = useState(0);

  const triggerLightning = useCallback((xPercent: number, yPercent: number) => {
    const newBolt: LightningBolt = {
      id: Date.now() + Math.random(),
      leftPercent: xPercent,
      topPercent: yPercent,
      pathD: generateLightningPath(),
    };
    setBolts(prev => [...prev, newBolt]);
    setFlashOpacity(0.2);
    setTimeout(() => setFlashOpacity(0), 120);
    setTimeout(() => {
      setBolts(prev => prev.filter(b => b.id !== newBolt.id));
    }, 600);
  }, []);

  useEffect(() => {
    // Reduced from 60-80 to 40-50 raindrops
    const drops: Raindrop[] = [];
    const dropCount = 40 + Math.floor(Math.random() * 11);
    for (let i = 0; i < dropCount; i++) {
      drops.push({
        id: i,
        left: Math.random() * 100,
        duration: 0.5 + Math.random() * 0.7,
        delay: Math.random() * 2,
      });
    }
    setRaindrops(drops);

    // Reduced from 12 to 8 lens drops, NO backdrop-filter
    const lens: LensDrop[] = [];
    for (let i = 0; i < 8; i++) {
      lens.push({
        id: i,
        left: 5 + Math.random() * 90,
        top: 5 + Math.random() * 75,
        size: 30 + Math.random() * 30,
        speed: 14 + Math.random() * 16,
        status: "idle",
      });
    }
    setLensDrops(lens);

    return () => {
      setRaindrops([]);
      setLensDrops([]);
    };
  }, []);

  // Lightning strikes FROM the click point downward
  const handleBackgroundClick = (e: React.MouseEvent) => {
    const xPercent = (e.clientX / window.innerWidth) * 100;
    const yPercent = (e.clientY / window.innerHeight) * 100;
    triggerLightning(xPercent, yPercent);
  };

  // Splash animation then remove
  const handleWipeDrop = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    setLensDrops(prev => prev.map(d => d.id === id ? { ...d, status: "splashing" as const } : d));
    setTimeout(() => {
      setLensDrops(prev => prev.map(d => d.id === id ? { ...d, status: "gone" as const } : d));
    }, 500);
  };

  return (
    <>
      {/* Falling rain — non-interactive */}
      <div
        className="absolute inset-0 z-[7] pointer-events-none overflow-hidden"
        style={{ contain: "strict", transform: `translate(${mouseX * -0.7}%, ${mouseY * -0.7}%)`, transition: "transform 0.1s ease-out" }}
      >
        {raindrops.map((drop) => (
          <div
            key={drop.id}
            className="raindrop"
            style={{
              left: `${drop.left}%`,
              animationDuration: `${drop.duration}s`,
              animationDelay: `${drop.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Lightning bolts — spawn from click point downward */}
      <div className="fixed inset-0 z-[35] pointer-events-none overflow-hidden">
        {bolts.map(bolt => (
          <svg
            key={bolt.id}
            className="absolute"
            style={{
              left: `${bolt.leftPercent}%`,
              top: `${bolt.topPercent}%`,
              width: "120px",
              height: "50vh",
              transform: "translate(-50%, 0)",
              overflow: "visible",
            }}
            viewBox="-60 0 120 300"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d={bolt.pathD}
              stroke="white"
              strokeWidth="3"
              strokeLinecap="round"
              fill="none"
              style={{
                filter: "drop-shadow(0 0 6px rgba(180,160,255,0.9)) drop-shadow(0 0 16px rgba(160,140,255,0.5))",
                animation: "lightning-flash 0.6s ease-out forwards",
              }}
            />
            <path
              d={bolt.pathD}
              stroke="rgba(200,180,255,0.4)"
              strokeWidth="7"
              strokeLinecap="round"
              fill="none"
              style={{
                filter: "blur(3px)",
                animation: "lightning-flash 0.6s ease-out forwards",
              }}
            />
          </svg>
        ))}

        {/* Ambient flash */}
        <div
          className="absolute inset-0"
          style={{
            background: "linear-gradient(180deg, rgba(200,180,255,0.25) 0%, transparent 50%)",
            opacity: flashOpacity,
            transition: "opacity 120ms ease-out",
          }}
        />
      </div>

      {/* Background click-catcher for lightning */}
      <div
        className="fixed inset-0 z-[25] cursor-pointer"
        style={{ background: "transparent" }}
        onClick={handleBackgroundClick}
      />

      {/* Interactive lens drops — NO backdrop-filter, uses gradient/border for visuals */}
      <div className="fixed inset-0 pointer-events-none z-[26] overflow-hidden">
        {lensDrops.map(drop => {
          if (drop.status === "gone") return null;
          
          if (drop.status === "splashing") {
            // Water splash burst animation
            return (
              <div
                key={`lens-${drop.id}`}
                className="absolute pointer-events-none"
                style={{
                  left: `${drop.left}%`,
                  top: `${drop.top}%`,
                  width: `${drop.size}px`,
                  height: `${drop.size}px`,
                }}
              >
                {[...Array(8)].map((_, i) => (
                  <div
                    key={i}
                    className="absolute rounded-full"
                    style={{
                      width: `${3 + Math.random() * 4}px`,
                      height: `${3 + Math.random() * 4}px`,
                      left: "50%",
                      top: "50%",
                      background: "radial-gradient(circle, rgba(200,220,240,0.6), rgba(200,220,240,0.2))",
                      "--tx": `${(Math.random() - 0.5) * 100}px`,
                      "--ty": `${(Math.random() - 0.5) * 100}px`,
                      animation: "water-splash 0.5s ease-out forwards",
                    } as React.CSSProperties}
                  />
                ))}
              </div>
            );
          }

          // Idle drop — visible, interactive, NO backdrop-filter
          return (
            <div
              key={`lens-${drop.id}`}
              className="absolute rounded-[50%] pointer-events-auto cursor-pointer"
              onMouseEnter={(e) => handleWipeDrop(e, drop.id)}
              onClick={(e) => handleWipeDrop(e, drop.id)}
              style={{
                left: `${drop.left}%`,
                top: `${drop.top}%`,
                width: `${drop.size}px`,
                height: `${drop.size * 1.4}px`,
                background: "radial-gradient(ellipse at 30% 25%, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.12) 35%, rgba(180,200,220,0.06) 65%, transparent 100%)",
                border: "1px solid rgba(255,255,255,0.18)",
                boxShadow: "0 2px 8px rgba(180,200,220,0.15), inset 0 -2px 4px rgba(255,255,255,0.08)",
                animation: `lens-slide ${drop.speed}s linear infinite`,
                willChange: "transform",
              }}
            />
          );
        })}
      </div>

      <style jsx>{`
        .raindrop {
          position: absolute;
          top: -10vh;
          width: 1.5px;
          height: 30px;
          background: linear-gradient(to bottom, rgba(255, 255, 255, 0), rgba(200, 220, 240, 0.6), rgba(200, 220, 240, 0.3));
          animation: fall linear infinite;
          will-change: transform;
        }
        @keyframes fall {
          0% { transform: translateY(0); opacity: 0; }
          10% { opacity: 0.6; }
          90% { opacity: 0.6; }
          100% { transform: translateY(120vh); opacity: 0; }
        }
        @keyframes lens-slide {
          0% { transform: translateY(0); }
          100% { transform: translateY(100vh); }
        }
        @media (prefers-reduced-motion: reduce) {
          .raindrop { animation: none; opacity: 0.2; }
        }
      `}</style>
    </>
  );
}
