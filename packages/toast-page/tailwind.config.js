/** The same theme values as the web app, for the few classes in `ToastRenderer`. */
module.exports = {
  content: ["./src/**/*.tsx"],
  theme: {
    extend: {
      fontFamily: { anton: ["Antonio"] },
      colors: {
        primary: "rgb(120 200 65 / <alpha-value>)",
        warning: "rgb(255 155 47 / <alpha-value>)",
        danger: "rgb(251 65 65 / <alpha-value>)",
      },
    },
  },
};
