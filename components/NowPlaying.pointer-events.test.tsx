/**
 * Feature: youtube-visible-player
 * Task 10: Implement pointer-events management for interactions
 * 
 * This test verifies that pointer-events are correctly configured to:
 * - Allow drag gestures to pass through the iframe slot in collapsed state
 * - Allow clicks to pass through the groove rings decoration
 * - Enable YouTube controls to be clickable in expanded overlay
 * 
 * Validates: Requirements 4.1, 10.1, 10.2, 10.3, 10.4, 10.5
 */

import { render } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NowPlaying } from './NowPlaying';
import type { Track } from '@/lib/tracks';

// Mock GSAP and Draggable
vi.mock('gsap', () => ({
  default: {
    registerPlugin: vi.fn(),
    fromTo: vi.fn(),
    to: vi.fn(),
    set: vi.fn(),
    getProperty: vi.fn(() => 0),
  },
}));

vi.mock('gsap/Draggable', () => ({
  Draggable: {
    create: vi.fn(() => [{ kill: vi.fn() }]),
  },
}));

const mockTrack: Track = {
  videoId: 'dQw4w9WgXcQ',
  title: 'Test Song',
  artist: 'Test Artist',
};

describe('Feature: youtube-visible-player, Task 10: Pointer-events management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('10.1: should set pointer-events-none on collapsed vinyl iframe slot (iframeSlotRef)', () => {
    const { container } = render(
      <NowPlaying
        isReady={true}
        isPlaying={false}
        currentTrack={mockTrack}
        playlistLabel="Test Playlist"
        currentTime={0}
        duration={180}
        accent="#ff6b6b"
        volume={50}
        isMuted={false}
        onTogglePlayPause={vi.fn()}
        onPrevious={vi.fn()}
        onNext={vi.fn()}
        onSeek={vi.fn()}
        onVolumeChange={vi.fn()}
        onToggleMute={vi.fn()}
      />
    );

    // Find the iframe slot layer (z-10, pointer-events-none)
    const iframeSlot = container.querySelector('[class*="z-10"][class*="pointer-events-none"]');
    
    expect(iframeSlot).toBeTruthy();
    expect(iframeSlot?.className).toContain('pointer-events-none');
    expect(iframeSlot?.className).toContain('z-10');
    
    // Verify it's the iframe slot (should have rounded-full for circular clipping)
    expect(iframeSlot?.className).toContain('rounded-full');
  });

  it('10.2: should set pointer-events-none on groove rings layer (spinDecoRef)', () => {
    const { container } = render(
      <NowPlaying
        isReady={true}
        isPlaying={false}
        currentTrack={mockTrack}
        playlistLabel="Test Playlist"
        currentTime={0}
        duration={180}
        accent="#ff6b6b"
        volume={50}
        isMuted={false}
        onTogglePlayPause={vi.fn()}
        onPrevious={vi.fn()}
        onNext={vi.fn()}
        onSeek={vi.fn()}
        onVolumeChange={vi.fn()}
        onToggleMute={vi.fn()}
      />
    );

    // Find the groove rings layer (z-20, pointer-events-none)
    const grooveRings = container.querySelector('[class*="z-20"][class*="pointer-events-none"]');
    
    expect(grooveRings).toBeTruthy();
    expect(grooveRings?.className).toContain('pointer-events-none');
    expect(grooveRings?.className).toContain('z-20');
    expect(grooveRings?.className).toContain('rounded-full');
    
    // Verify it contains groove ring decorations (concentric borders)
    const innerRings = grooveRings?.querySelectorAll('[class*="border"]');
    expect(innerRings && innerRings.length).toBeGreaterThan(0);
  });

  it('10.3: should enable pointer-events on expanded overlay iframe (iframeOverlayRef)', () => {
    const { container } = render(
      <NowPlaying
        isReady={true}
        isPlaying={false}
        currentTrack={mockTrack}
        playlistLabel="Test Playlist"
        currentTime={0}
        duration={180}
        accent="#ff6b6b"
        volume={50}
        isMuted={false}
        onTogglePlayPause={vi.fn()}
        onPrevious={vi.fn()}
        onNext={vi.fn()}
        onSeek={vi.fn()}
        onVolumeChange={vi.fn()}
        onToggleMute={vi.fn()}
      />
    );

    // Find the expanded overlay iframe container
    // It should have pointer-events-auto and rounded-lg
    const iframeOverlay = container.querySelector('[class*="pointer-events-auto"][class*="rounded-lg"]');
    
    expect(iframeOverlay).toBeTruthy();
    expect(iframeOverlay?.className).toContain('pointer-events-auto');
    expect(iframeOverlay?.className).toContain('rounded-lg');
  });

  it('should verify layer stacking order: iframe (z-10) < groove rings (z-20)', () => {
    const { container } = render(
      <NowPlaying
        isReady={true}
        isPlaying={false}
        currentTrack={mockTrack}
        playlistLabel="Test Playlist"
        currentTime={0}
        duration={180}
        accent="#ff6b6b"
        volume={50}
        isMuted={false}
        onTogglePlayPause={vi.fn()}
        onPrevious={vi.fn()}
        onNext={vi.fn()}
        onSeek={vi.fn()}
        onVolumeChange={vi.fn()}
        onToggleMute={vi.fn()}
      />
    );

    const iframeSlot = container.querySelector('[class*="z-10"][class*="pointer-events-none"]');
    const grooveRings = container.querySelector('[class*="z-20"][class*="pointer-events-none"]');
    
    expect(iframeSlot).toBeTruthy();
    expect(grooveRings).toBeTruthy();
    
    // Both should have pointer-events-none to allow interactions to pass through
    // to the parent vinylContainerRef which is the drag target
    expect(iframeSlot?.className).toContain('pointer-events-none');
    expect(grooveRings?.className).toContain('pointer-events-none');
  });

  it('should verify collapsed state allows drag gestures through both layers', () => {
    const { container } = render(
      <NowPlaying
        isReady={true}
        isPlaying={false}
        currentTrack={mockTrack}
        playlistLabel="Test Playlist"
        currentTime={0}
        duration={180}
        accent="#ff6b6b"
        volume={50}
        isMuted={false}
        onTogglePlayPause={vi.fn()}
        onPrevious={vi.fn()}
        onNext={vi.fn()}
        onSeek={vi.fn()}
        onVolumeChange={vi.fn()}
        onToggleMute={vi.fn()}
      />
    );

    // Verify both iframe slot and groove rings have pointer-events-none
    // This ensures drag gestures on vinylContainerRef work correctly
    const iframeSlot = container.querySelector('[class*="z-10"][class*="pointer-events-none"]');
    const grooveRings = container.querySelector('[class*="z-20"][class*="pointer-events-none"]');
    
    expect(iframeSlot?.className).toContain('pointer-events-none');
    expect(grooveRings?.className).toContain('pointer-events-none');
    
    // The parent container should be accessible for drag interactions
    // (vinylContainerRef should have cursor-grab class)
    const vinylContainer = container.querySelector('[class*="cursor-grab"]');
    expect(vinylContainer).toBeTruthy();
  });
});
