import { fileURLToPath } from 'node:url'
import { mergeConfig, defineConfig, configDefaults } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      exclude: [...configDefaults.exclude, 'e2e/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
      //npm run test:coverage writes coverage/lcov.info, which the pipeline passes to SonarQube
      coverage: {
        provider: 'v8',
        //every source file counts, even ones no test imports
        include: ['src/**/*.{ts,vue}'],
        exclude: ['src/**/__tests__/**', 'src/testing/**', 'src/**/*.d.ts'],
        reporter: [
          'text-summary',
          //SonarQube scans from the root of the repo, so the paths in the report have to start from there too
          ['lcov', { projectRoot: fileURLToPath(new URL('../', import.meta.url)) }],
        ],
      },
    },
  }),
)
