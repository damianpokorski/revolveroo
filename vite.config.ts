import { defineConfig } from "vite-plus";

// `vp` is kept purely as the task runner (`vp run -r <script>`) and the git-hook
// dispatcher (`vp config`, see .vite-hooks/). Its bundled linter/formatter —
// oxlint and oxfmt — are no longer invoked anywhere: Biome owns both jobs now
// (see CLAUDE.md's "Linting & formatting"). They still ship inside the vite-plus
// package, so they cannot be uninstalled, only left uncalled; this config is the
// place that would wire them back in, so it deliberately stays empty.
export default defineConfig({});
