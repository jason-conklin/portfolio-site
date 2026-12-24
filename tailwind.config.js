/** @type {import("tailwindcss").Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    // Every value comes from the tokens in src/styles/tokens.css.
    colors: {
      transparent: "transparent",
      current: "currentColor",
      ground: "var(--ground)",
      raised: "var(--raised)",
      high: "var(--high)",
      ink: "var(--ink)",
      soft: "var(--soft)",
      line: "var(--line)",
      gold: "var(--gold)",
      accent: "var(--accent)",
    },
    screens: { sm: "40rem", md: "48rem", nav: "60rem", lg: "64rem", xl: "80rem" },
    fontFamily: { sans: "var(--font)", mono: "var(--mono)" },
    fontSize: {
      label: ["var(--text-label)", "1.5"],
      small: ["var(--text-small)", "1.5"],
      body: ["var(--text-body)", "1.58"],
      lead: ["var(--text-lead)", "1.42"],
      h4: ["var(--text-h4)", "1.25"],
      h3: ["var(--text-h3)", "1.12"],
      h2: ["var(--text-h2)", "1.08"],
      h1: ["var(--text-h1)", "1.03"],
    },
    extend: {
      spacing: { gutter: "var(--gutter)", section: "var(--section)" },
      maxWidth: { page: "var(--page)", prose: "36rem" },
    },
  },
  plugins: [],
};
