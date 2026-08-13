"use client";

import { useEffect, useState } from "react";

export function MorningEffect({ mouseX = 0, mouseY = 0 }: { mouseX?: number; mouseY?: number }) {
  const [leaves, setLeaves] = useState<any[]>([]);
  const [birds, setBirds] = useState<any[]>([]);

  useEffect(() => {
    const leafColors = [
      "text-[#d97b3f]",
      "text-[#f4b942]",
      "text-[#8c9e5e]",
    ];

    // Reduced from 35 to 18 for performance
    const newLeaves = Array.from({ length: 18 }).map((_, i) => ({
      id: i,
      left: `${Math.random() * 100}%`,
      animationDuration: `${15 + Math.random() * 20}s`,
      animationDelay: `-${Math.random() * 30}s`,
      scale: 0.5 + Math.random() * 1.5,
      opacity: 0.15 + Math.random() * 0.35,
      swayDuration: `${3 + Math.random() * 4}s`,
      color: leafColors[Math.floor(Math.random() * leafColors.length)],
      isBurst: false,
    }));
    setLeaves(newLeaves);

    const newBirds = Array.from({ length: 4 }).map((_, i) => ({
      id: i,
      top: `${5 + Math.random() * 25}%`,
      animationDuration: `${30 + Math.random() * 40}s`,
      animationDelay: `-${Math.random() * 50}s`,
      scale: 0.2 + Math.random() * 0.4,
      opacity: 0.3 + Math.random() * 0.4,
      bobDuration: `${1.5 + Math.random() * 2}s`,
    }));
    setBirds(newBirds);
  }, []);

  const handleBurst = (id: number) => {
    setLeaves(prev => prev.map(leaf =>
      leaf.id === id ? { ...leaf, isBurst: true } : leaf
    ));
  };

  return (
    <>
      {/* Birds — non-interactive, behind content */}
      <div
        className="fixed inset-0 pointer-events-none z-[7] overflow-hidden"
        style={{
          transform: `translate(${mouseX * -0.6}%, ${mouseY * -0.6}%)`,
          transition: "transform 0.15s ease-out",
        }}
      >
        <div
          className="absolute top-0 left-0 bottom-0 w-[60vw] md:w-[45vw] overflow-hidden"
          style={{
            maskImage: "linear-gradient(to right, black 60%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(to right, black 60%, transparent 100%)",
            contain: "strict",
          }}
        >
          {birds.map((bird) => (
            <div
              key={`bird-${bird.id}`}
              className="absolute left-[-10vw]"
              style={{
                top: bird.top,
                transform: `scale(${bird.scale})`,
                opacity: bird.opacity,
                animation: `bird-fly ${bird.animationDuration} linear infinite`,
                animationDelay: bird.animationDelay,
                willChange: "transform",
              }}
            >
              <div style={{ animation: `bird-bob ${bird.bobDuration} ease-in-out infinite alternate`, willChange: "transform" }}>
                <svg width="60" height="30" viewBox="0 0 60 30" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-black/50">
                  <path d="M2 10C10 2 25 8 30 15C35 8 50 2 58 10C50 5 35 12 30 20C25 12 10 5 2 10Z" fill="currentColor" />
                </svg>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive leaves — ABOVE content */}
      <div
        className="fixed inset-0 pointer-events-none z-[25] overflow-hidden"
        style={{ contain: "layout style", transform: `translate(${mouseX * -0.9}%, ${mouseY * -0.9}%)`, transition: "transform 0.1s ease-out" }}
      >
        {leaves.map((leaf) => (
          <div
            key={`leaf-${leaf.id}`}
            className={`absolute top-[-10%] ${leaf.isBurst ? "pointer-events-none" : "pointer-events-auto cursor-pointer"}`}
            onMouseEnter={() => !leaf.isBurst && handleBurst(leaf.id)}
            onClick={(e) => { e.stopPropagation(); if (!leaf.isBurst) handleBurst(leaf.id); }}
            style={{
              left: leaf.left,
              transform: `scale(${leaf.scale}) translateZ(0)`,
              opacity: leaf.opacity,
              animation: `leaf-fall ${leaf.animationDuration} linear infinite`,
              animationDelay: leaf.animationDelay,
              willChange: "transform",
            }}
          >
            <div style={{ animation: `leaf-sway ${leaf.swayDuration} ease-in-out infinite alternate`, willChange: "transform" }}>
              {!leaf.isBurst ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" className={leaf.color}>
                  <path d="M12 2C12 2 19 6 19 12C19 18 12 22 12 22C12 22 5 18 5 12C5 6 12 2 12 2Z" />
                </svg>
              ) : (
                <div className="relative w-6 h-6 flex items-center justify-center">
                  {[...Array(6)].map((_, i) => (
                    <div
                      key={i}
                      className="absolute w-2 h-2 rounded-full bg-[#f4b942]"
                      style={{
                        "--tx": `${(Math.random() - 0.5) * 80}px`,
                        "--ty": `${(Math.random() - 0.5) * 80}px`,
                        animation: "leaf-burst-particle 0.6s ease-out forwards",
                      } as React.CSSProperties}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
