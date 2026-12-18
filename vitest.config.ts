import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    threads: false,
    clearMocks: true,
    restoreMocks: true,
  },
});
