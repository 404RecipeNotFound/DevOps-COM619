import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
//added vite-svg-loader because I thought it might be neeeded to manipulate svgs from seperate files. Realised that it is just as easy to
//just put the svg in a vue file. Oh well! Remove before full release.
import viteSvgLoader from 'vite-svg-loader'
import tailwindcss from '@tailwindcss/vite'
import Icons from 'unplugin-icons/vite'
import IconsResolver from 'unplugin-icons/resolver'
import Components from 'unplugin-vue-components/vite'

const env = loadEnv('development', process.cwd(), '')

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    tailwindcss(),
    viteSvgLoader(),
    Components({
      resolvers: [
        IconsResolver({
          enabledCollections: ['lucide', 'mdi'],
        }),
      ],
      dts: true,
    }),
    Icons({
      autoInstall: true,
    }),
  ],
  server: {
    proxy: {
      '/recipe': {
        target: env.VITE_API_PROXY_TARGET || 'http://localhost:8082',
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
