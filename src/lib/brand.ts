/**
 * LeadX brand colours. The stylesheet (src/app/globals.css) uses these exact
 * values; tests/brand.test.ts keeps the two in sync and checks readability.
 */
export const BRAND = {
  ink: "#0D0F0E",
  paper: "#F6F4EE",
  card: "#FFFFFF",
  line: "#E2DED3",
  muted: "#5E5B53",
  signal: "#12C77A",
  signalInk: "#087A4B",
  mint: "#D9F8E8",
  mint2: "#B6F0D2",
  ember: "#FF6B3D",
  emberInk: "#C2410C",
} as const;

function luminance(hex: string): number {
  const value = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((offset) => {
    const channel = parseInt(value.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.03928
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two hex colours, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}
