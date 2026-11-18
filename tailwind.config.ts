import type { Config } from "tailwindcss";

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
        background: "#F8F9F8",
        surface: "#FFFFFF",
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#292D32",
        },
        popover: {
          DEFAULT: "#FFFFFF",
          foreground: "#292D32",
        },
        primary: {
          DEFAULT: "#829B91",
          foreground: "#FFFFFF",
          hover: "#728A81",
        },
        secondary: {
          DEFAULT: "#A9B9AE",
          foreground: "#292D32",
          hover: "#98A99D",
        },
        accent: {
          DEFAULT: "#829B91",
          foreground: "#FFFFFF",
          soft: "#E8F0EB",
        },
        muted: {
          DEFAULT: "#F0F2F0",
          foreground: "#737B80",
          dim: "#A0A6AA",
        },
        border: "#E8EAE8",
        input: "#E8EAE8",
        ring: "#829B91",
        
        // Soft Indian Cultural Accents
        "soft-green": "#E8F0EB",
        "soft-blue": "#EAF0F6",
        "soft-beige": "#F4F0E8",
        "soft-peach": "#F7ECE7",

        // Text
        ink: {
          primary: "#292D32",
          secondary: "#737B80",
          muted: "#A0A6AA",
        },

        // Status Colors
        status: {
          success: "#739C83",
          "success-bg": "#E9F2EB",
          warning: "#D6A66C",
          "warning-bg": "#FBF1DF",
          error: "#CF8585",
          "error-bg": "#F8E9E7",
          info: "#829BB5",
          "info-bg": "#EAF0F6",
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
  plugins: [require("tailwindcss-animate")],
};

export default config;
