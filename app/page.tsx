"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { scenes, type Scene } from "@/lib/scenes";
import { SceneSwitcher } from "@/components/SceneSwitcher";
import { NowPlaying } from "@/components/NowPlaying";
import { QuoteRotator } from "@/components/QuoteRotator";
import { LiveClock } from "@/components/LiveClock";
import { ChiyaLovers } from "@/components/ChiyaLovers";
import { MorningEffect } from "@/components/MorningEffect";
import { RainEffect } from "@/components/RainEffect";
import { StarsEffect } from "@/components/StarsEffect";
import { useYouTubePlayer } from "@/hooks/useYouTubePlayer";
import { SplashScreen } from "@/components/SplashScreen";
import { ControlsOverlay } from "@/components/ControlsOverlay";

export default function Home() {
  const [currentScene, setCurrentScene] = useState<Scene>(scenes[0]);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const {
    isPlaying,
    currentTrack,
    currentTime,
    duration,
    volume,
    isMuted,
    togglePlayPause,
    nextTrack,
    previousTrack,
    seekTo,
    setVolume,
    toggleMute,
    loadPlaylist,
    isReady,
  } = useYouTubePlayer(scenes[0].id);

  const handleSceneChange = (newScene: Scene) => {
    if (newScene.id === currentScene.id) return;


    setCurrentScene(newScene);

    // Load new playlist - this should happen on every scene change
    if (isReady) {
      loadPlaylist(newScene.id);
    } else {
      console.warn("⚠️ Player not ready yet, cannot load playlist");
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      switch (e.key) {
        case " ":
          e.preventDefault();
          togglePlayPause();
          break;
        case "ArrowLeft":
          e.preventDefault();
          previousTrack();
          break;
        case "ArrowRight":
          e.preventDefault();
          nextTrack();
          break;
        case "ArrowUp":
          e.preventDefault();
          setVolume(Math.min(100, volume + 10));
          break;
        case "ArrowDown":
          e.preventDefault();
          setVolume(Math.max(0, volume - 10));
          break;
        case "1":
          handleSceneChange(scenes[0]);
          break;
        case "2":
          handleSceneChange(scenes[1]);
          break;
        case "3":
          handleSceneChange(scenes[2]);
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [togglePlayPause, previousTrack, nextTrack, volume, setVolume, currentScene]); // dependencies included to ensure fresh closures

  const handleMouseMove = (e: React.MouseEvent) => {
    // Calculate mouse position relative to center of screen (-1 to 1)
    const x = (e.clientX / window.innerWidth) * 2 - 1;
    const y = (e.clientY / window.innerHeight) * 2 - 1;
    setMousePos({ x, y });
  };

  return (
    <div
      className="relative min-h-dvh w-full overflow-hidden transition-colors duration-300"
      style={{ "--accent": currentScene.accent } as React.CSSProperties}
      onMouseMove={handleMouseMove}
    >
      <SplashScreen isReady={isReady} />
      <ControlsOverlay sceneId={currentScene.id} />

      {/* Hidden YouTube Player (runs in background) */}
      <div className="fixed -left-[9999px] top-0 opacity-0 pointer-events-none w-1 h-1 overflow-hidden z-[-1]">
        <div id="youtube-player" />
      </div>

      {/* All Background Images - Preloaded and Stacked */}
      {scenes.map((scene) => (
        <div
          key={scene.id}
          className="absolute inset-[-5%] transition-all duration-[1500ms] ease-out pointer-events-none"
          style={{
            opacity: currentScene.id === scene.id ? 1 : 0,
            transform: `scale(${currentScene.id === scene.id ? 1 : 1.05})`,
            zIndex: currentScene.id === scene.id ? 1 : 0,
          }}
        >
          <div
             className="absolute inset-0 w-full h-full"
             style={{
               transform: `translate(${mousePos.x * -1.5}%, ${mousePos.y * -1.5}%)`,
               transition: "transform 0.1s ease-out",
             }}
          >
            {/* Wide image for landscape */}
            <Image
              src={scene.bgImage}
              alt={scene.labelEn}
              fill
              sizes="100vw"
              priority
              className="object-cover bg-wide"
              quality={100}
            />
            {/* Mobile image for portrait */}
            <Image
              src={scene.bgImageMobile}
              alt={scene.labelEn}
              fill
              sizes="100vw"
              priority
              className="object-cover bg-mobile"
              quality={100}
            />
          </div>
        </div>
      ))}

      {/* Permanent Vignette Overlay - for readability */}
      <div
        className="absolute inset-0 z-[5] pointer-events-none"
        style={{
          background:
            "linear-gradient(to bottom, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.1) 30%, rgba(0,0,0,0.1) 70%, rgba(0,0,0,0.55) 100%)",
        }}
      />

      {/* Film Grain Overlay */}
      <div
        className="absolute inset-0 z-[6] pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
          opacity: 0.3,
          mixBlendMode: "overlay",
        }}
      />

      {/* Weather Effects - conditionally rendered based on scene */}
      {currentScene.id === "morning" && <MorningEffect mouseX={mousePos.x} mouseY={mousePos.y} />}
      {currentScene.id === "rain" && <RainEffect mouseX={mousePos.x} mouseY={mousePos.y} />}
      {currentScene.id === "night" && <StarsEffect mouseX={mousePos.x} mouseY={mousePos.y} />}

      {/* Live Clock (top-left) */}
      <LiveClock />

      {/* Scene Switcher (top-center) */}
      <SceneSwitcher currentScene={currentScene} onSceneChange={handleSceneChange} />

      {/* Chiya Lovers Counter (top-right) */}
      <ChiyaLovers accent={currentScene.accent} />

      {/* Text Content - positioned in upper third */}
      <div className="relative z-20 flex flex-col items-center justify-start min-h-screen pt-[12vh] sm:pt-[18vh] md:pt-[24vh] lg:pt-[28vh] px-4 pb-48 pointer-events-none">
        <div className="text-center">
          <h1
            className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl xl:text-9xl 2xl:text-[10rem] font-[family-name:var(--font-yatra-one)] text-white mb-2 sm:mb-4 transition-opacity duration-300"
            style={{ textShadow: "0 2px 12px rgba(0,0,0,0.4)" }}
          >
            {currentScene.labelNp}
          </h1>
          <p
            className="text-xs sm:text-base md:text-xl lg:text-2xl font-[family-name:var(--font-noto-sans-devanagari)] text-white/95 transition-opacity duration-300"
            style={{ textShadow: "0 2px 12px rgba(0,0,0,0.4)" }}
          >
            {currentScene.labelEn}
          </p>
        </div>
      </div>

      {/* Quote + Now Playing, pinned together at the bottom */}
      <div className="fixed bottom-0 left-0 right-0 z-30 flex flex-col items-center safe-bottom pb-2 sm:pb-3 pt-1 pointer-events-none max-h-[50dvh]">
        <div className="pointer-events-auto flex flex-col items-center w-full px-2 sm:px-4 gap-2 sm:gap-4 xl:max-w-3xl xl:mx-auto overflow-hidden">
          <QuoteRotator />
          {isReady && (
            <NowPlaying
              isPlaying={isPlaying}
              currentTrack={currentTrack}
              playlistLabel={currentScene.playlistLabel}
              currentTime={currentTime}
              duration={duration}
              accent={currentScene.accent}
              volume={volume}
              isMuted={isMuted}
              onTogglePlayPause={togglePlayPause}
              onPrevious={previousTrack}
              onNext={nextTrack}
              onSeek={seekTo}
              onVolumeChange={setVolume}
              onToggleMute={toggleMute}
            />
          )}
          <a
            href="https://www.instagram.com/shaswot.b_/"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 text-[11px] sm:text-xs text-white/70 hover:text-white transition-colors duration-200 font-[family-name:var(--font-noto-sans-devanagari)]"
            style={{ textShadow: "0 1px 6px rgba(0,0,0,0.8)" }}
          >
            Made with ❤️ by Shaswot
          </a>
        </div>
      </div>
    </div>
  );
}
