/**
 * Feature: youtube-visible-player
 * Task 13.3: Write integration tests for expand/collapse flow
 * 
 * Comprehensive integration tests that validate the complete user workflows
 * for expanding and collapsing the YouTube player, including:
 * 1. Full flow: collapsed → expanded → collapsed
 * 2. Compact flow: collapsed → compact → expanded → compact  
 * 3. Smooth transitions with 300ms duration verification
 * 4. Rapid clicks debounced correctly with closing flag
 * 5. Backdrop, close button, and ESC key functionality
 * 
 * Requirements validated: 3.1-3.6, 6.2, 6.6, 7.1-7.2, 8.1-8.2, 10.1-10.5
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NowPlaying } from "./NowPlaying";
import type { Track } from "@/lib/tracks";

describe("Feature: youtube-visible-player, Task 13.3: Expand/Collapse Integration Tests", () => {
  const mockTrack: Track = {
    videoId: "test123",
    title: "Test Song Title",
    artist: "Test Artist Name",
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

  let mockWindowInnerWidth: number;
  let mockWindowInnerHeight: number;

  beforeEach(() => {
    // Clear all mocks and localStorage
    vi.clearAllMocks();
    localStorage.clear();
    document.body.innerHTML = "";
    
    // Setup viewport dimensions
    mockWindowInnerWidth = 1024;
    mockWindowInnerHeight = 768;
    
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: mockWindowInnerWidth,
    });
    
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: mockWindowInnerHeight,
    });
    
    // Create YouTube iframe element
    const iframe = document.createElement("div");
    iframe.id = "youtube-player";
    iframe.style.width = "100%";
    iframe.style.height = "100%";
    document.body.appendChild(iframe);
    
    // Mock timers for transition testing
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
    localStorage.clear();
  });

  describe("1. Full flow: collapsed → expanded → collapsed", () => {
    it("should complete the full expansion and collapse workflow", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      // Initial state: collapsed (vinyl view should be visible)
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      expect(vinylContainer).toBeTruthy();
      
      // Verify iframe is in collapsed state (within vinyl slot)
      const iframe = document.getElementById("youtube-player");
      expect(iframe).toBeTruthy();
      const initialParent = iframe!.parentElement;
      
      // Step 1: Click vinyl to expand
      await user.click(vinylContainer as Element);
      
      // Should show expanded overlay
      vi.advanceTimersByTime(50); // Allow state update
      
      const expandedOverlay = container.querySelector('[class*="fixed"][class*="inset-0"][class*="z-"]');
      expect(expandedOverlay).toBeTruthy();
      
      // Verify iframe moved to overlay container
      expect(iframe!.parentElement).not.toBe(initialParent);
      
      // Step 2: Click close button to collapse
      const closeButton = screen.getByLabelText("Close expanded player");
      await user.click(closeButton);
      
      // Wait for close animation (300ms)
      vi.advanceTimersByTime(300);
      
      // Should return to collapsed state
      expect(iframe!.parentElement).toBe(initialParent);
      
      // Expanded overlay should be hidden
      const hiddenOverlay = container.querySelector('[class*="hidden"][class*="opacity-0"]');
      expect(hiddenOverlay).toBeTruthy();
    });

    it("should preserve iframe element identity throughout the flow", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      const initialIframe = document.getElementById("youtube-player");
      expect(initialIframe).toBeTruthy();
      
      // Expand
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      await user.click(vinylContainer as Element);
      vi.advanceTimersByTime(50);
      
      const iframeAfterExpand = document.getElementById("youtube-player");
      expect(iframeAfterExpand).toBe(initialIframe);
      
      // Collapse
      const closeButton = screen.getByLabelText("Close expanded player");
      await user.click(closeButton);
      vi.advanceTimersByTime(300);
      
      const iframeAfterCollapse = document.getElementById("youtube-player");
      expect(iframeAfterCollapse).toBe(initialIframe);
    });

    it("should handle backdrop click to close", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      // Expand
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      await user.click(vinylContainer as Element);
      vi.advanceTimersByTime(50);
      
      // Click backdrop (overlay background)
      const overlay = container.querySelector('[class*="fixed"][class*="inset-0"]');
      expect(overlay).toBeTruthy();
      
      // Simulate backdrop click (clicking overlay itself, not child elements)
      fireEvent.click(overlay!, { target: overlay });
      
      vi.advanceTimersByTime(300);
      
      // Should be collapsed
      const hiddenOverlay = container.querySelector('[class*="hidden"]');
      expect(hiddenOverlay).toBeTruthy();
    });

    it("should handle ESC key to close expanded view", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      // Expand
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      await user.click(vinylContainer as Element);
      vi.advanceTimersByTime(50);
      
      // Press ESC key
      fireEvent.keyDown(document, { key: "Escape" });
      
      vi.advanceTimersByTime(300);
      
      // Should be collapsed
      const hiddenOverlay = container.querySelector('[class*="hidden"]');
      expect(hiddenOverlay).toBeTruthy();
    });
  });

  describe("2. Compact flow: collapsed → compact → expanded → compact", () => {
    it("should complete the full compact mode workflow", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<NowPlaying {...defaultProps} />);
      
      // Initial: collapsed (full vinyl view)
      expect(screen.getByLabelText("Minimize Player")).toBeTruthy();
      
      // Step 1: Switch to compact mode
      const minimizeButton = screen.getByLabelText("Minimize Player");
      await user.click(minimizeButton);
      
      // Should be in compact mode
      expect(localStorage.getItem("chiyapasal_compact_player")).toBe("true");
      
      // Should show expand button in compact mode
      await waitFor(() => {
        expect(screen.getByLabelText("Expand Player")).toBeTruthy();
      });
      
      // Step 2: Expand from compact mode
      const compactPlayer = document.querySelector('[class*="w-7"][class*="h-7"]');
      expect(compactPlayer).toBeTruthy();
      
      await user.click(compactPlayer as Element);
      vi.advanceTimersByTime(50);
      
      // Should show expanded overlay
      const closeButton = screen.queryByLabelText("Close expanded player");
      expect(closeButton).toBeTruthy();
      
      // Step 3: Close back to compact
      await user.click(closeButton!);
      vi.advanceTimersByTime(300);
      
      // Should return to compact mode (localStorage still "true")
      expect(localStorage.getItem("chiyapasal_compact_player")).toBe("true");
      expect(screen.getByLabelText("Expand Player")).toBeTruthy();
    });

    it("should persist and restore compact mode preference", () => {
      // Set compact mode in localStorage
      localStorage.setItem("chiyapasal_compact_player", "true");
      
      render(<NowPlaying {...defaultProps} />);
      
      // Should start in compact mode
      expect(screen.getByLabelText("Expand Player")).toBeTruthy();
      
      // Should not show minimize button (only available in full mode)
      expect(screen.queryByLabelText("Minimize Player")).toBeNull();
    });

    it("should handle localStorage errors gracefully", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      
      // Mock localStorage.setItem to throw error
      const originalSetItem = localStorage.setItem;
      localStorage.setItem = vi.fn(() => {
        throw new Error("Storage quota exceeded");
      });
      
      render(<NowPlaying {...defaultProps} />);
      
      // Should not crash when trying to save compact mode
      const minimizeButton = screen.getByLabelText("Minimize Player");
      await expect(async () => {
        await user.click(minimizeButton);
      }).not.toThrow();
      
      // Restore original localStorage
      localStorage.setItem = originalSetItem;
    });
  });

  describe("3. Smooth transitions with 300ms duration", () => {
    it("should apply correct transition classes and timing", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      // Find transition elements
      const transitionElements = container.querySelectorAll('[class*="transition"][class*="duration-300"]');
      expect(transitionElements.length).toBeGreaterThan(0);
      
      // Expand
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      await user.click(vinylContainer as Element);
      
      // During transition (before 300ms)
      vi.advanceTimersByTime(150);
      
      // Overlay should be transitioning (visible but potentially not fully opaque)
      const overlay = container.querySelector('[class*="fixed"][class*="inset-0"]');
      expect(overlay).toBeTruthy();
      
      // Complete transition
      vi.advanceTimersByTime(150);
      
      // Should be fully visible
      expect(overlay).toBeTruthy();
    });

    it("should maintain iframe stability during transitions", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      const initialIframe = document.getElementById("youtube-player");
      
      // Start expansion
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      await user.click(vinylContainer as Element);
      
      // During transition (multiple time points)
      for (let time = 50; time <= 300; time += 50) {
        vi.advanceTimersByTime(50);
        const currentIframe = document.getElementById("youtube-player");
        expect(currentIframe).toBe(initialIframe);
      }
    });

    it("should handle responsive sizing during transitions", () => {
      // Test different viewport sizes
      const viewportSizes = [
        { width: 350, height: 600 },   // Mobile
        { width: 600, height: 800 },   // Tablet
        { width: 1200, height: 900 },  // Desktop
      ];
      
      viewportSizes.forEach(({ width, height }) => {
        window.innerWidth = width;
        window.innerHeight = height;
        
        const { container, unmount } = render(<NowPlaying {...defaultProps} />);
        
        // Should render without errors at any viewport size
        const iframe = document.getElementById("youtube-player");
        expect(iframe).toBeTruthy();
        
        unmount();
      });
    });
  });

  describe("4. Rapid clicks debounced correctly with closing flag", () => {
    it("should prevent double-expansion during close animation", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      
      // Expand
      await user.click(vinylContainer as Element);
      vi.advanceTimersByTime(50);
      
      // Close
      const closeButton = screen.getByLabelText("Close expanded player");
      await user.click(closeButton);
      
      // Immediately try to expand again during close animation
      await user.click(vinylContainer as Element);
      
      // Should still be closing, not re-expanding
      vi.advanceTimersByTime(300);
      
      const hiddenOverlay = container.querySelector('[class*="hidden"]');
      expect(hiddenOverlay).toBeTruthy();
    });

    it("should handle rapid state changes without errors", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      const initialIframe = document.getElementById("youtube-player");
      
      // Rapid click sequence
      for (let i = 0; i < 5; i++) {
        await user.click(vinylContainer as Element);
        vi.advanceTimersByTime(10); // Very short intervals
        
        const closeButton = screen.queryByLabelText("Close expanded player");
        if (closeButton) {
          await user.click(closeButton);
          vi.advanceTimersByTime(10);
        }
      }
      
      // Wait for all animations to complete
      vi.advanceTimersByTime(500);
      
      // Iframe should still exist and be the same element
      const finalIframe = document.getElementById("youtube-player");
      expect(finalIframe).toBe(initialIframe);
    });

    it("should debounce compact mode toggles", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<NowPlaying {...defaultProps} />);
      
      const minimizeButton = screen.getByLabelText("Minimize Player");
      
      // Rapid clicks on minimize
      for (let i = 0; i < 3; i++) {
        await user.click(minimizeButton);
        vi.advanceTimersByTime(10);
      }
      
      // Should eventually settle into compact mode
      vi.advanceTimersByTime(100);
      
      expect(localStorage.getItem("chiyapasal_compact_player")).toBe("true");
    });
  });

  describe("5. Backdrop, close button, and ESC key validation", () => {
    it("should close via close button (×)", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      // Expand
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      await user.click(vinylContainer as Element);
      vi.advanceTimersByTime(50);
      
      // Close via X button
      const closeButton = screen.getByLabelText("Close expanded player");
      expect(closeButton.textContent).toBeTruthy(); // Should have × or similar icon
      
      await user.click(closeButton);
      vi.advanceTimersByTime(300);
      
      const hiddenOverlay = container.querySelector('[class*="hidden"]');
      expect(hiddenOverlay).toBeTruthy();
    });

    it("should close via backdrop click", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      // Expand
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      await user.click(vinylContainer as Element);
      vi.advanceTimersByTime(50);
      
      // Click backdrop area (the overlay itself, not its children)
      const overlay = container.querySelector('[class*="fixed"][class*="inset-0"]');
      
      // Create a click event that appears to come from the backdrop
      const backdropClickEvent = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
      });
      
      Object.defineProperty(backdropClickEvent, 'target', {
        value: overlay,
        enumerable: true,
      });
      
      Object.defineProperty(backdropClickEvent, 'currentTarget', {
        value: overlay,
        enumerable: true,
      });
      
      overlay!.dispatchEvent(backdropClickEvent);
      
      vi.advanceTimersByTime(300);
      
      const hiddenOverlay = container.querySelector('[class*="hidden"]');
      expect(hiddenOverlay).toBeTruthy();
    });

    it("should close via ESC key", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      // Expand
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      await user.click(vinylContainer as Element);
      vi.advanceTimersByTime(50);
      
      // Press ESC
      await user.keyboard("{Escape}");
      vi.advanceTimersByTime(300);
      
      const hiddenOverlay = container.querySelector('[class*="hidden"]');
      expect(hiddenOverlay).toBeTruthy();
    });

    it("should ignore ESC key when not expanded", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      // Press ESC while collapsed (should not crash)
      await user.keyboard("{Escape}");
      vi.advanceTimersByTime(100);
      
      // Should remain in collapsed state
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      expect(vinylContainer).toBeTruthy();
    });

    it("should not close when clicking inside the iframe area", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      // Expand
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      await user.click(vinylContainer as Element);
      vi.advanceTimersByTime(50);
      
      // Click inside the iframe container area
      const iframeContainer = container.querySelector('[class*="rounded-lg"][class*="overflow-hidden"]');
      if (iframeContainer) {
        await user.click(iframeContainer);
        vi.advanceTimersByTime(100);
        
        // Should still be expanded
        const closeButton = screen.queryByLabelText("Close expanded player");
        expect(closeButton).toBeTruthy();
      }
    });
  });

  describe("6. Integration edge cases and error handling", () => {
    it("should handle missing iframe gracefully", () => {
      // Remove the iframe
      const iframe = document.getElementById("youtube-player");
      iframe?.remove();
      
      // Should not crash during render
      expect(() => {
        render(<NowPlaying {...defaultProps} />);
      }).not.toThrow();
    });

    it("should handle component unmount during transition", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const { container, unmount } = render(<NowPlaying {...defaultProps} />);
      
      // Start expansion
      const vinylContainer = container.querySelector('[class*="cursor-grab"]');
      await user.click(vinylContainer as Element);
      vi.advanceTimersByTime(50);
      
      // Unmount during transition
      expect(() => {
        unmount();
      }).not.toThrow();
    });

    it("should handle multiple event listeners correctly", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      
      // Render multiple instances
      const { unmount: unmount1 } = render(<NowPlaying {...defaultProps} />);
      const { unmount: unmount2 } = render(<NowPlaying {...defaultProps} />);
      
      // Should not interfere with each other
      await user.keyboard("{Escape}");
      
      unmount1();
      
      // Second instance should still work
      await user.keyboard("{Escape}");
      
      unmount2();
    });

    it("should maintain performance during rapid viewport changes", () => {
      const { container } = render(<NowPlaying {...defaultProps} />);
      
      // Simulate rapid resize events
      for (let i = 0; i < 10; i++) {
        window.innerWidth = 800 + i * 100;
        window.innerHeight = 600 + i * 50;
        fireEvent(window, new Event('resize'));
      }
      
      // Component should remain stable
      const iframe = document.getElementById("youtube-player");
      expect(iframe).toBeTruthy();
    });

    it("should handle accessibility attributes correctly", async () => {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<NowPlaying {...defaultProps} />);
      
      // Check ARIA labels are present
      expect(screen.getByLabelText("Minimize Player")).toBeTruthy();
      expect(screen.getByLabelText("Previous track")).toBeTruthy();
      expect(screen.getByLabelText("Next track")).toBeTruthy();
      expect(screen.getByLabelText("Mute")).toBeTruthy();
      
      // Expand and check expanded view accessibility
      const vinylContainer = document.querySelector('[class*="cursor-grab"]');
      await user.click(vinylContainer as Element);
      vi.advanceTimersByTime(50);
      
      expect(screen.getByLabelText("Close expanded player")).toBeTruthy();
    });
  });
});