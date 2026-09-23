import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build` makes one self-contained dist/index.html.
// Open it straight from disk in Chrome, or host it anywhere.
export default defineConfig({
  // Relative paths, so the build also works from disk and on GitHub Pages.
  base: './',
  plugins: [viteSingleFile()],
})
