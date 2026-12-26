import type { Config } from "tailwindcss";

// The driver app wears the same colours as the Bakhaar website.
// brand  = dark green (main buttons)      mint  = light green (now, good)
// accent = orange (cash, look here)       danger = red (stopped, refused)
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["var(--font-manrope)", "system-ui", "sans-serif"] },
      colors: {
        brand: { DEFAULT: "#0E3B2A", deep: "#145238", light: "#DDF3E4", mint: "#DDF3E4", tint: "#056B3D", bright: "#06B263" },
        accent: { DEFAULT: "#FF8F1F", light: "#FFF1DD", soft: "#FFDDB0", tint: "#B4520B", deep: "#101914" },
        danger: { DEFAULT: "#A32517", light: "#FDECEA", soft: "#FADAD6", deep: "#A32517" },
        ink: { DEFAULT: "#101914", soft: "#28342E", muted: "#56615B", faint: "#66706A" },
        line: { DEFAULT: "#DDE3E0", soft: "#EEF1EF" },
        surface: { DEFAULT: "#FFFFFF", page: "#FFFFFF", sunken: "#F3F5F4" },
      },
    },
  },
  plugins: [],
};
export default config;
