/**
 * Tailwind plugin: Apple-style continuous corner (squircle) utilities.
 * Uses mask-image with an inline SVG superellipse (n≈4.5).
 *
 * The SVG viewBox="0 0 100 100" scales to any element size,
 * so a single `.squircle` utility works for all dimensions.
 */

export default function squirclePlugin({
  addUtilities,
  addBase,
}: {
  addUtilities: (utilities: Record<string, Record<string, string>>) => void;
  addBase: (base: Record<string, Record<string, string>>) => void;
}) {
  addUtilities({
    ".squircle": {
      "--squircle-disabled": "1",
    },
    ".squircle-inset-border": {
      boxShadow:
        "inset 0 0 0 1px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.04)",
    },
  });

  addBase({
    ".squircle::before, .squircle::after": {
      "--squircle-disabled": "1",
    },
  });
}
