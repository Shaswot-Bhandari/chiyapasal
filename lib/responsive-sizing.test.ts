import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { calculateResponsiveDimensions } from './responsive-sizing';

/**
 * Feature: youtube-visible-player, Property 2: Responsive dimension calculation
 * 
 * **Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6**
 * 
 * This property test verifies that the responsive sizing logic correctly calculates
 * iframe dimensions based on viewport width, viewport height, and display mode.
 * 
 * The test generates random viewport widths (300-2000px) and heights (400-1200px),
 * then verifies the calculated dimensions match the expected formulas for:
 * - Collapsed mode: 64×64 (mobile) or 80×80 (desktop)
 * - Expanded mode: Responsive breakpoints with safety constraints
 * - Compact mode: Always 28×28
 */
describe('Feature: youtube-visible-player, Property 2: Responsive dimension calculation', () => {
  
  it('should calculate correct dimensions for collapsed mode across all viewport widths', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 300, max: 2000 }), // viewport width
        fc.integer({ min: 400, max: 1200 }), // viewport height
        (vw, vh) => {
          const result = calculateResponsiveDimensions(vw, vh, 'collapsed');
          
          // Collapsed mode dimensions depend on viewport width breakpoint
          if (vw < 640) {
            expect(result.w).toBe(64);
            expect(result.h).toBe(64);
          } else {
            expect(result.w).toBe(80);
            expect(result.h).toBe(80);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should calculate correct dimensions for expanded mode with proper breakpoints', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 300, max: 2000 }), // viewport width
        fc.integer({ min: 400, max: 1200 }), // viewport height
        (vw, vh) => {
          const result = calculateResponsiveDimensions(vw, vh, 'expanded');
          
          // Determine expected base dimensions based on viewport width
          let expectedBaseW: number, expectedBaseH: number;
          
          if (vw <= 400) {
            expectedBaseW = 280;
            expectedBaseH = 158;
          } else if (vw <= 639) {
            expectedBaseW = 320;
            expectedBaseH = 180;
          } else if (vw <= 1023) {
            expectedBaseW = 480;
            expectedBaseH = 270;
          } else {
            expectedBaseW = 640;
            expectedBaseH = 360;
          }
          
          // Apply safety constraints (90vw, 80vh)
          const maxW = vw * 0.9;
          const maxH = vh * 0.8;
          
          let expectedW = expectedBaseW;
          let expectedH = expectedBaseH;
          
          // Preserve aspect ratio when applying constraints
          if (expectedW > maxW) {
            expectedW = maxW;
            expectedH = (expectedW * expectedBaseH) / expectedBaseW;
          }
          if (expectedH > maxH) {
            expectedH = maxH;
            expectedW = (expectedH * expectedBaseW) / expectedBaseH;
          }
          
          // Floor values to match implementation
          expectedW = Math.floor(expectedW);
          expectedH = Math.floor(expectedH);
          
          expect(result.w).toBe(expectedW);
          expect(result.h).toBe(expectedH);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should always return 28×28 for compact mode regardless of viewport', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 300, max: 2000 }), // viewport width
        fc.integer({ min: 400, max: 1200 }), // viewport height
        (vw, vh) => {
          const result = calculateResponsiveDimensions(vw, vh, 'compact');
          
          expect(result.w).toBe(28);
          expect(result.h).toBe(28);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should respect 90vw safety constraint in expanded mode', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 300, max: 2000 }), // viewport width
        fc.integer({ min: 400, max: 1200 }), // viewport height
        (vw, vh) => {
          const result = calculateResponsiveDimensions(vw, vh, 'expanded');
          
          // Result should never exceed 90% of viewport width
          const maxW = vw * 0.9;
          expect(result.w).toBeLessThanOrEqual(Math.floor(maxW));
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should respect 80vh safety constraint in expanded mode', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 300, max: 2000 }), // viewport width
        fc.integer({ min: 400, max: 1200 }), // viewport height
        (vw, vh) => {
          const result = calculateResponsiveDimensions(vw, vh, 'expanded');
          
          // Result should never exceed 80% of viewport height
          const maxH = vh * 0.8;
          expect(result.h).toBeLessThanOrEqual(Math.floor(maxH));
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should preserve aspect ratio when safety constraints are applied', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 300, max: 2000 }), // viewport width
        fc.integer({ min: 400, max: 1200 }), // viewport height
        (vw, vh) => {
          const result = calculateResponsiveDimensions(vw, vh, 'expanded');
          
          // Determine expected base dimensions
          let baseW: number, baseH: number;
          
          if (vw <= 400) {
            baseW = 280;
            baseH = 158;
          } else if (vw <= 639) {
            baseW = 320;
            baseH = 180;
          } else if (vw <= 1023) {
            baseW = 480;
            baseH = 270;
          } else {
            baseW = 640;
            baseH = 360;
          }
          
          const expectedAspectRatio = baseW / baseH;
          const actualAspectRatio = result.w / result.h;
          
          // Allow for small floating point differences due to Math.floor
          // The aspect ratio should be preserved within 1% tolerance
          const tolerance = 0.01;
          const ratioDifference = Math.abs(actualAspectRatio - expectedAspectRatio);
          const allowedDifference = expectedAspectRatio * tolerance;
          
          expect(ratioDifference).toBeLessThan(allowedDifference);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should return dimensions that match viewport breakpoint formulas', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 300, max: 2000 }), // viewport width
        fc.integer({ min: 400, max: 1200 }), // viewport height
        (vw, vh) => {
          const result = calculateResponsiveDimensions(vw, vh, 'expanded');
          
          // The result must correspond to one of the defined breakpoints
          // after constraints are applied
          const breakpoints = [
            { maxVw: 400, w: 280, h: 158 },
            { maxVw: 639, w: 320, h: 180 },
            { maxVw: 1023, w: 480, h: 270 },
            { maxVw: Infinity, w: 640, h: 360 },
          ];
          
          // Find the correct breakpoint for this viewport width
          const breakpoint = breakpoints.find(bp => vw <= bp.maxVw)!;
          
          // Apply safety constraints
          const maxW = vw * 0.9;
          const maxH = vh * 0.8;
          
          let expectedW = breakpoint.w;
          let expectedH = breakpoint.h;
          
          if (expectedW > maxW) {
            expectedW = maxW;
            expectedH = (expectedW * breakpoint.h) / breakpoint.w;
          }
          if (expectedH > maxH) {
            expectedH = maxH;
            expectedW = (expectedH * breakpoint.w) / breakpoint.h;
          }
          
          expectedW = Math.floor(expectedW);
          expectedH = Math.floor(expectedH);
          
          expect(result.w).toBe(expectedW);
          expect(result.h).toBe(expectedH);
        }
      ),
      { numRuns: 100 }
    );
  });
});
