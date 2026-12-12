import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base '/Hsr/' karena situs diterbitkan di https://kimnaji-six.github.io/Hsr/
export default defineConfig({
  base: '/Hsr/',
  plugins: [react()],
});
