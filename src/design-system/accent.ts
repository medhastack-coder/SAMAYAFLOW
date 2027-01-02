import type { CSSProperties } from 'react';

/** How bright a #rrggbb colour looks, from 0 to 1 (WCAG relative luminance) */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Black or white, whichever is easier to read on the colour */
export const textOn = (hex: string) => (1.05 / (luminance(hex) + 0.05) >= (luminance(hex) + 0.05) / 0.05 ? '#ffffff' : '#000000');

/**
 * CSS variables that give one part of the app a business's own colour. Near-black is the
 * normal look, which also has a dark version, so it changes nothing.
 */
export function accentVariables(hex: string | null | undefined): CSSProperties {
  const colours = hex && /^#[0-9a-f]{6}$/i.test(hex) && luminance(hex) > 0.02 ? { '--primary': hex, '--primary-foreground': textOn(hex) } : {};
  return colours as CSSProperties;
}
