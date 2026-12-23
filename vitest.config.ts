import { defineConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

// Takes only the alias and the constants from vite.config.ts.
// The Vite plugins (PWA included) stay out of the test run.
export default defineConfig({
  resolve: viteConfig.resolve,
  define: viteConfig.define,
  test: {
    // A file that needs the DOM starts with: // @vitest-environment jsdom
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
