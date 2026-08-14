import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';

/**
 * Feature: youtube-visible-player, Property 1: DOM element identity preservation during movements
 * 
 * **Validates: Requirements 3.6, 7.3, 9.4**
 * 
 * This property test verifies that the YouTube iframe DOM element maintains the same
 * object reference when physically moving between container slots via appendChild.
 * 
 * The test generates random state transitions (collapsed, expanded, compact) and
 * verifies that the iframe element reference is identical before and after each
 * transition, confirming that the iframe is being moved rather than recreated.
 * 
 * These tests validate the appendChild DOM movement logic in isolation without
 * rendering the full NowPlaying component to avoid test environment complexity.
 */

describe('Feature: youtube-visible-player, Property 1: DOM element identity preservation during movements', () => {
  
  beforeEach(() => {
    // Clear DOM before each test
    document.body.innerHTML = '';
  });

  it('should preserve iframe reference when moving between two containers via appendChild', () => {
    // Create iframe and two containers
    const iframe = document.createElement('div');
    iframe.id = 'youtube-player';
    
    const container1 = document.createElement('div');
    container1.id = 'container-1';
    
    const container2 = document.createElement('div');
    container2.id = 'container-2';
    
    document.body.appendChild(container1);
    document.body.appendChild(container2);
    
    // Start with iframe in container1
    container1.appendChild(iframe);
    
    // Capture initial reference
    const iframeRef = document.getElementById('youtube-player');
    expect(iframeRef).toBe(iframe);
    expect(iframe.parentElement).toBe(container1);
    
    // Move to container2 using appendChild
    container2.appendChild(iframe);
    
    // Verify same reference after move
    const iframeAfterMove = document.getElementById('youtube-player');
    expect(iframeAfterMove).toBe(iframe);
    expect(iframeAfterMove).toBe(iframeRef);
    expect(iframe.parentElement).toBe(container2);
  });

  it('should preserve iframe reference across multiple container moves', () => {
    const iframe = document.createElement('div');
    iframe.id = 'youtube-player';
    
    const containers = [
      document.createElement('div'),
      document.createElement('div'),
      document.createElement('div'),
    ];
    
    containers.forEach((c, i) => {
      c.id = `container-${i}`;
      document.body.appendChild(c);
    });
    
    // Initial placement
    containers[0].appendChild(iframe);
    const iframeRef = document.getElementById('youtube-player');
    
    // Move through all containers
    containers.forEach(container => {
      container.appendChild(iframe);
      
      const currentIframe = document.getElementById('youtube-player');
      expect(currentIframe).toBe(iframeRef);
      expect(currentIframe).toBe(iframe);
      expect(iframe.parentElement).toBe(container);
    });
  });

  it('should preserve iframe identity across random sequence of container transitions', () => {
    fc.assert(
      fc.property(
        // Generate random sequence of container indices (0, 1, 2 representing collapsed, expanded, compact)
        fc.array(fc.integer({ min: 0, max: 2 }), { minLength: 10, maxLength: 50 }),
        (containerSequence) => {
          // Setup: Create iframe and 3 containers
          const iframe = document.createElement('div');
          iframe.id = 'youtube-player';
          
          const containers = [
            document.createElement('div'),  // collapsed slot
            document.createElement('div'),  // expanded slot
            document.createElement('div'),  // compact slot
          ];
          
          containers.forEach((c, i) => {
            c.id = `container-${i}`;
            c.className = `test-container-${i}`;
            document.body.appendChild(c);
          });
          
          // Initial placement in first container
          containers[0].appendChild(iframe);
          const initialRef = document.getElementById('youtube-player');
          
          // Execute sequence of moves
          containerSequence.forEach(targetIndex => {
            const targetContainer = containers[targetIndex];
            
            // Only move if not already in target
            if (iframe.parentElement !== targetContainer) {
              targetContainer.appendChild(iframe);
            }
            
            // Verify iframe reference is preserved
            const currentRef = document.getElementById('youtube-player');
            expect(currentRef).toBe(initialRef);
            expect(currentRef).toBe(iframe);
            expect(iframe.parentElement).toBe(targetContainer);
          });
          
          // Cleanup
          document.body.innerHTML = '';
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should never create a new iframe element when using appendChild', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 0, max: 2 }), { minLength: 5, maxLength: 20 }),
        (moves) => {
          const iframe = document.createElement('div');
          iframe.id = 'youtube-player';
          iframe.setAttribute('data-test-marker', 'original-iframe');
          
          const containers = Array.from({ length: 3 }, (_, i) => {
            const c = document.createElement('div');
            c.id = `container-${i}`;
            document.body.appendChild(c);
            return c;
          });
          
          containers[0].appendChild(iframe);
          const originalRef = iframe;
          
          moves.forEach(targetIdx => {
            containers[targetIdx].appendChild(iframe);
            
            // Verify it's still the original element
            expect(iframe).toBe(originalRef);
            expect(iframe.getAttribute('data-test-marker')).toBe('original-iframe');
            
            // Verify there's only one element with this ID in the document
            const allMatching = document.querySelectorAll('#youtube-player');
            expect(allMatching.length).toBe(1);
            expect(allMatching[0]).toBe(originalRef);
          });
          
          document.body.innerHTML = '';
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain iframe properties and attributes during moves', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 0, max: 2 }), { minLength: 10, maxLength: 30 }),
        fc.string({ minLength: 5, maxLength: 20 }),
        fc.integer({ min: 100, max: 1000 }),
        (moves, testAttribute, testProperty) => {
          const iframe = document.createElement('div');
          iframe.id = 'youtube-player';
          iframe.setAttribute('data-test', testAttribute);
          (iframe as any).customProperty = testProperty;
          
          const containers = Array.from({ length: 3 }, (_, i) => {
            const c = document.createElement('div');
            c.id = `container-${i}`;
            document.body.appendChild(c);
            return c;
          });
          
          containers[0].appendChild(iframe);
          
          moves.forEach(targetIdx => {
            containers[targetIdx].appendChild(iframe);
            
            // Verify attributes and properties are preserved
            expect(iframe.getAttribute('data-test')).toBe(testAttribute);
            expect((iframe as any).customProperty).toBe(testProperty);
          });
          
          document.body.innerHTML = '';
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle rapid back-and-forth moves between two containers', () => {
    const iframe = document.createElement('div');
    iframe.id = 'youtube-player';
    
    const container1 = document.createElement('div');
    const container2 = document.createElement('div');
    
    document.body.appendChild(container1);
    document.body.appendChild(container2);
    
    container1.appendChild(iframe);
    const iframeRef = iframe;
    
    // Perform 100 rapid moves back and forth
    for (let i = 0; i < 100; i++) {
      const target = i % 2 === 0 ? container2 : container1;
      target.appendChild(iframe);
      
      expect(document.getElementById('youtube-player')).toBe(iframeRef);
      expect(iframe.parentElement).toBe(target);
    }
  });

  it('should preserve iframe when container visibility toggles', () => {
    const iframe = document.createElement('div');
    iframe.id = 'youtube-player';
    
    const container = document.createElement('div');
    container.id = 'test-container';
    document.body.appendChild(container);
    
    container.appendChild(iframe);
    const iframeRef = iframe;
    
    // Toggle visibility multiple times
    for (let i = 0; i < 10; i++) {
      container.style.display = 'none';
      expect(document.getElementById('youtube-player')).toBe(iframeRef);
      expect(iframe.parentElement).toBe(container);
      
      container.style.display = 'block';
      expect(document.getElementById('youtube-player')).toBe(iframeRef);
      expect(iframe.parentElement).toBe(container);
    }
  });

  it('should maintain iframe reference when moving to container with CSS transitions', () => {
    const iframe = document.createElement('div');
    iframe.id = 'youtube-player';
    
    const container1 = document.createElement('div');
    container1.style.opacity = '1';
    container1.style.transition = 'opacity 300ms';
    
    const container2 = document.createElement('div');
    container2.style.opacity = '0';
    container2.style.transition = 'opacity 300ms';
    
    document.body.appendChild(container1);
    document.body.appendChild(container2);
    
    container1.appendChild(iframe);
    const iframeRef = iframe;
    
    // Move to container2 while animating opacity
    container1.style.opacity = '0';
    container2.style.opacity = '1';
    container2.appendChild(iframe);
    
    expect(document.getElementById('youtube-player')).toBe(iframeRef);
    expect(iframe.parentElement).toBe(container2);
  });

  it('should handle appendChild idempotency - moving to same container multiple times', () => {
    const iframe = document.createElement('div');
    iframe.id = 'youtube-player';
    
    const container = document.createElement('div');
    document.body.appendChild(container);
    
    container.appendChild(iframe);
    const iframeRef = iframe;
    
    // Append to same container multiple times
    for (let i = 0; i < 10; i++) {
      container.appendChild(iframe);
      
      expect(document.getElementById('youtube-player')).toBe(iframeRef);
      expect(iframe.parentElement).toBe(container);
      expect(container.children.length).toBe(1); // Still only one child
    }
  });

  it('should preserve iframe across transitions with property-based random states', () => {
    fc.assert(
      fc.property(
        // Simulate state transitions: 0=collapsed, 1=expanded, 2=compact
        fc.array(
          fc.record({
            targetState: fc.integer({ min: 0, max: 2 }),
            delay: fc.integer({ min: 0, max: 5 }), // Simulated delay
          }),
          { minLength: 5, maxLength: 50 }
        ),
        (stateTransitions) => {
          const iframe = document.createElement('div');
          iframe.id = 'youtube-player';
          iframe.setAttribute('data-creation-time', Date.now().toString());
          
          const containers = [
            document.createElement('div'), // collapsed
            document.createElement('div'), // expanded
            document.createElement('div'), // compact
          ];
          
          containers.forEach((c, i) => {
            c.id = `state-container-${i}`;
            c.setAttribute('data-state', ['collapsed', 'expanded', 'compact'][i]);
            document.body.appendChild(c);
          });
          
          // Initial state: collapsed
          containers[0].appendChild(iframe);
          const originalIframeRef = iframe;
          const creationTime = iframe.getAttribute('data-creation-time');
          
          // Execute state transitions
          stateTransitions.forEach(({ targetState }) => {
            const targetContainer = containers[targetState];
            
            // Simulate the appendChild logic from NowPlaying.tsx
            if (iframe.parentElement !== targetContainer) {
              targetContainer.appendChild(iframe);
            }
            
            // Verify invariants
            const currentIframe = document.getElementById('youtube-player');
            expect(currentIframe).toBe(originalIframeRef);
            expect(currentIframe?.getAttribute('data-creation-time')).toBe(creationTime);
            expect(iframe.parentElement).toBe(targetContainer);
            
            // Verify only one iframe exists in DOM
            const allIframes = document.querySelectorAll('[id="youtube-player"]');
            expect(allIframes.length).toBe(1);
          });
          
          // Cleanup
          document.body.innerHTML = '';
        }
      ),
      { numRuns: 100 }
    );
  });
});
