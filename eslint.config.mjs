export default [
  {
    ignores: [
      "node_modules/**",
      "public/assets/**",
      ".local-pg/**",
      ".pglite-data/**",
      "storage/**",
    ],
  },
  {
    files: ["server/**/*.js", "scripts/**/*.js", "prisma/seed.js"],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "commonjs",
    },
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    },
  },
  {
    files: ["public/js/**/*.js"],
    languageOptions: {
      ecmaVersion: 2023,
      sourceType: "module",
    },
    rules: {
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    },
  },
];
