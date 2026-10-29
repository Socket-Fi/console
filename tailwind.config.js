/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],

  theme: {
    extend: {
      colors: {
        socket: {
          950: "#0f172a",
          900: "#312e81",
          800: "#3730a3",
          mint: "#c7d2fe",
          cloud: "#f1f5f9",
        },
      },
    },
  },
  plugins: [],
};
