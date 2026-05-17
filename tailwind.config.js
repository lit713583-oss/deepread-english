/** @type {import('tailwindcss').Config} */

function squirclePlugin({ addUtilities, addBase }) {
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

export default {
  darkMode: "class",
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      borderRadius: {
        // Apple-proportioned continuous-corner radii
        // Ratio: radius ≈ element_width × 0.054, adjusted for visual balance
        'sm': '6px',    // was 2px  — inline highlights / tiny badges
        'md': '10px',   // was 6px  — chips, small badges (~44px target)
        'lg': '14px',   // was 8px  — medium components, toolbar buttons
        'xl': '20px',   // was 12px — cards, sections (~240px target)
        '2xl': '26px',  // was 16px — large panels, modals (~360px target)
        '3xl': '32px',  // was 24px — full-screen panels
      },
    },
  },
  plugins: [squirclePlugin],
}
