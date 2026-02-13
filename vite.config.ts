import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, (process as any).cwd(), '');
  return {
    plugins: [react()],
    // Define process.env to maintain compatibility with the existing code structure
    define: {
      'process.env': JSON.stringify(env)
    }
  };
});