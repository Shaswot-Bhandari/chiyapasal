import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { calculateSeekTimeFromRotation } from './rotation-seek';

/**
 * Feature: youtube-visible-player, Property 5: Rotation-to-seek time calculation
 * 
 * **Validates: Requirements 4.3**
 * 
 * This property test verifies that the rotation-to-seek time calculation correctly
 * converts rotation angles to seek times for the vinyl drag-to-seek functionality.
 * 
 * The formula is: seek time = (angle / 360) * 10 seconds
 * 
 * The test generates random rotation angles including:
 * - Positive angles (clockwise rotation)
 * - Negative angles (counter-clockwise rotation)
 * - Multi-revolution rotations (angles > 360 or < -360)
 * 
 * This validates that users can drag the vinyl in any direction and any amount
 * to seek through the track.
 */
describe('Feature: youtube-visible-player, Property 5: Rotation-to-seek time calculation', () => {
  
  it('should calculate seek time as (angle / 360) * 10 for any rotation angle', () => {
    fc.assert(
      fc.property(
        // Generate rotation angles from -1440 to +1440 degrees (4 full revolutions in either direction)
        fc.double({ min: -1440, max: 1440, noNaN: true }),
        (angle) => {
          const seekTime = calculateSeekTimeFromRotation(angle);
          const expectedSeekTime = (angle / 360) * 10;
          
          // Use approximate equality due to floating point arithmetic
          expect(seekTime).toBeCloseTo(expectedSeekTime, 10);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should return positive seek time for positive (clockwise) rotation', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.1, max: 1440, noNaN: true }),
        (angle) => {
          const seekTime = calculateSeekTimeFromRotation(angle);
          expect(seekTime).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should return negative seek time for negative (counter-clockwise) rotation', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -1440, max: -0.1, noNaN: true }),
        (angle) => {
          const seekTime = calculateSeekTimeFromRotation(angle);
          expect(seekTime).toBeLessThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should return 0 for 0 degree rotation', () => {
    const seekTime = calculateSeekTimeFromRotation(0);
    expect(seekTime).toBe(0);
  });

  it('should return exactly 10 seconds for 360 degree rotation', () => {
    const seekTime = calculateSeekTimeFromRotation(360);
    expect(seekTime).toBeCloseTo(10, 10);
  });

  it('should return exactly -10 seconds for -360 degree rotation', () => {
    const seekTime = calculateSeekTimeFromRotation(-360);
    expect(seekTime).toBeCloseTo(-10, 10);
  });

  it('should scale linearly for multi-revolution rotations', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 10 }), // number of full revolutions
        (revolutions) => {
          const angle = revolutions * 360;
          const seekTime = calculateSeekTimeFromRotation(angle);
          const expectedSeekTime = revolutions * 10;
          
          expect(seekTime).toBeCloseTo(expectedSeekTime, 10);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should handle fractional rotations correctly', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.1, max: 359.9, noNaN: true }),
        (angle) => {
          const seekTime = calculateSeekTimeFromRotation(angle);
          const expectedSeekTime = (angle / 360) * 10;
          
          // Verify the calculation is accurate for partial rotations
          expect(seekTime).toBeCloseTo(expectedSeekTime, 10);
          
          // A partial rotation should give less than 10 seconds
          expect(Math.abs(seekTime)).toBeLessThan(10);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should be symmetric for positive and negative rotations', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.1, max: 1440, noNaN: true }),
        (angle) => {
          const positiveSeekTime = calculateSeekTimeFromRotation(angle);
          const negativeSeekTime = calculateSeekTimeFromRotation(-angle);
          
          // Positive and negative angles should produce opposite seek times
          expect(positiveSeekTime).toBeCloseTo(-negativeSeekTime, 10);
        }
      ),
      { numRuns: 100 }
    );
  });
});
