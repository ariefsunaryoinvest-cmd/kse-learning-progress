import type { Config } from "tailwindcss";

// Token warna KSE. Lavender/turquoise/charcoal + warna teks/latar diambil dari brief branding.
// Warna status & garis (line, success, warning, danger) adalah turunan yang selaras dengan palet.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        lavender: { DEFAULT: "#E0B0F0", soft: "#EEE8F2" },
        turquoise: { DEFAULT: "#0080B0", dark: "#006B94" },
        charcoal: "#606060",
        background: "#F8F6FA",
        ink: "#38343B",
        muted: "#77727B",
        line: "#E6E0EA",
        success: { DEFAULT: "#2F8F66", soft: "#E1F3EA" },
        warning: { DEFAULT: "#9A6A00", soft: "#FBF1D9" },
        danger: { DEFAULT: "#C8475A", soft: "#FBE6E9" },
      },
      fontFamily: { sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"] },
      boxShadow: { card: "0 1px 2px rgba(56,52,59,0.04), 0 4px 16px rgba(56,52,59,0.05)" },
      borderRadius: { xl: "0.875rem", "2xl": "1.125rem" },
    },
  },
  plugins: [],
};
export default config;
