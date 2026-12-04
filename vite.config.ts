import { defineConfig } from "vite-plus";

export default defineConfig({
  // --no-fmt: formatting is handled entirely by Biome now (bun run staged /
  // scripts/biome-staged.sh, invoked earlier in .vite-hooks/pre-commit) — this
  // step's job is just oxlint's --fix, so staged files don't get reformatted
  // a second time by oxfmt (a separate, no-longer-used formatter) right after.
  staged: {
    "*": "vp check --fix --no-fmt",
  },
  lint: {
    ignorePatterns: [
      "node_modules/**",
      "**/node_modules/**",
      "apps/web/.svelte-kit/**",
      "apps/web/build/**",
      "apps/web/.output/**",
      "apps/server/dist/**",
      "apps/docs/dist/**",
      "apps/docs/.astro/**",
      "local.yaml",
    ],
    options: {
      typeAware: false,
      typeCheck: false,
    },
  },
});
