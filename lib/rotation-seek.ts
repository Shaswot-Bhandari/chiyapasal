/**
 * Calculate seek time from rotation angle for vinyl drag-to-seek functionality
 * 
 * @param angle - Rotation angle in degrees (positive or negative, can be multi-revolution)
 * @returns Seek time in seconds
 */
export function calculateSeekTimeFromRotation(angle: number): number {
  // 360 degree rotation = 10 seconds seek shift
  return (angle / 360) * 10;
}
