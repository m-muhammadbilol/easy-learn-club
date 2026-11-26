import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        burgundy: {
          DEFAULT: "#680B18", // Deep Burgundy
          dark: "#400710",    // Dark Burgundy
          deep: "#680B18",
          light: "#861424",
          surface: "#FDF8F5",
        },
        ivory: {
          DEFAULT: "#F5EBD8", // Ivory
          light: "#FCF8F2",
          dark: "#E8DAC2",
        },
        gold: {
          DEFAULT: "#D7BD87", // Warm Gold
          light: "#EAD7B0",
          dark: "#B89B5F",
        },
        surface: {
          50: "#FAF7F2",
          100: "#F5EBD8",
          200: "#EADCC5",
        }
      },
      fontFamily: {
        serif: ["Georgia", "Cambria", "Times New Roman", "serif"],
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
      },
      boxShadow: {
        academic: "0 4px 20px -2px rgba(64, 7, 16, 0.08), 0 2px 6px -1px rgba(64, 7, 16, 0.04)",
        "academic-lg": "0 10px 30px -4px rgba(64, 7, 16, 0.12), 0 4px 10px -2px rgba(64, 7, 16, 0.06)",
        gold: "0 4px 14px 0 rgba(215, 189, 135, 0.39)",
      },
      animation: {
        "fade-in": "fadeIn 0.4s ease-out forwards",
        "pulse-subtle": "pulseSubtle 2.5s infinite ease-in-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        pulseSubtle: {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.85" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
