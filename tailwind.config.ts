import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/modules/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#FFFFFF",
        surface: "#F7F8F7",
        foreground: "#171717",
        muted: {
          DEFAULT: "#F7F8F7",
          foreground: "#737373",
        },
        border: "#EAEAEA",
        primary: {
          DEFAULT: "#176B52",
          foreground: "#FFFFFF",
          hover: "#125742",
          soft: "#EAF3EF",
        },
        secondary: {
          DEFAULT: "#4778A8",
          foreground: "#FFFFFF",
          soft: "#EEF3F8",
        },
        success: {
          DEFAULT: "#1F7A4D",
          soft: "#E9F5EE",
        },
        warning: {
          DEFAULT: "#B7791F",
          soft: "#FDF6E7",
        },
        danger: {
          DEFAULT: "#B83A3A",
          soft: "#FCEEEE",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      borderRadius: {
        lg: "0.625rem",
        md: "0.5rem",
        sm: "0.375rem",
      },
      boxShadow: {
        subtle: "0 1px 2px 0 rgba(23, 23, 23, 0.04)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
