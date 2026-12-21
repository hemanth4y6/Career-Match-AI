export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', "system-ui", "sans-serif"],
        display: ['"Newsreader"', "Georgia", "serif"],
      },
      colors: {
        canvas: "#F5F0E8",
        recessed: "#ECE5D8",
        elevated: "#FFFFFF",
        rail: "#202A3B",
        accent: "#5368D9",
        accentHover: "#4255BD",
        indigoSoft: "#ECEFFA",
        warm: "#D9C7B4",
        sageFill: "#E6EEE9",
        sageInk: "#2D5442",
        ink: "#1A2230",
        secondary: "#525E70",
        muted: "#7C8797",
        hairline: "rgba(32,42,59,0.10)",
        warning: "#B86E1E",
        warningFill: "#FDF3E3",
        danger: "#B8473F",
        dangerFill: "#FCEEEB",
      },
      boxShadow: {
        editorial: "0 24px 70px rgba(32,42,59,0.12)",
      },
      transitionTimingFunction: {
        editorial: "cubic-bezier(0.22,1,0.36,1)",
      },
    },
  },
};
