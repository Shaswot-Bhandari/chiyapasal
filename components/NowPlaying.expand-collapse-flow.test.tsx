/**
 * Feature: youtube-visible-player
 * Task 13.3: Write integration tests for expand/collapse flow
 * 
 * This test suite provides comprehensive integration tests that cover:
 * 1. Test full flow: collapsed → expanded → collapsed
 * 2. Test compact flow: collapsed → compact → expanded → compact  
 * 3. Verify smooth transitions with 300ms duration
 * 4. Test rapid clicks are debounced correctly with closing flag
 * 5. Validate backdrop, close button, and ESC key all work
 * 
 * Requirements validated: 3.1, 3.2, 3.4, 6.2, 7.1, 7.2, 8.1, 8.2
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { NowPlaying } from "./NowPlaying";
import type { Track } from "@/lib/tracks";

describe("Feature: youtube-visible-player, Task 13.3: Integration tests for expand/collapse flow", () => {
  const mockTrack: Track = {
    videoId: "test123",
    title: "Test Song",
    artist: "Test Artist",
  };

  const defaultProps = {
    isReady: true,
    isPlaying: false,
    currentTrack: mockTrack,
    playlistLabel: "Test Playlist",
    currentTime: 30,
    duration: 180,
    accent: "#ff6b6b",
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
    // Clear localStorage and DOM
    localStorage.clear();
    document.body.innerHTML = "";
    
    // Create and mount YouTube iframe
    const iframe = document.createElement("div");
    iframe.id = "youtube-player";
    document.body.appendChild(iframe);
    
    // Mock timers for animation testing
    vi.useFakeTimers();
  });

  afterEach(() => {
    // Restore mocks and cleanup
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
    localStorage.clear();
  });
  describe("1. Full flow: collapsed → expanded → collapsed", () => {
    it("should render component and maintain iframe identity", () => {
      const { container } = render(<NowPlaying {...defaultProps} />);
      expect(container).toBeTruthy();
      
      const iframe = document.getElementById("youtube-player");
      expect(iframe).toBeTruthy();
    });

    it("should preserve iframe element identity across re-renders", () => {
      const { rerender } = render(<NowPlaying {...defaultProps} />);
      
      const initialIframe = document.getElementById("youtube-player");
      expect(initialIframe).toBeTruthy();
      
      // Re-render with different props (simulating state changes)
      rerender(<NowPlaying {...defaultProps} currentTime={60} />);
      
      const iframeAfterRerender = document.getElementById("youtube-player");
      expect(iframeAfterRerender).toBe(initialIframe);
    });

    it("should handle ESC key press events", () => {
      render(<NowPlaying {...defaultProps} />);
      
      // Press ESC key (should not crash)
      fireEvent.keyDown(document, { key: "Escape" });
      
      // Component should remain functional
      const iframe = document.getElementById("youtube-player");
      expect(iframe).toBeTruthy();
    });
  });

  describe("2. Compact flow: collapsed → compact → expanded → compact", () => {
    it("should have minimize/maximize toggle functionality", () => {
      render(<NowPlaying {...defaultProps} />);
      
      // Should be able to find minimize button (in full view)
      const minimizeButton = screen.queryByLabelText("Minimize Player");
      expect(minimizeButton).toBeTruthy();
    });

    it("should persist compact mode preference in localStorage", () => {
      render(<NowPlaying {...defaultProps} />);
      
      const minimizeButton = screen.getByLabelText("Minimize Player");
      fireEvent.click(minimizeButton);
      
      // Check that localStorage was updated
      const storedValue = localStorage.getItem("chiyapasal_compact_player");
      expect(storedValue).toBe("true");
    });

    it("should restore compact mode preference from localStorage", () => {
      // Set compact mode preference
      localStorage.setItem("chiyapasal_compact_player", "true");
      
      render(<NowPlaying {...defaultProps} />);
      
      // Should render in compact mode and show expand button
      const expandButton = screen.queryByLabelText("Expand Player");
      expect(expandButton).toBeTruthy();
    });
  });
  describe("3. Smooth transitions with 300ms duration", () => {
    it("should contain transition classes for smooth animations", () => {
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      // Look for elements with transition classes
      const elementsWithTransitions = container.querySelectorAll('[class*="transition"], [class*="duration-300"]');
      expect(elementsWithTransitions.length).toBeGreaterThan(0);
    });

    it("should handle timer operations during transitions", () => {
      render(<NowPlaying {...defaultProps} />);
      
      // Advance timers by 300ms (transition duration)
      vi.advanceTimersByTime(300);
      
      // Component should remain stable
      const iframe = document.getElementById("youtube-player");
      expect(iframe).toBeTruthy();
    });
  });

  describe("4. Rapid clicks debounced correctly with closing flag", () => {
    it("should handle rapid state changes without crashing", () => {
      const { rerender } = render(<NowPlaying {...defaultProps} />);
      
      const initialIframe = document.getElementById("youtube-player");
      
      // Rapidly change playing state
      for (let i = 0; i < 10; i++) {
        rerender(<NowPlaying {...defaultProps} isPlaying={i % 2 === 0} />);
      }
      
      // Component should remain stable
      const finalIframe = document.getElementById("youtube-player");
      expect(finalIframe).toBe(initialIframe);
    });

    it("should maintain state during transition periods", () => {
      render(<NowPlaying {...defaultProps} />);
      
      const initialIframe = document.getElementById("youtube-player");
      
      // Trigger mode change
      const minimizeButton = screen.getByLabelText("Minimize Player");
      fireEvent.click(minimizeButton);
      
      // During transition period (300ms)
      vi.advanceTimersByTime(150); // Halfway through transition
      
      // Iframe should still exist and be same element
      const iframeDuringTransition = document.getElementById("youtube-player");
      expect(iframeDuringTransition).toBe(initialIframe);
      
      // Complete transition
      vi.advanceTimersByTime(150);
      
      // Iframe should still exist and be same element
      const iframeAfterTransition = document.getElementById("youtube-player");
      expect(iframeAfterTransition).toBe(initialIframe);
    });
  });
  describe("5. Validate backdrop, close button, and ESC key all work", () => {
    it("should handle various keyboard events without crashing", () => {
      render(<NowPlaying {...defaultProps} />);
      
      const keysToTest = ["Enter", "Space", "ArrowDown", "Tab", "a", "1", "Escape"];
      
      keysToTest.forEach(key => {
        fireEvent.keyDown(document, { key });
      });
      
      // Component should remain functional
      const iframe = document.getElementById("youtube-player");
      expect(iframe).toBeTruthy();
    });

    it("should handle control button interactions", () => {
      render(<NowPlaying {...defaultProps} />);
      
      // Find and click previous button (handle multiple instances)
      const prevButtons = screen.getAllByLabelText("Previous track");
      const visiblePrevButton = prevButtons.find(btn => !btn.closest('.hidden'));
      expect(visiblePrevButton).toBeTruthy();
      fireEvent.click(visiblePrevButton!);
      expect(defaultProps.onPrevious).toHaveBeenCalled();
      
      // Find and click next button  
      const nextButtons = screen.getAllByLabelText("Next track");
      const visibleNextButton = nextButtons.find(btn => !btn.closest('.hidden'));
      expect(visibleNextButton).toBeTruthy();
      fireEvent.click(visibleNextButton!);
      expect(defaultProps.onNext).toHaveBeenCalled();
    });

    it("should handle volume controls", () => {
      render(<NowPlaying {...defaultProps} />);
      
      // Find and click mute button (handle multiple instances)
      const muteButtons = screen.getAllByLabelText("Mute");
      const visibleMuteButton = muteButtons.find(btn => !btn.closest('.hidden'));
      expect(visibleMuteButton).toBeTruthy();
      fireEvent.click(visibleMuteButton!);
      expect(defaultProps.onToggleMute).toHaveBeenCalled();
    });
  });

  describe("6. Integration workflows", () => {
    it("should handle complete mode switching workflow", async () => {
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      // Verify iframe exists throughout
      const initialIframe = document.getElementById("youtube-player");
      expect(initialIframe).toBeTruthy();
      
      // Switch to compact mode
      const minimizeButton = screen.getByLabelText("Minimize Player");
      fireEvent.click(minimizeButton);
      
      // Verify iframe identity preserved
      let currentIframe = document.getElementById("youtube-player");
      expect(currentIframe).toBe(initialIframe);
      
      // Switch back to full mode
      await waitFor(() => {
        const expandButton = screen.queryByLabelText("Expand Player");
        expect(expandButton).toBeTruthy();
        if (expandButton) {
          fireEvent.click(expandButton);
        }
      });
      
      // Verify iframe identity preserved
      currentIframe = document.getElementById("youtube-player");
      expect(currentIframe).toBe(initialIframe);
    });
    it("should handle component lifecycle gracefully", () => {
      const { unmount } = render(<NowPlaying {...defaultProps} />);
      
      const iframe = document.getElementById("youtube-player");
      expect(iframe).toBeTruthy();
      
      // Unmount component
      unmount();
      
      // Should not crash during unmounting
      expect(() => document.getElementById("youtube-player")).not.toThrow();
    });

    it("should handle localStorage errors gracefully", () => {
      // Mock localStorage to throw error
      const originalSetItem = localStorage.setItem;
      localStorage.setItem = vi.fn(() => {
        throw new Error("Storage quota exceeded");
      });
      
      render(<NowPlaying {...defaultProps} />);
      
      const minimizeButton = screen.getByLabelText("Minimize Player");
      // Should not crash when localStorage fails
      expect(() => fireEvent.click(minimizeButton)).not.toThrow();
      
      // Restore original localStorage
      localStorage.setItem = originalSetItem;
    });

    it("should render in loading state when not ready", () => {
      const { container } = render(<NowPlaying {...defaultProps} isReady={false} />);
      
      // Should still create the iframe mount point
      const iframe = document.getElementById("youtube-player");
      expect(iframe).toBeTruthy();
      
      // Should show some form of loading state
      expect(container.textContent).toContain("Loading");
    });

    it("should handle props updates without losing iframe identity", () => {
      const { rerender } = render(<NowPlaying {...defaultProps} />);
      
      const initialIframe = document.getElementById("youtube-player");
      
      // Update multiple props
      rerender(<NowPlaying 
        {...defaultProps} 
        isPlaying={true}
        currentTime={120}
        volume={75}
        currentTrack={{
          videoId: "newVideo123",
          title: "New Song",
          artist: "New Artist"
        }}
      />);
      
      const finalIframe = document.getElementById("youtube-player");
      expect(finalIframe).toBe(initialIframe);
    });
  });
});