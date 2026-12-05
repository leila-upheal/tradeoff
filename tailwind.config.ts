import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Upheal V5 tokens (violet accent; no product colour needed here)
        canvas: "#ffffff",
        ink: "#171938",
        body: "#475467",
        lead: "#3d4066",
        muted: "#667085",
        mist: "#f9fafb",
        line: "#e4e7ec",
        lavender: { DEFAULT: "#f5f1ff", line: "#ece4fe" },
        accent: {
          DEFAULT: "#6927f0",
          soft: "#f1ebfe",
          deep: "#5a1fd6",
        },
        danger: "#b42318",
        success: { DEFAULT: "#067647", soft: "#ecfdf3" },
        sand: "#f2f4f7",
      },
      boxShadow: {
        soft: "0 22px 50px rgba(17, 24, 39, 0.18)",
      },
      fontFamily: {
        sans: ["var(--font-sans)"],
        display: ["var(--font-display)"],
      },
    },
  },
  plugins: [],
};

export default config;
