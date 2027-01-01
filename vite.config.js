import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base '/Hsr/' untuk diterbitkan di GitHub Pages
export default defineConfig({
  base: '/Hsr/',
  plugins: [react()],
  build: {
    // CSS sengaja tidak diubah oleh minifier lain: Lightning CSS sempat
    // dicoba dan mengubah tumpukan font sistem (lebar teks bergeser
    // 2–4 px), jadi pemangkasan dilakukan di sumber lewat
    // `npm run css:prune` yang menghapus aturan tak terpakai saja.
    cssMinify: 'esbuild',
  },
});
