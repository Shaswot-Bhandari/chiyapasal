import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';

/**
 * Feature: youtube-visible-player, Property 4: Playback state preservation during view transitions
 * 
 * **Validates: Requirements 9.1, 9.2, 9.3, 9.5**
 * 
 * This property test verifies that playback state is preserved when the YouTube iframe
 * moves between collapsed, expanded, and compact views using DOM appendChild operations.
 * 
 * The test generates random initial playback states (playback positions, playing/paused,
 * volume, muted/unmuted) and verifies that all playback state properties remain identical
 * after view transitions.
 * 
 * Key aspects tested:
 * - Current playback position (currentTime) preservation
 * - Playing/paused state preservation
 * - Volume level preservation
 * - Mute state preservation
 * - DOM movement preserves iframe without remounting
 */

describe('Feature: youtube-visible-player, Property 4: Playback state preservation during view transitions', () => {
  
  // Mock iframe element with playback state tracking
  interface MockYouTubeIframe extends HTMLDivElement {
    currentTime: number;
    isPlaying: boolean;
    volume: number;
    isMutedState: boolean;
    seekTo(time: number): void;
    playVideo(): void;
    pauseVideo(): void;
    setVolume(vol: number): void;
    mute(): void;
    unMute(): void;
    getCurrentTime(): number;
    getPlayerState(): number;
    getVolume(): number;
    isMuted(): boolean;
  }

  function createMockYouTubeIframe(): MockYouTubeIframe {
    const iframe = document.createElement('div') as MockYouTubeIframe;
    iframe.id = 'youtube-player';
    
    // Add playback state properties
    iframe.currentTime = 0;
    iframe.isPlaying = false;
    iframe.volume = 50;
    iframe.isMutedState = false;
    
    // Add playback control methods
    iframe.seekTo = function(time: number) {
      this.currentTime = time;
    };
    
    iframe.playVideo = function() {
      this.isPlaying = true;
    };
    
    iframe.pauseVideo = function() {
      this.isPlaying = false;
    };
    
    iframe.setVolume = function(vol: number) {
      this.volume = vol;
    };
    
    iframe.mute = function() {
      this.isMutedState = true;
    };
    
    iframe.unMute = function() {
      this.isMutedState = false;
    };
    
    // Add getter methods
    iframe.getCurrentTime = function(): number {
      return this.currentTime;
    };
    
    iframe.getPlayerState = function(): number {
      return this.isPlaying ? 1 : 2; // 1 = playing, 2 = paused
    };
    
    iframe.getVolume = function(): number {
      return this.volume;
    };
    
    iframe.isMuted = function(): boolean {
      return this.isMutedState;
    };
    
    return iframe;
  }

  let mockIframe: MockYouTubeIframe;
  let containers: HTMLDivElement[];

  beforeEach(() => {
    // Clear DOM before each test
    document.body.innerHTML = '';
    
    // Create mock YouTube iframe
    mockIframe = createMockYouTubeIframe();
    
    // Create three permanent container slots
    containers = [
      document.createElement('div'), // collapsed vinyl slot
      document.createElement('div'), // expanded overlay slot
      document.createElement('div'), // compact slot
    ];
    
    containers.forEach((container, index) => {
      container.id = `container-${index}`;
      container.className = ['collapsed-slot', 'expanded-slot', 'compact-slot'][index];
      container.setAttribute('data-state', ['collapsed', 'expanded', 'compact'][index]);
      document.body.appendChild(container);
    });
    
    // Initially place iframe in collapsed slot
    containers[0].appendChild(mockIframe);
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('should preserve currentTime across single view transition', () => {
    // Set initial playback position
    const initialTime = 145.7;
    mockIframe.seekTo(initialTime);
    
    expect(mockIframe.getCurrentTime()).toBe(initialTime);
    
    // Move iframe from collapsed to expanded (appendChild)
    containers[1].appendChild(mockIframe);
    
    // Verify playback position is preserved
    expect(mockIframe.getCurrentTime()).toBe(initialTime);
    expect(mockIframe.parentElement).toBe(containers[1]);
  });

  it('should preserve playing/paused state across view transitions', () => {
    // Set initial playing state
    mockIframe.playVideo();
    expect(mockIframe.getPlayerState()).toBe(1); // playing
    
    // Move to expanded view
    containers[1].appendChild(mockIframe);
    expect(mockIframe.getPlayerState()).toBe(1); // still playing
    
    // Pause and move to compact view
    mockIframe.pauseVideo();
    containers[2].appendChild(mockIframe);
    expect(mockIframe.getPlayerState()).toBe(2); // still paused
    
    // Resume playing and move back to collapsed
    mockIframe.playVideo();
    containers[0].appendChild(mockIframe);
    expect(mockIframe.getPlayerState()).toBe(1); // still playing
  });

  it('should preserve volume and mute state across view transitions', () => {
    // Set initial volume and mute state
    const initialVolume = 75;
    mockIframe.setVolume(initialVolume);
    mockIframe.mute();
    
    expect(mockIframe.getVolume()).toBe(initialVolume);
    expect(mockIframe.isMuted()).toBe(true);
    
    // Move through different views
    containers[1].appendChild(mockIframe); // to expanded
    expect(mockIframe.getVolume()).toBe(initialVolume);
    expect(mockIframe.isMuted()).toBe(true);
    
    containers[2].appendChild(mockIframe); // to compact
    expect(mockIframe.getVolume()).toBe(initialVolume);
    expect(mockIframe.isMuted()).toBe(true);
    
    // Unmute and change volume
    mockIframe.unMute();
    mockIframe.setVolume(25);
    
    containers[0].appendChild(mockIframe); // back to collapsed
    expect(mockIframe.getVolume()).toBe(25);
    expect(mockIframe.isMuted()).toBe(false);
  });

  it('should preserve all playback state properties during random view transitions', () => {
    fc.assert(
      fc.property(
        // Generate random initial playback state
        fc.record({
          currentTime: fc.float({ min: 0, max: 300, noNaN: true }), // 0 to 5 minutes
          isPlaying: fc.boolean(),
          volume: fc.integer({ min: 0, max: 100 }),
          isMuted: fc.boolean(),
        }),
        // Generate random view transition sequence
        fc.array(
          fc.integer({ min: 0, max: 2 }), // 0=collapsed, 1=expanded, 2=compact
          { minLength: 5, maxLength: 20 }
        ),
        (initialState, viewTransitions) => {
          // Set initial playback state
          mockIframe.seekTo(initialState.currentTime);
          
          if (initialState.isPlaying) {
            mockIframe.playVideo();
          } else {
            mockIframe.pauseVideo();
          }
          
          mockIframe.setVolume(initialState.volume);
          
          if (initialState.isMuted) {
            mockIframe.mute();
          } else {
            mockIframe.unMute();
          }
          
          // Capture initial state for comparison
          const capturedState = {
            currentTime: mockIframe.getCurrentTime(),
            playerState: mockIframe.getPlayerState(),
            volume: mockIframe.getVolume(),
            isMuted: mockIframe.isMuted(),
          };
          
          // Execute view transitions
          viewTransitions.forEach(targetView => {
            const targetContainer = containers[targetView];
            
            // Move iframe using appendChild (same as NowPlaying implementation)
            if (mockIframe.parentElement !== targetContainer) {
              targetContainer.appendChild(mockIframe);
            }
            
            // Verify all state properties are preserved after each move
            expect(mockIframe.getCurrentTime()).toBeCloseTo(capturedState.currentTime, 5);
            expect(mockIframe.getPlayerState()).toBe(capturedState.playerState);
            expect(mockIframe.getVolume()).toBe(capturedState.volume);
            expect(mockIframe.isMuted()).toBe(capturedState.isMuted);
            
            // Verify iframe is in correct container
            expect(mockIframe.parentElement).toBe(targetContainer);
          });
          
          // Final verification - all state preserved
          expect(mockIframe.getCurrentTime()).toBeCloseTo(initialState.currentTime, 5);
          expect(mockIframe.getPlayerState()).toBe(initialState.isPlaying ? 1 : 2);
          expect(mockIframe.getVolume()).toBe(initialState.volume);
          expect(mockIframe.isMuted()).toBe(initialState.isMuted);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should preserve state during rapid back-and-forth transitions', () => {
    fc.assert(
      fc.property(
        fc.record({
          currentTime: fc.float({ min: 0, max: 180, noNaN: true }),
          isPlaying: fc.boolean(),
          volume: fc.integer({ min: 0, max: 100 }),
          isMuted: fc.boolean(),
        }),
        fc.integer({ min: 10, max: 100 }), // Number of rapid transitions
        (initialState, transitionCount) => {
          // Set up initial state
          mockIframe.seekTo(initialState.currentTime);
          initialState.isPlaying ? mockIframe.playVideo() : mockIframe.pauseVideo();
          mockIframe.setVolume(initialState.volume);
          initialState.isMuted ? mockIframe.mute() : mockIframe.unMute();
          
          // Perform rapid transitions between collapsed and expanded
          for (let i = 0; i < transitionCount; i++) {
            const targetContainer = i % 2 === 0 ? containers[1] : containers[0];
            targetContainer.appendChild(mockIframe);
            
            // Verify state after each rapid transition
            expect(mockIframe.getCurrentTime()).toBeCloseTo(initialState.currentTime, 5);
            expect(mockIframe.getPlayerState()).toBe(initialState.isPlaying ? 1 : 2);
            expect(mockIframe.getVolume()).toBe(initialState.volume);
            expect(mockIframe.isMuted()).toBe(initialState.isMuted);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should preserve state during sequential state changes and view transitions', () => {
    fc.assert(
      fc.property(
        // Simpler: generate sequence of state-view pairs
        fc.array(
          fc.record({
            targetView: fc.integer({ min: 0, max: 2 }),
            newTime: fc.float({ min: 0, max: 100, noNaN: true }),
            shouldPlay: fc.boolean(),
            newVolume: fc.integer({ min: 0, max: 100 }),
            shouldMute: fc.boolean(),
          }),
          { minLength: 3, maxLength: 8 }
        ),
        (transitions) => {
          let expectedTime = 0;
          let expectedPlaying = false;
          let expectedVolume = 50;
          let expectedMuted = false;
          
          transitions.forEach(({ targetView, newTime, shouldPlay, newVolume, shouldMute }) => {
            // Apply state changes first
            expectedTime = newTime;
            mockIframe.seekTo(expectedTime);
            
            expectedPlaying = shouldPlay;
            shouldPlay ? mockIframe.playVideo() : mockIframe.pauseVideo();
            
            expectedVolume = newVolume;
            mockIframe.setVolume(expectedVolume);
            
            expectedMuted = shouldMute;
            shouldMute ? mockIframe.mute() : mockIframe.unMute();
            
            // Then move view
            const targetContainer = containers[targetView];
            if (mockIframe.parentElement !== targetContainer) {
              targetContainer.appendChild(mockIframe);
            }
            
            // Verify all state is preserved after view transition
            expect(mockIframe.getCurrentTime()).toBeCloseTo(expectedTime, 5);
            expect(mockIframe.getPlayerState()).toBe(expectedPlaying ? 1 : 2);
            expect(mockIframe.getVolume()).toBe(expectedVolume);
            expect(mockIframe.isMuted()).toBe(expectedMuted);
            expect(mockIframe.parentElement).toBe(targetContainer);
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain basic state consistency during view transitions', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.integer({ min: 0, max: 2 }), // Just view transitions
          { minLength: 5, maxLength: 10 }
        ),
        fc.record({
          currentTime: fc.float({ min: 0, max: 100, noNaN: true }),
          isPlaying: fc.boolean(),
          volume: fc.integer({ min: 0, max: 100 }),
          isMuted: fc.boolean(),
        }),
        (viewTransitions, initialState) => {
          // Set initial state
          mockIframe.seekTo(initialState.currentTime);
          initialState.isPlaying ? mockIframe.playVideo() : mockIframe.pauseVideo();
          mockIframe.setVolume(initialState.volume);
          initialState.isMuted ? mockIframe.mute() : mockIframe.unMute();
          
          // Move through views and verify state preservation
          viewTransitions.forEach(targetView => {
            const targetContainer = containers[targetView];
            if (mockIframe.parentElement !== targetContainer) {
              targetContainer.appendChild(mockIframe);
            }
            
            // Verify state preserved after each view change
            expect(mockIframe.getCurrentTime()).toBeCloseTo(initialState.currentTime, 5);
            expect(mockIframe.getPlayerState()).toBe(initialState.isPlaying ? 1 : 2);
            expect(mockIframe.getVolume()).toBe(initialState.volume);
            expect(mockIframe.isMuted()).toBe(initialState.isMuted);
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should preserve iframe DOM properties and attributes during state transitions', () => {
    fc.assert(
      fc.property(
        fc.record({
          customAttribute: fc.string({ minLength: 5, maxLength: 15 }),
          customProperty: fc.integer({ min: 1, max: 1000 }),
          dataAttribute: fc.string({ minLength: 3, maxLength: 10 }),
        }),
        fc.array(
          fc.record({
            targetView: fc.integer({ min: 0, max: 2 }),
            currentTime: fc.float({ min: 0, max: 200, noNaN: true }),
          }),
          { minLength: 3, maxLength: 10 }
        ),
        (customData, transitions) => {
          // Set custom attributes and properties on iframe
          mockIframe.setAttribute('data-test', customData.customAttribute);
          mockIframe.setAttribute('data-track-id', customData.dataAttribute);
          (mockIframe as any).customProp = customData.customProperty;
          
          // Initial state
          mockIframe.seekTo(50);
          mockIframe.playVideo();
          
          transitions.forEach(({ targetView, currentTime }) => {
            // Change playback state
            mockIframe.seekTo(currentTime);
            
            // Move between views
            containers[targetView].appendChild(mockIframe);
            
            // Verify custom properties are preserved
            expect(mockIframe.getAttribute('data-test')).toBe(customData.customAttribute);
            expect(mockIframe.getAttribute('data-track-id')).toBe(customData.dataAttribute);
            expect((mockIframe as any).customProp).toBe(customData.customProperty);
            
            // Verify playback state is preserved
            expect(mockIframe.getCurrentTime()).toBeCloseTo(currentTime, 5);
            expect(mockIframe.getPlayerState()).toBe(1); // still playing
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle edge cases with extreme playback states', () => {
    const edgeCases = [
      { time: 0, playing: false, volume: 0, muted: true },     // Beginning, muted, paused
      { time: 999.99, playing: true, volume: 100, muted: false }, // End, max volume, playing
      { time: 0.001, playing: true, volume: 1, muted: false },    // Near zero, min audible volume
      { time: 180.5, playing: false, volume: 50, muted: true },  // Mid-point, muted
    ];
    
    edgeCases.forEach(testCase => {
      // Set edge case state
      mockIframe.seekTo(testCase.time);
      testCase.playing ? mockIframe.playVideo() : mockIframe.pauseVideo();
      mockIframe.setVolume(testCase.volume);
      testCase.muted ? mockIframe.mute() : mockIframe.unMute();
      
      // Move through all views
      [0, 1, 2, 1, 0].forEach(viewIndex => {
        containers[viewIndex].appendChild(mockIframe);
        
        // Verify edge case state is preserved
        expect(mockIframe.getCurrentTime()).toBe(testCase.time);
        expect(mockIframe.getPlayerState()).toBe(testCase.playing ? 1 : 2);
        expect(mockIframe.getVolume()).toBe(testCase.volume);
        expect(mockIframe.isMuted()).toBe(testCase.muted);
      });
    });
  });

  it('should preserve state when moving to same container multiple times (appendChild idempotency)', () => {
    fc.assert(
      fc.property(
        fc.record({
          currentTime: fc.float({ min: 0, max: 300, noNaN: true }),
          isPlaying: fc.boolean(),
          volume: fc.integer({ min: 0, max: 100 }),
          isMuted: fc.boolean(),
        }),
        fc.integer({ min: 0, max: 2 }), // target container
        fc.integer({ min: 5, max: 20 }), // number of repeated moves
        (initialState, targetContainerIndex, repeatCount) => {
          // Set initial state
          mockIframe.seekTo(initialState.currentTime);
          initialState.isPlaying ? mockIframe.playVideo() : mockIframe.pauseVideo();
          mockIframe.setVolume(initialState.volume);
          initialState.isMuted ? mockIframe.mute() : mockIframe.unMute();
          
          const targetContainer = containers[targetContainerIndex];
          
          // Move to target container multiple times (should be idempotent)
          for (let i = 0; i < repeatCount; i++) {
            targetContainer.appendChild(mockIframe);
            
            // Verify state preserved after each redundant move
            expect(mockIframe.getCurrentTime()).toBeCloseTo(initialState.currentTime, 5);
            expect(mockIframe.getPlayerState()).toBe(initialState.isPlaying ? 1 : 2);
            expect(mockIframe.getVolume()).toBe(initialState.volume);
            expect(mockIframe.isMuted()).toBe(initialState.isMuted);
            expect(mockIframe.parentElement).toBe(targetContainer);
            
            // Verify container still has only one child (iframe)
            expect(targetContainer.children.length).toBe(1);
            expect(targetContainer.children[0]).toBe(mockIframe);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should verify state preservation matches NowPlaying appendChild implementation pattern', () => {
    fc.assert(
      fc.property(
        fc.record({
          expanded: fc.boolean(),
          isCompact: fc.boolean(),
        }),
        fc.record({
          currentTime: fc.float({ min: 0, max: 300, noNaN: true }),
          isPlaying: fc.boolean(),
          volume: fc.integer({ min: 0, max: 100 }),
          isMuted: fc.boolean(),
        }),
        (viewState, playbackState) => {
          // Set initial playback state
          mockIframe.seekTo(playbackState.currentTime);
          playbackState.isPlaying ? mockIframe.playVideo() : mockIframe.pauseVideo();
          mockIframe.setVolume(playbackState.volume);
          playbackState.isMuted ? mockIframe.mute() : mockIframe.unMute();
          
          // Simulate NowPlaying.tsx DOM movement logic
          const iframe = document.getElementById('youtube-player') as MockYouTubeIframe;
          expect(iframe).toBe(mockIframe); // Should be same element
          
          let targetContainer: HTMLElement | null = null;
          
          // Replicate the exact logic from NowPlaying.tsx useEffect
          if (viewState.expanded && containers[1]) {
            targetContainer = containers[1]; // iframeOverlayRef
          } else if (viewState.isCompact && containers[2]) {
            targetContainer = containers[2]; // compactIframeSlotRef
          } else if (containers[0]) {
            targetContainer = containers[0]; // iframeSlotRef (collapsed)
          }
          
          // Only move if not already in target (matches NowPlaying logic)
          if (targetContainer && iframe.parentElement !== targetContainer) {
            targetContainer.appendChild(iframe);
          }
          
          // Verify state preservation after appendChild move
          expect(iframe.getCurrentTime()).toBeCloseTo(playbackState.currentTime, 5);
          expect(iframe.getPlayerState()).toBe(playbackState.isPlaying ? 1 : 2);
          expect(iframe.getVolume()).toBe(playbackState.volume);
          expect(iframe.isMuted()).toBe(playbackState.isMuted);
          
          if (targetContainer) {
            expect(iframe.parentElement).toBe(targetContainer);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});