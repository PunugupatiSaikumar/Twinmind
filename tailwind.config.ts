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
        border: "#dfe5ec",
        ink: "#0f172a",
        muted: "#5b6472",
        panel: "#ffffff",
        surface: "#f5f7fb",
      },
    },
  },
  plugins: [],
};

export default config;
