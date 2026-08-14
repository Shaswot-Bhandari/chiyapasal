/**
 * Calculate responsive dimensions for the YouTube player iframe
 * based on viewport width and height
 */
export function calculateResponsiveDimensions(
  viewportWidth: number,
  viewportHeight: number,
  mode: 'collapsed' | 'expanded' | 'compact'
): { w: number; h: number } {
  // Compact mode always returns 28x28
  if (mode === 'compact') {
    return { w: 28, h: 28 };
  }

  // Collapsed mode (vinyl slot) depends on viewport width
  if (mode === 'collapsed') {
    if (viewportWidth < 640) {
      return { w: 64, h: 64 };
    } else {
      return { w: 80, h: 80 };
    }
  }

  // Expanded mode has complex responsive logic
  let baseW: number, baseH: number;

  if (viewportWidth <= 400) {
    baseW = 280;
    baseH = 158;
  } else if (viewportWidth <= 639) {
    baseW = 320;
    baseH = 180;
  } else if (viewportWidth <= 1023) {
    baseW = 480;
    baseH = 270;
  } else {
    baseW = 640;
    baseH = 360;
  }

  // Apply safety constraints
  const maxW = viewportWidth * 0.9;
  const maxH = viewportHeight * 0.8;

  let finalW = baseW;
  let finalH = baseH;

  // Preserve aspect ratio when applying constraints
  if (finalW > maxW) {
    finalW = maxW;
    finalH = (finalW * baseH) / baseW;
  }
  if (finalH > maxH) {
    finalH = maxH;
    finalW = (finalH * baseW) / baseH;
  }

  return { w: Math.floor(finalW), h: Math.floor(finalH) };
}
