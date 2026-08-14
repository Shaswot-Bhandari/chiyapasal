"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX, Maximize, Minimize, Share2, Check, MoreVertical } from "lucide-react";

interface ControlsOverlayProps {
  sceneId: string;
}

export function ControlsOverlay({ sceneId }: ControlsOverlayProps) {
  // Ambient Sound State
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.3);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Load saved ambient BG volume on mount (SSR safe)
  useEffect(() => {
    try {
      const saved = localStorage.getItem("chiyapasal_bg_volume");
      if (saved !== null) {
        const parsed = parseFloat(saved);
        if (!isNaN(parsed) && parsed >= 0 && parsed <= 1.0) {
          setVolume(parsed);
        }
      }
    } catch (e) {
      console.warn("Failed to read bg volume from localStorage:", e);
    }
  }, []);

  const changeBgVolume = (newVol: number) => {
    setVolume(newVol);
    try {
      localStorage.setItem("chiyapasal_bg_volume", newVol.toString());
    } catch (e) {
      console.warn("Failed to save bg volume to localStorage:", e);
    }
  };

  // Top Controls State
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showToast, setShowToast] = useState(false);

  // Mobile Menu State
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // --- Ambient Sound Logic ---
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.loop = true;
    }
    const audio = audioRef.current;
    
    // Set volume
    audio.volume = volume;

    const fadeOutAndSwitch = () => {
      audio.pause();
      audio.src = `/sounds/${sceneId}.mp3`;
      if (!isMuted) {
        audio.play().catch(e => console.warn("Ambient autoplay prevented:", e));
      }
    };

    fadeOutAndSwitch();
  }, [sceneId]); // Intentionally leaving out isMuted/volume to avoid restarting track

  // Handle Mute/Volume changes dynamically without restarting track
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      if (isMuted) {
        audioRef.current.pause();
      } else if (audioRef.current.src) {
        audioRef.current.play().catch(e => console.warn("Play prevented:", e));
      }
    }
  }, [isMuted, volume]);

  // --- Top Controls Logic ---
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
      }
    }
  };

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  };

  return (
    <>
      {/* ======================================================== */}
      {/* DESKTOP LAYOUT (sm and up) */}
      {/* ======================================================== */}
      <div className="hidden sm:block">
        
        {/* Ambient Sound (Top Left - below clock) */}
        <div className="fixed safe-top safe-left mt-16 sm:mt-20 z-50 group flex items-center">
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="w-12 h-12 flex items-center justify-center rounded-full bg-black/40 backdrop-blur-sm text-white/80 hover:text-white hover:bg-white/10 transition-all shadow-lg relative"
            title={isMuted ? "Unmute Ambient Sounds" : "Mute Ambient Sounds"}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            <span className="absolute -bottom-1 text-[9px] font-bold bg-white/20 px-1.5 py-0.5 rounded-full text-white/90">
              BG
            </span>
          </button>
          
          {/* Hover Volume Slider */}
          <div className="ml-3 opacity-0 w-0 overflow-hidden group-hover:w-32 group-hover:opacity-100 transition-all duration-300 ease-out flex items-center bg-black/40 backdrop-blur-sm rounded-full px-3 h-10">
             <input 
               type="range" 
               min="0" 
               max="1" 
               step="0.05"
               value={volume}
               onChange={(e) => {
                 const val = parseFloat(e.target.value);
                 changeBgVolume(val);
                 if (isMuted && val > 0) setIsMuted(false);
               }}
               className="w-full accent-white/80 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer"
             />
          </div>
        </div>

        {/* Top Controls (Top Right - below Chiya Lovers) */}
        <div className="fixed safe-top safe-right mt-16 sm:mt-20 z-50 flex flex-col gap-3">
          <button
            onClick={handleShare}
            className="w-12 h-12 flex items-center justify-center rounded-full bg-black/40 backdrop-blur-sm text-white/80 hover:text-white hover:bg-white/10 transition-all shadow-lg relative"
            title="Share"
          >
            {showToast ? <Check size={18} className="text-green-400" /> : <Share2 size={18} />}
            {/* Toast Notification */}
            <div className={`absolute right-full mr-3 bg-black/80 text-white text-sm px-3 py-1.5 rounded-lg whitespace-nowrap transition-all duration-300 ${showToast ? "opacity-100 translate-x-0" : "opacity-0 translate-x-4 pointer-events-none"}`}>
              Link copied!
            </div>
          </button>

          <button
            onClick={toggleFullscreen}
            className="w-12 h-12 flex items-center justify-center rounded-full bg-black/40 backdrop-blur-sm text-white/80 hover:text-white hover:bg-white/10 transition-all shadow-lg"
            title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
          >
            {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* MOBILE LAYOUT (Below sm) */}
      {/* ======================================================== */}
      <div className="sm:hidden fixed safe-top safe-right mt-12 z-50">
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="w-11 h-11 flex items-center justify-center rounded-full bg-black/40 backdrop-blur-[8px] text-white/90 transition-all shadow-lg border border-white/5"
        >
          <MoreVertical size={18} />
        </button>

        {/* Mobile Dropdown Menu */}
        {isMenuOpen && (
          <div className="absolute top-full right-0 mt-2 bg-black/60 backdrop-blur-md rounded-2xl p-4 w-48 shadow-2xl border border-white/10 flex flex-col gap-4 origin-top-right animate-in fade-in zoom-in-95 duration-200">
            
            {/* Ambient Sound Control */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-white/80 font-bold tracking-wider">BG SOUNDS</span>
                <button onClick={() => setIsMuted(!isMuted)} className="text-white/90 p-1">
                  {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
              </div>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.05"
                value={volume}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  changeBgVolume(val);
                  if (isMuted && val > 0) setIsMuted(false);
                }}
                className="w-full accent-white h-1 bg-white/20 rounded-lg appearance-none"
              />
            </div>

            <hr className="border-white/10" />

            {/* Share */}
            <button onClick={handleShare} className="flex items-center justify-between text-white/90 text-sm py-1">
              <span>{showToast ? "Copied!" : "Share Link"}</span>
              {showToast ? <Check size={16} className="text-green-400" /> : <Share2 size={16} />}
            </button>

            {/* Fullscreen (Often partially supported on iOS, but good for Android) */}
            <button onClick={toggleFullscreen} className="flex items-center justify-between text-white/90 text-sm py-1">
              <span>{isFullscreen ? "Exit" : "Fullscreen"}</span>
              {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
