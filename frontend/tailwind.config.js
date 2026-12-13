/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#08090C",
        panel: "#11141B",
        control: "#181C26",
        "control-hover": "#202634",
        hairline: "#1E2430",
        ink: {
          primary: "#F3F4F6",
          secondary: "#94A3B8",
          muted: "#64748B",
        },
        signal: {
          emerald: "#10B981",
          amber: "#F59E0B",
        },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', '"IBM Plex Sans Arabic"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "SFMono-Regular", "monospace"],
      },
      boxShadow: {
        "panel-highlight": "inset 0 1px 0 0 rgba(255, 255, 255, 0.06)",
        "control-highlight": "inset 0 1px 0 0 rgba(255, 255, 255, 0.07)",
        "hud-float":
          "0 12px 32px -8px rgba(0, 0, 0, 0.72), inset 0 1px 0 0 rgba(255, 255, 255, 0.07)",
      },
    },
  },
  plugins: [],
};
