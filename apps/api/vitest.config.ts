import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// O esbuild (padrão do Vitest) não emite metadados de decorators; o SWC emite,
// e a injeção de dependência do Nest precisa deles.
export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    include: ['src/**/*.spec.ts', 'prisma/**/*.spec.ts'],
    environment: 'node',
  },
});
