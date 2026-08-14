"use client";

import { scenes, type Scene } from "@/lib/scenes";

interface SceneSwitcherProps {
  currentScene: Scene;
  onSceneChange: (scene: Scene) => void;
}

export function SceneSwitcher({ currentScene, onSceneChange }: SceneSwitcherProps) {
  return (
    <div className="fixed top-16 sm:safe-top left-1/2 -translate-x-1/2 z-30">
      <div className="bg-black/40 backdrop-blur-sm rounded-full px-1 py-1 sm:px-2 sm:py-2 flex gap-1 sm:gap-2 shadow-lg">
        {scenes.map((scene) => (
          <button
            key={scene.id}
            onClick={() => onSceneChange(scene)}
            className={`
              px-2 py-1 sm:px-4 sm:py-2 rounded-full text-[11px] sm:text-base font-[family-name:var(--font-noto-sans-devanagari)] transition-all duration-300 relative min-h-[44px] flex items-center justify-center
              ${
                currentScene.id === scene.id
                  ? "bg-white text-black font-semibold"
                  : "text-white/80 hover:text-white hover:bg-white/10"
              }
            `}
            style={
              currentScene.id === scene.id
                ? {
                    boxShadow: `0 0 20px ${currentScene.accent}80`,
                  }
                : undefined
            }
          >
            {scene.labelNp}
            {currentScene.id === scene.id && (
              <div
                className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3/4 h-0.5 rounded-full transition-colors duration-300"
                style={{ backgroundColor: currentScene.accent }}
              />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
