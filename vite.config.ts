import { defineConfig } from 'vite';
import { vogeldaten } from './vite-plugin-vogeldaten.ts';

export default defineConfig({
  // Relative Pfade: läuft auch in einem Unterordner
  base: './',
  plugins: [vogeldaten()],
});
