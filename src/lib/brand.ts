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

function channel(hex: string, offset: number): number {
  const value =
    parseInt(hex.replace("#", "").slice(offset, offset + 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return (
    0.2126 * channel(hex, 0) +
    0.7152 * channel(hex, 2) +
    0.0722 * channel(hex, 4)
  );
}

/** WCAG contrast ratio between two hex colours, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const first = luminance(a);
  const second = luminance(b);
  const light = Math.max(first, second);
  const dark = Math.min(first, second);
  return (light + 0.05) / (dark + 0.05);
}
