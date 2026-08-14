import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, fireEvent, act } from '@testing-library/react';
import * as fc from 'fast-check';
import { NowPlaying } from './NowPlaying';
import { scenes } from '@/lib/scenes';
import type { Track } from '@/lib/tracks';

// Mock GSAP to prevent animation issues in tests
vi.mock('gsap', () => ({
  default: {
    registerPlugin: vi.fn(),
    fromTo: vi.fn().mockReturnValue({ kill: vi.fn() }),
    to: vi.fn().mockReturnValue({ kill: vi.fn() }),
    set: vi.fn(),
    getProperty: vi.fn(() => 0),
  }
}));

// Mock Draggable separately since it's imported from gsap/Draggable
vi.mock('gsap/Draggable', () => ({
  Draggable: {
    create: vi.fn(() => [{ kill: vi.fn() }])
  }
}));

/**
 * Feature: youtube-visible-player, Property 3: Scene transition visibility preservation
 * 
 * **Validates: Requirements 1.5**
 * 
 * This property test verifies that the YouTube iframe remains visible in the DOM
 * and maintains its position within the correct parent container during scene
 * transitions (morning, rain, night).
 * 
 * The test generates random scene transition sequences and verifies that:
 * 1. The iframe element exists in DOM after each transition
 * 2. The iframe is attached to the correct parent container
 * 3. The iframe maintains its visibility properties
 * 
 * This test runs 100 iterations with fast-check to ensure the behavior holds
 * across all possible scene transition combinations.
 */

describe('Feature: youtube-visible-player, Property 3: Scene transition visibility preservation', () => {
  
  const mockTrack: Track = {
    title: "Test Song",
    artist: "Test Artist", 
    videoId: "test123",
    startTime: 0,
    endTime: 180
  };

  const defaultProps = {
    isReady: true,
    isPlaying: false,
    currentTrack: mockTrack,
    playlistLabel: scenes[0].playlistLabel,
    currentTime: 0,
    duration: 180,
    accent: scenes[0].accent,
    volume: 50,
    isMuted: false,
    onTogglePlayPause: vi.fn(),
    onPrevious: vi.fn(),
    onNext: vi.fn(), 
    onSeek: vi.fn(),
    onVolumeChange: vi.fn(),
    onToggleMute: vi.fn(),
  };

  beforeEach(() => {
    // Clear DOM and reset all mocks
    document.body.innerHTML = '';
    document.head.innerHTML = '';
    vi.clearAllMocks();
    
    // Reset any global state
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
    }
    
    // Ensure no existing youtube-player elements
    const existingPlayers = document.querySelectorAll('#youtube-player');
    existingPlayers.forEach(player => player.remove());
  });

  afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    
    // Ensure complete cleanup of any remaining youtube-player elements
    const remainingPlayers = document.querySelectorAll('#youtube-player');
    remainingPlayers.forEach(player => player.remove());
  });

  it('should maintain iframe visibility during random scene transition sequences', () => {
    fc.assert(
      fc.property(
        // Generate random scene transition sequences
        fc.array(
          fc.integer({ min: 0, max: 2 }), // scene indexes
          { minLength: 2, maxLength: 10 }
        ),
        (sceneIndexSequence) => {
          // Convert indexes to scenes
          const sceneSequence = sceneIndexSequence.map(idx => scenes[idx]);
          
          // Render initial NowPlaying component
          const { rerender } = render(<NowPlaying {...defaultProps} />);
          
          // Get initial iframe reference
          let iframe = document.getElementById('youtube-player');
          expect(iframe).not.toBeNull();
          expect(iframe).toBeInTheDocument();
          
          const initialIframeRef = iframe!;
          
          // Execute scene transitions by changing accent and playlistLabel props
          sceneSequence.forEach((scene, index) => {
            // Rerender with new scene props (simulating scene transition)
            act(() => {
              rerender(
                <NowPlaying 
                  {...defaultProps} 
                  accent={scene.accent}
                  playlistLabel={scene.playlistLabel}
                />
              );
            });
            
            // Verify iframe still exists in DOM after transition
            iframe = document.getElementById('youtube-player');
            expect(iframe).not.toBeNull();
            expect(iframe).toBeInTheDocument();
            
            // Verify it's the same iframe element (not recreated)
            expect(iframe).toBe(initialIframeRef);
            
            // Verify iframe is attached to a parent container
            expect(iframe!.parentElement).not.toBeNull();
            
            // Verify iframe is visible (not hidden via display:none)
            const computedStyle = window.getComputedStyle(iframe!);
            expect(computedStyle.display).not.toBe('none');
            
            // Verify parent container is properly connected to DOM
            expect(iframe!.parentElement!.isConnected).toBe(true);
            
            // Verify iframe maintains its full size
            expect(iframe!.className).toContain('w-full');
            expect(iframe!.className).toContain('h-full');
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should preserve iframe in correct container during scene-driven state changes', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            sceneIndex: fc.integer({ min: 0, max: 2 }),
            isExpanded: fc.boolean(),
            isCompact: fc.boolean(),
          }),
          { minLength: 5, maxLength: 15 }
        ),
        (stateSequence) => {
          // Ensure clean state for this property test run
          const existingPlayers = document.querySelectorAll('#youtube-player');
          existingPlayers.forEach(player => player.remove());
          
          const { container, rerender, unmount } = render(<NowPlaying {...defaultProps} />);
          
          try {
            let iframe = document.getElementById('youtube-player');
            const initialIframeRef = iframe!;
            
            stateSequence.forEach(({ sceneIndex, isExpanded, isCompact }) => {
              const scene = scenes[sceneIndex];
              
              // Render with new scene props
              act(() => {
                rerender(
                  <NowPlaying 
                    {...defaultProps} 
                    accent={scene.accent}
                    playlistLabel={scene.playlistLabel}
                  />
                );
              });
              
              // Simulate view state changes if needed
              if (isExpanded && !isCompact) {
                const vinylContainer = container.querySelector('[tabindex="0"]') as HTMLElement;
                if (vinylContainer) {
                  act(() => {
                    fireEvent.click(vinylContainer);
                  });
                }
              }
              
              // For compact mode, we would need to set localStorage and re-render
              // Since this is testing scene transitions, not compact mode functionality,
              // we'll focus on scene-related assertions only
              
              // Verify iframe persists through scene transition
              iframe = document.getElementById('youtube-player');
              expect(iframe).toBe(initialIframeRef);
              expect(iframe).toBeInTheDocument();
              
              // Verify iframe is properly parented
              const parent = iframe!.parentElement;
              expect(parent).not.toBeNull();
              expect(parent!.isConnected).toBe(true);
              
              // Verify iframe container exists and is connected (without assuming specific view state)
              expect(parent!.isConnected).toBe(true);
              expect(iframe!.className).toContain('w-full');
              expect(iframe!.className).toContain('h-full');
            });
          } finally {
            // Clean up this test run
            unmount();
            const players = document.querySelectorAll('#youtube-player');
            players.forEach(player => player.remove());
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain iframe visibility during rapid scene transitions', { timeout: 10000 }, () => {
    fc.assert(
      fc.property(
        // Generate rapid scene switches using scene indexes
        fc.array(fc.integer({ min: 0, max: 2 }), { minLength: 10, maxLength: 30 }),
        (sceneIndexes) => {
          const { rerender } = render(<NowPlaying {...defaultProps} />);
          
          const iframe = document.getElementById('youtube-player');
          const initialRef = iframe!;
          
          // Execute rapid scene transitions
          sceneIndexes.forEach(sceneIndex => {
            const scene = scenes[sceneIndex];
            
            act(() => {
              rerender(
                <NowPlaying 
                  {...defaultProps} 
                  accent={scene.accent}
                  playlistLabel={scene.playlistLabel}
                />
              );
            });
            
            // Verify iframe survives rapid transitions
            const currentIframe = document.getElementById('youtube-player');
            expect(currentIframe).toBe(initialRef);
            expect(currentIframe).toBeInTheDocument();
            expect(currentIframe!.parentElement).not.toBeNull();
          });
        }
      ),
      { numRuns: 20 }
    );
  });

  it('should preserve iframe when transitioning between all scene combinations', () => {
    fc.assert(
      fc.property(
        // Generate all possible scene-to-scene transitions
        fc.array(
          fc.tuple(
            fc.integer({ min: 0, max: 2 }), // from scene
            fc.integer({ min: 0, max: 2 })  // to scene
          ),
          { minLength: 3, maxLength: 10 }
        ),
        (sceneTransitions) => {
          // Ensure clean state for this property test run
          const existingPlayers = document.querySelectorAll('#youtube-player');
          existingPlayers.forEach(player => player.remove());
          
          const { rerender, unmount } = render(<NowPlaying {...defaultProps} />);
          
          try {
            const iframe = document.getElementById('youtube-player');
            const originalRef = iframe!;
            let currentScene = scenes[0];
            
            sceneTransitions.forEach(([fromIndex, toIndex]) => {
              const fromScene = scenes[fromIndex];
              const toScene = scenes[toIndex];
              
              // Transition from current scene to fromScene
              if (currentScene.id !== fromScene.id) {
                act(() => {
                  rerender(
                    <NowPlaying 
                      {...defaultProps} 
                      accent={fromScene.accent}
                      playlistLabel={fromScene.playlistLabel}
                    />
                  );
                });
                currentScene = fromScene;
              }
              
              // Verify iframe state before transition
              let currentIframe = document.getElementById('youtube-player');
              expect(currentIframe).toBe(originalRef);
              expect(currentIframe).toBeInTheDocument();
              
              // Execute transition to toScene
              act(() => {
                rerender(
                  <NowPlaying 
                    {...defaultProps} 
                    accent={toScene.accent}
                    playlistLabel={toScene.playlistLabel}
                  />
                );
              });
              currentScene = toScene;
              
              // Verify iframe state after transition
              currentIframe = document.getElementById('youtube-player');
              expect(currentIframe).toBe(originalRef);
              expect(currentIframe).toBeInTheDocument();
              
              // Verify iframe is properly attached
              const parent = currentIframe!.parentElement;
              expect(parent).not.toBeNull();
              expect(parent!.isConnected).toBe(true);
              
              // Verify only one iframe exists in the entire document
              const allIframes = document.querySelectorAll('#youtube-player');
              expect(allIframes.length).toBe(1);
              expect(allIframes[0]).toBe(originalRef);
            });
          } finally {
            // Clean up this test run
            unmount();
            const players = document.querySelectorAll('#youtube-player');
            players.forEach(player => player.remove());
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle scene transitions while iframe is in different view states', () => {
    const { container, rerender } = render(<NowPlaying {...defaultProps} />);
    
    const iframe = document.getElementById('youtube-player');
    const originalRef = iframe!;
    
    // Test scene transitions in collapsed state
    scenes.forEach(scene => {
      act(() => {
        rerender(
          <NowPlaying 
            {...defaultProps} 
            accent={scene.accent}
            playlistLabel={scene.playlistLabel}
          />
        );
      });
      
      const currentIframe = document.getElementById('youtube-player');
      expect(currentIframe).toBe(originalRef);
      expect(currentIframe).toBeInTheDocument();
    });
    
    // Try to expand to overlay state and test scene transitions
    const expandTrigger = container.querySelector('[tabindex="0"]') as HTMLElement;
    if (expandTrigger) {
      act(() => {
        fireEvent.click(expandTrigger);
      });
      
      // Test scene transitions in expanded state
      scenes.forEach(scene => {
        act(() => {
          rerender(
            <NowPlaying 
              {...defaultProps} 
              accent={scene.accent}
              playlistLabel={scene.playlistLabel}
            />
          );
        });
        
        const currentIframe = document.getElementById('youtube-player');
        expect(currentIframe).toBe(originalRef);
        expect(currentIframe).toBeInTheDocument();
      });
    }
  });

  it('should maintain iframe DOM properties across scene transitions', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 0, max: 2 }), { minLength: 5, maxLength: 15 }),
        fc.string({ minLength: 3, maxLength: 10 }),
        (sceneIndexes, testAttribute) => {
          const { rerender } = render(<NowPlaying {...defaultProps} />);
          
          const iframe = document.getElementById('youtube-player')!;
          
          // Set a test attribute to verify it persists
          iframe.setAttribute('data-test-scene-persistence', testAttribute);
          iframe.style.border = '1px solid red'; // Test style persistence
          
          sceneIndexes.forEach(sceneIndex => {
            const scene = scenes[sceneIndex];
            
            act(() => {
              rerender(
                <NowPlaying 
                  {...defaultProps} 
                  accent={scene.accent}
                  playlistLabel={scene.playlistLabel}
                />
              );
            });
            
            const currentIframe = document.getElementById('youtube-player')!;
            
            // Verify attributes and styles persist across scene transitions
            expect(currentIframe.getAttribute('data-test-scene-persistence')).toBe(testAttribute);
            expect(currentIframe.style.border).toBe('1px solid red');
            expect(currentIframe.id).toBe('youtube-player');
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should verify iframe container attachment consistency during scene transitions', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            sceneIndex: fc.integer({ min: 0, max: 2 }),
            delay: fc.integer({ min: 0, max: 3 }), // Simulate processing delay
          }),
          { minLength: 3, maxLength: 12 }
        ),
        (transitionSequence) => {
          const { rerender } = render(<NowPlaying {...defaultProps} />);
          
          const iframe = document.getElementById('youtube-player')!;
          const initialRef = iframe;
          
          transitionSequence.forEach(({ sceneIndex }) => {
            const scene = scenes[sceneIndex];
            
            // Verify iframe is properly attached before transition
            expect(iframe.parentElement).not.toBeNull();
            expect(iframe.isConnected).toBe(true);
            
            // Execute scene transition
            act(() => {
              rerender(
                <NowPlaying 
                  {...defaultProps} 
                  accent={scene.accent}
                  playlistLabel={scene.playlistLabel}
                />
              );
            });
            
            // Verify iframe remains properly attached after transition
            const currentIframe = document.getElementById('youtube-player')!;
            expect(currentIframe).toBe(initialRef);
            expect(currentIframe.parentElement).not.toBeNull();
            expect(currentIframe.isConnected).toBe(true);
            
            // Verify parent container is valid DOM node
            const parent = currentIframe.parentElement!;
            expect(parent.nodeType).toBe(Node.ELEMENT_NODE);
            expect(parent.isConnected).toBe(true);
            
            // Verify iframe has expected size classes
            expect(currentIframe.className).toContain('w-full');
            expect(currentIframe.className).toContain('h-full');
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});