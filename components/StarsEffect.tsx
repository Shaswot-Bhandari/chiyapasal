"use client";

import { useEffect, useState, useCallback } from "react";

interface Star {
  id: number;
  left: number;
  top: number;
  duration: number;
  delay: number;
  size: number;
}

interface Firefly {
  id: number;
  left: number;
  bottom: number;
  size: number;
  delay: number;
  duration: number;
  scatterX: number;
  scatterY: number;
  scattered: boolean;
}

interface ShootingStar {
  id: number;
  left: number;
  top: number;
}

export function StarsEffect({ mouseX = 0, mouseY = 0 }: { mouseX?: number; mouseY?: number }) {
  const [stars, setStars] = useState<Star[]>([]);
  const [fireflies, setFireflies] = useState<Firefly[]>([]);
  const [shootingStars, setShootingStars] = useState<ShootingStar[]>([]);

  const spawnShootingStar = useCallback((xPercent?: number, yPercent?: number) => {
    const newStar: ShootingStar = {
      id: Date.now() + Math.random(),
      left: xPercent !== undefined ? xPercent : 70 + Math.random() * 25,
      top: yPercent !== undefined ? yPercent : Math.random() * 15,
    };
    setShootingStars(prev => [...prev, newStar]);
    setTimeout(() => {
      setShootingStars(prev => prev.filter(s => s.id !== newStar.id));
    }, 1200);
  }, []);

  useEffect(() => {
    // Reduced stars from 38-45 to 25-30
    const starArray: Star[] = [];
    const starCount = 25 + Math.floor(Math.random() * 6);
    for (let i = 0; i < starCount; i++) {
      starArray.push({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        duration: 2 + Math.random() * 2,
        delay: Math.random() * 4,
        size: 2.5 + Math.random() * 1.5,
      });
    }
    setStars(starArray);

    // Reduced fireflies from 25 to 15
    const flyArray: Firefly[] = [];
    for (let i = 0; i < 15; i++) {
      flyArray.push({
        id: i,
        left: Math.random() * 100,
        bottom: Math.random() * 30,
        size: 2 + Math.random() * 3,
        delay: Math.random() * 5,
        duration: 4 + Math.random() * 4,
        scatterX: (Math.random() - 0.5) * 200,
        scatterY: (Math.random() - 0.5) * 200,
        scattered: false,
      });
    }
    setFireflies(flyArray);

    const interval = setInterval(() => {
      spawnShootingStar();
    }, 30000);

    return () => {
      setStars([]);
      setFireflies([]);
      clearInterval(interval);
    };
  }, [spawnShootingStar]);

  // Click spawns shooting star FROM the click point
  const handleSkyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const xPercent = (e.clientX / window.innerWidth) * 100;
    const yPercent = (e.clientY / window.innerHeight) * 100;
    spawnShootingStar(xPercent, yPercent);
  };

  const handleFireflyInteract = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    setFireflies(prev => prev.map(f =>
      f.id === id ? { ...f, scattered: true, scatterX: (Math.random() - 0.5) * 200, scatterY: (Math.random() - 0.5) * 200 } : f
    ));
    setTimeout(() => {
      setFireflies(prev => prev.map(f => f.id === id ? { ...f, scattered: false } : f));
    }, 2000);
  };

  return (
    <>
      {/* Twinkling stars — non-interactive */}
      <div
        className="absolute z-[7] pointer-events-none overflow-hidden stars-container"
        style={{ contain: "strict", transform: `translate(${mouseX * -0.5}%, ${mouseY * -0.5}%)`, transition: "transform 0.15s ease-out" }}
      >
        {stars.map((star) => (
          <div
            key={star.id}
            className="star"
            style={{
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              animationDuration: `${star.duration}s`,
              animationDelay: `${star.delay}s`,
            }}
          />
        ))}
      </div>

      {/* Shooting stars — spawns FROM click point, moves diagonally */}
      <div className="fixed inset-0 z-[8] pointer-events-none overflow-hidden">
        {shootingStars.map(s => (
          <div
            key={s.id}
            className="absolute"
            style={{
              left: `${s.left}%`,
              top: `${s.top}%`,
              animation: "shooting-star 1.2s linear forwards",
              willChange: "transform, opacity",
            }}
          >
            <div className="w-[3px] h-[3px] bg-white rounded-full" style={{ boxShadow: "0 0 8px 3px rgba(255,255,255,0.8)" }} />
            <div
              className="absolute top-1/2 left-full h-[1.5px] -translate-y-1/2"
              style={{ width: "100px", background: "linear-gradient(to right, rgba(255,255,255,0.8), transparent)" }}
            />
          </div>
        ))}
      </div>

      {/* Sky click-catcher — ABOVE content */}
      <div
        className="fixed top-0 left-0 w-[58%] h-[47%] sm:w-[67%] sm:h-[44%] z-[25] cursor-pointer"
        onClick={handleSkyClick}
        style={{ background: "transparent" }}
      />

      {/* Fireflies — simplified glow, ABOVE content */}
      <div className="fixed bottom-0 left-0 w-full h-[40%] pointer-events-none z-[25] overflow-hidden">
        {fireflies.map(f => (
          <div
            key={f.id}
            className="absolute pointer-events-auto cursor-pointer"
            style={{
              left: `${f.left}%`,
              bottom: `${f.bottom}%`,
              padding: "16px",
              margin: "-16px",
              transform: f.scattered ? `translate(${f.scatterX}px, ${f.scatterY}px) translateZ(0)` : "translate(0, 0) translateZ(0)",
              transition: f.scattered ? "transform 0.6s ease-out" : "transform 2s ease-in-out",
              willChange: "transform",
            }}
            onMouseEnter={(e) => !f.scattered && handleFireflyInteract(e, f.id)}
            onClick={(e) => !f.scattered && handleFireflyInteract(e, f.id)}
          >
            <div
              className="rounded-full"
              style={{
                width: `${f.size}px`,
                height: `${f.size}px`,
                backgroundColor: "#d4ff4d",
                boxShadow: "0 0 6px 2px #d4ff4d",
                animation: `firefly-wander ${f.duration}s ease-in-out infinite alternate`,
                animationDelay: `${f.delay}s`,
                willChange: "transform, opacity",
              }}
            />
          </div>
        ))}
      </div>

      <style jsx>{`
        .stars-container {
          top: 0;
          left: 0;
          width: 58%;
          height: 47%;
        }
        @media (min-width: 640px) {
          .stars-container {
            width: 67%;
            height: 44%;
          }
        }
        .star {
          position: absolute;
          background: white;
          border-radius: 50%;
          box-shadow: 0 0 4px rgba(255, 255, 255, 0.7);
          animation: twinkle ease-in-out infinite;
          will-change: opacity;
        }
        @keyframes twinkle {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .star { animation: none; opacity: 0.5; }
        }
      `}</style>
    </>
  );
}
