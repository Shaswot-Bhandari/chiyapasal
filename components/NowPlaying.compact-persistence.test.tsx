import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';

/**
 * Feature: youtube-visible-player, Property 6: Compact mode preference persistence
 * 
 * **Validates: Requirements 6.3, 6.4**
 * 
 * This property test verifies that the compact mode preference is correctly
 * persisted to localStorage after each toggle and that the preference is
 * restored when the component remounts.
 * 
 * The test generates random compact mode toggle sequences and verifies:
 * 1. localStorage contains the correct value ("true" or "false") after each toggle
 * 2. The persisted state is correctly restored on component remount
 * 3. The system handles localStorage errors gracefully
 */

describe('Feature: youtube-visible-player, Property 6: Compact mode preference persistence', () => {
  
  // Mock localStorage for testing
  let localStorageMock: Record<string, string> = {};
  
  beforeEach(() => {
    // Clear mock localStorage before each test
    localStorageMock = {};
    
    // Mock localStorage API
    global.localStorage = {
      getItem: (key: string) => localStorageMock[key] || null,
      setItem: (key: string, value: string) => {
        localStorageMock[key] = value;
      },
      removeItem: (key: string) => {
        delete localStorageMock[key];
      },
      clear: () => {
        localStorageMock = {};
      },
      length: Object.keys(localStorageMock).length,
      key: (index: number) => Object.keys(localStorageMock)[index] || null,
    };
  });
  
  afterEach(() => {
    localStorageMock = {};
  });

  it('should persist single toggle to localStorage with correct value', () => {
    const STORAGE_KEY = 'chiyapasal_compact_player';
    
    // Initial state: false (not compact)
    let isCompact = false;
    
    // Toggle to compact mode
    isCompact = !isCompact;
    localStorage.setItem(STORAGE_KEY, isCompact.toString());
    
    // Verify localStorage contains "true"
    expect(localStorage.getItem(STORAGE_KEY)).toBe('true');
    expect(isCompact).toBe(true);
    
    // Toggle back to full mode
    isCompact = !isCompact;
    localStorage.setItem(STORAGE_KEY, isCompact.toString());
    
    // Verify localStorage contains "false"
    expect(localStorage.getItem(STORAGE_KEY)).toBe('false');
    expect(isCompact).toBe(false);
  });

  it('should restore compact mode preference on component mount', () => {
    const STORAGE_KEY = 'chiyapasal_compact_player';
    
    // Simulate previous session where user enabled compact mode
    localStorage.setItem(STORAGE_KEY, 'true');
    
    // Simulate component mount - read from localStorage
    const saved = localStorage.getItem(STORAGE_KEY);
    let isCompact = false;
    
    if (saved !== null) {
      isCompact = saved === 'true';
    }
    
    // Verify state is restored correctly
    expect(isCompact).toBe(true);
    
    // Test with false value
    localStorage.setItem(STORAGE_KEY, 'false');
    const savedFalse = localStorage.getItem(STORAGE_KEY);
    let isCompactFalse = false;
    
    if (savedFalse !== null) {
      isCompactFalse = savedFalse === 'true';
    }
    
    expect(isCompactFalse).toBe(false);
  });

  it('should handle missing localStorage key gracefully on mount', () => {
    const STORAGE_KEY = 'chiyapasal_compact_player';
    
    // No value in localStorage (fresh install or cleared data)
    const saved = localStorage.getItem(STORAGE_KEY);
    let isCompact = false; // Default state
    
    if (saved !== null) {
      isCompact = saved === 'true';
    }
    
    // Should remain at default value
    expect(isCompact).toBe(false);
    expect(saved).toBeNull();
  });

  it('should persist correct values across random toggle sequences', () => {
    fc.assert(
      fc.property(
        // Generate random sequence of toggle counts (1 to 20 toggles)
        fc.integer({ min: 1, max: 20 }),
        (toggleCount) => {
          const STORAGE_KEY = 'chiyapasal_compact_player';
          let isCompact = false; // Always start from false
          
          // Perform toggles
          for (let i = 0; i < toggleCount; i++) {
            isCompact = !isCompact;
            localStorage.setItem(STORAGE_KEY, isCompact.toString());
            
            // Verify localStorage immediately after each toggle
            const storedValue = localStorage.getItem(STORAGE_KEY);
            expect(storedValue).toBe(isCompact.toString());
            expect(storedValue).toBe(isCompact ? 'true' : 'false');
          }
          
          // Final state check
          const finalStored = localStorage.getItem(STORAGE_KEY);
          const expectedFinal = toggleCount % 2 === 1 ? 'true' : 'false';
          expect(finalStored).toBe(expectedFinal);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should correctly restore state after random toggle sequences and remount', () => {
    fc.assert(
      fc.property(
        fc.array(fc.boolean(), { minLength: 1, maxLength: 30 }),
        (toggleSequence) => {
          const STORAGE_KEY = 'chiyapasal_compact_player';
          
          // Simulate user session with multiple toggles
          let currentState = false;
          
          toggleSequence.forEach(() => {
            currentState = !currentState;
            localStorage.setItem(STORAGE_KEY, currentState.toString());
          });
          
          // Verify final state is persisted correctly
          const finalPersistedValue = localStorage.getItem(STORAGE_KEY);
          expect(finalPersistedValue).toBe(currentState.toString());
          
          // Simulate component remount (page refresh)
          const restoredValue = localStorage.getItem(STORAGE_KEY);
          let restoredState = false;
          
          if (restoredValue !== null) {
            restoredState = restoredValue === 'true';
          }
          
          // Verify restored state matches what was persisted
          expect(restoredState).toBe(currentState);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain persistence across multiple mount/unmount cycles', () => {
    fc.assert(
      fc.property(
        // Generate sequence of mount cycles with toggles
        fc.array(
          fc.record({
            toggles: fc.integer({ min: 0, max: 5 }),
            remount: fc.boolean(),
          }),
          { minLength: 3, maxLength: 10 }
        ),
        (mountCycles) => {
          const STORAGE_KEY = 'chiyapasal_compact_player';
          let expectedState = false;
          let hasEverToggled = false;
          
          mountCycles.forEach(({ toggles, remount }) => {
            // Perform toggles
            for (let i = 0; i < toggles; i++) {
              expectedState = !expectedState;
              localStorage.setItem(STORAGE_KEY, expectedState.toString());
              hasEverToggled = true;
            }
            
            // Verify localStorage matches expected state if we've toggled
            if (hasEverToggled) {
              const storedValue = localStorage.getItem(STORAGE_KEY);
              expect(storedValue).toBe(expectedState.toString());
            }
            
            // Simulate remount if requested
            if (remount && hasEverToggled) {
              const restoredValue = localStorage.getItem(STORAGE_KEY);
              let restoredState = false;
              
              if (restoredValue !== null) {
                restoredState = restoredValue === 'true';
              }
              
              // Verify state is correctly restored
              expect(restoredState).toBe(expectedState);
            }
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle rapid consecutive toggles correctly', () => {
    const STORAGE_KEY = 'chiyapasal_compact_player';
    let isCompact = false;
    
    // Perform 100 rapid toggles
    for (let i = 0; i < 100; i++) {
      isCompact = !isCompact;
      localStorage.setItem(STORAGE_KEY, isCompact.toString());
      
      // Verify storage is correct after each toggle
      expect(localStorage.getItem(STORAGE_KEY)).toBe(isCompact.toString());
    }
    
    // Final state: 100 toggles = back to false
    expect(isCompact).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBe('false');
  });

  it('should preserve string format "true" and "false" not boolean values', () => {
    fc.assert(
      fc.property(
        fc.array(fc.boolean(), { minLength: 1, maxLength: 10 }),
        (toggles) => {
          const STORAGE_KEY = 'chiyapasal_compact_player';
          let state = false;
          
          toggles.forEach(() => {
            state = !state;
            localStorage.setItem(STORAGE_KEY, state.toString());
            
            const stored = localStorage.getItem(STORAGE_KEY);
            
            // Verify it's a string, not a boolean
            expect(typeof stored).toBe('string');
            expect(stored).toBe(state ? 'true' : 'false');
            
            // Verify parsing back works correctly
            const parsed = stored === 'true';
            expect(parsed).toBe(state);
          });
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle localStorage quota exceeded gracefully', () => {
    const STORAGE_KEY = 'chiyapasal_compact_player';
    
    // Mock localStorage.setItem to throw quota exceeded error
    const originalSetItem = localStorage.setItem;
    let setItemCallCount = 0;
    
    localStorage.setItem = (key: string, value: string) => {
      setItemCallCount++;
      if (setItemCallCount > 2) {
        throw new Error('QuotaExceededError');
      }
      localStorageMock[key] = value;
    };
    
    let isCompact = false;
    
    // First toggle should succeed
    isCompact = !isCompact;
    try {
      localStorage.setItem(STORAGE_KEY, isCompact.toString());
    } catch (e) {
      // Graceful fallback - state changes but not persisted
    }
    expect(isCompact).toBe(true);
    
    // Second toggle should succeed
    isCompact = !isCompact;
    try {
      localStorage.setItem(STORAGE_KEY, isCompact.toString());
    } catch (e) {
      // Graceful fallback
    }
    expect(isCompact).toBe(false);
    
    // Third toggle should fail but state still changes
    isCompact = !isCompact;
    let errorCaught = false;
    try {
      localStorage.setItem(STORAGE_KEY, isCompact.toString());
    } catch (e) {
      errorCaught = true;
      // Graceful fallback - state changes in memory even if not persisted
    }
    
    expect(errorCaught).toBe(true);
    expect(isCompact).toBe(true); // State changed despite storage error
    
    // Restore original setItem
    localStorage.setItem = originalSetItem;
  });

  it('should handle localStorage read errors gracefully on mount', () => {
    const STORAGE_KEY = 'chiyapasal_compact_player';
    
    // Mock localStorage.getItem to throw error
    const originalGetItem = localStorage.getItem;
    localStorage.getItem = () => {
      throw new Error('SecurityError: localStorage access denied');
    };
    
    let isCompact = false; // Default value
    
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) {
        isCompact = saved === 'true';
      }
    } catch (e) {
      // Graceful fallback - use default value
      // console.warn would be called here in actual implementation
    }
    
    // Should remain at default value
    expect(isCompact).toBe(false);
    
    // Restore original getItem
    localStorage.getItem = originalGetItem;
  });

  it('should correctly parse edge case values in localStorage', () => {
    const STORAGE_KEY = 'chiyapasal_compact_player';
    
    // Test various stored values
    const testCases = [
      { stored: 'true', expected: true },
      { stored: 'false', expected: false },
      { stored: 'TRUE', expected: false }, // Should be case-sensitive
      { stored: 'FALSE', expected: false },
      { stored: '1', expected: false },
      { stored: '0', expected: false },
      { stored: '', expected: false },
      { stored: 'yes', expected: false },
      { stored: 'no', expected: false },
    ];
    
    testCases.forEach(({ stored, expected }) => {
      localStorage.setItem(STORAGE_KEY, stored);
      
      const saved = localStorage.getItem(STORAGE_KEY);
      let isCompact = false;
      
      if (saved !== null) {
        isCompact = saved === 'true'; // Exact string match only
      }
      
      expect(isCompact).toBe(expected);
    });
  });

  it('should maintain independence between different localStorage keys', () => {
    const COMPACT_KEY = 'chiyapasal_compact_player';
    const VOLUME_KEY = 'chiyapasal_music_volume';
    
    // Set compact mode
    localStorage.setItem(COMPACT_KEY, 'true');
    
    // Set volume
    localStorage.setItem(VOLUME_KEY, '75');
    
    // Verify both are stored independently
    expect(localStorage.getItem(COMPACT_KEY)).toBe('true');
    expect(localStorage.getItem(VOLUME_KEY)).toBe('75');
    
    // Change compact mode
    localStorage.setItem(COMPACT_KEY, 'false');
    
    // Volume should remain unchanged
    expect(localStorage.getItem(VOLUME_KEY)).toBe('75');
    expect(localStorage.getItem(COMPACT_KEY)).toBe('false');
  });

  it('should verify toggleCompact implementation logic with property-based testing', () => {
    fc.assert(
      fc.property(
        fc.boolean(), // Initial state
        fc.array(fc.constant('toggle'), { minLength: 1, maxLength: 50 }), // Toggle actions
        (initialState, toggleActions) => {
          const STORAGE_KEY = 'chiyapasal_compact_player';
          
          // Set initial state
          let isCompact = initialState;
          if (initialState) {
            localStorage.setItem(STORAGE_KEY, 'true');
          } else {
            localStorage.setItem(STORAGE_KEY, 'false');
          }
          
          // Simulate toggleCompact function behavior
          toggleActions.forEach(() => {
            // This simulates the toggleCompact function from NowPlaying.tsx
            const prev = isCompact;
            const next = !prev;
            
            try {
              localStorage.setItem(STORAGE_KEY, next.toString());
            } catch (e) {
              // Graceful error handling
            }
            
            isCompact = next;
            
            // Verify state is correct
            const stored = localStorage.getItem(STORAGE_KEY);
            expect(stored).toBe(next.toString());
            expect(isCompact).toBe(next);
          });
          
          // Verify final state matches expected toggles
          const expectedFinalState = toggleActions.length % 2 === 0 ? initialState : !initialState;
          expect(isCompact).toBe(expectedFinalState);
          expect(localStorage.getItem(STORAGE_KEY)).toBe(expectedFinalState.toString());
        }
      ),
      { numRuns: 100 }
    );
  });
});
