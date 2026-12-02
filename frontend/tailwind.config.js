export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ['"IBM Plex Sans"', "system-ui", "sans-serif"] },
      colors: { ink: "#12263A", teal: { DEFAULT: "#0F766E", soft: "#D5EFEA" }, amber: { DEFAULT: "#B45309", soft: "#FBE8CC" }, paper: "#EEF2F6" },
    },
  },
};

