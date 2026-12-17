import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        // Core Palette
        background: "#F8FAFC",
        surface: "#FFFFFF",
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#0F172A",
        },
        popover: {
          DEFAULT: "#FFFFFF",
          foreground: "#0F172A",
        },
        primary: {
          DEFAULT: "#C2410C",
          foreground: "#FFFFFF",
          hover: "#9A3412",
        },
        secondary: {
          DEFAULT: "#0F766E",
          foreground: "#FFFFFF",
          hover: "#115E59",
        },
        accent: {
          DEFAULT: "#EA580C",
          foreground: "#FFFFFF",
          soft: "#FFEDD5",
        },
        muted: {
          DEFAULT: "#F1F5F9",
          foreground: "#475569",
          dim: "#94A3B8",
        },
        border: "#CBD5E1",
        input: "#CBD5E1",
        ring: "#C2410C",
        
        // Soft Indian Cultural Accents
        "soft-green": "#DCFCE7",
        "soft-blue": "#DBEAFE",
        "soft-beige": "#FEF3C7",
        "soft-peach": "#FFEDD5",

        // Text
        ink: {
          primary: "#0F172A",
          secondary: "#334155",
          muted: "#64748B",
        },

        // Status Colors
        status: {
          success: "#059669",
          "success-bg": "#D1FAE5",
          warning: "#D97706",
          "warning-bg": "#FEF3C7",
          error: "#DC2626",
          "error-bg": "#FEE2E2",
          info: "#2563EB",
          "info-bg": "#DBEAFE",
        },
      },
      borderRadius: {
        lg: "var(--radius, 12px)",
        md: "calc(var(--radius, 12px) - 2px)",
        sm: "calc(var(--radius, 12px) - 4px)",
      },
      boxShadow: {
        subtle: "0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)",
        card: "0 2px 6px rgba(41, 45, 50, 0.04), 0 1px 2px rgba(41, 45, 50, 0.02)",
        elevated: "0 10px 25px -5px rgba(41, 45, 50, 0.05), 0 8px 10px -6px rgba(41, 45, 50, 0.03)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
