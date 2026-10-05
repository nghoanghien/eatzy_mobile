module.exports = {
  extends: ["eslint:recommended"],
  env: {
    browser: true,
    es2022: true,
    "react-native/react-native": true,
  },
  parserOptions: {
    ecmaFeatures: {
      jsx: true,
    },
    ecmaVersion: "latest",
    sourceType: "module",
  },
  rules: {
    "no-unused-vars": "off",
  },
};
