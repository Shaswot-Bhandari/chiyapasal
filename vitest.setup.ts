import '@testing-library/jest-dom';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// Cleanup after each test
afterEach(() => {
  cleanup();
});

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock GSAP for test environment compatibility
vi.mock('gsap', () => ({
  default: {
    registerPlugin: vi.fn(),
    fromTo: vi.fn().mockReturnValue({ kill: vi.fn() }),
    to: vi.fn().mockReturnValue({ kill: vi.fn() }),
    set: vi.fn(),
    getProperty: vi.fn().mockReturnValue(0),
  },
}));

vi.mock('gsap/Draggable', () => ({
  Draggable: {
    create: vi.fn().mockReturnValue([{ kill: vi.fn() }]),
  },
}));

// Mock getComputedStyle with getPropertyValue for GSAP compatibility
const originalGetComputedStyle = window.getComputedStyle;
window.getComputedStyle = vi.fn().mockImplementation((element) => {
  const style = originalGetComputedStyle(element);
  return {
    ...style,
    getPropertyValue: vi.fn().mockReturnValue(""),
  };
});

// Mock Audio constructor
global.Audio = vi.fn().mockImplementation(function() {
  return {
    play: vi.fn().mockResolvedValue(undefined),
    pause: vi.fn(),
    volume: 0.5,
    currentTime: 0,
  };
});

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(function(this: any) {
  this.observe = vi.fn();
  this.unobserve = vi.fn();
  this.disconnect = vi.fn();
});
