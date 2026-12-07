import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./data/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#0B0F19",
        panel: "#131A2A",
        turf: {
          dark: "#0B291E",
          mid: "#0E3325",
          light: "#123D2D",
        },
        cyanAccent: "#00E5FF",
        amberAccent: "#F59E0B",
        crimsonAccent: "#EF4444",
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        hud: "0 12px 40px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
        cyanGlow: "0 0 24px rgba(0, 229, 255, 0.35)",
        amberGlow: "0 0 24px rgba(245, 158, 11, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
