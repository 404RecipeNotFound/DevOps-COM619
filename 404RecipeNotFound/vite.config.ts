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

//lets a .env.local point the proxy at a backend somewhere other than localhost:8082
const env = loadEnv('development', process.cwd(), '')

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    tailwindcss(),
    viteSvgLoader(),

    // Automatically import components
    Components({
      resolvers: [
        // Auto-import icons from unplugin-icons
        IconsResolver({
          // Optional: customize the prefix, default is 'i'
          enabledCollections: ['lucide', 'mdi'],
        }),
      ],
      dts: true,
    }),

    // Enable unplugin-icons
    Icons({
      autoInstall: true, // Automatically downloads icon sets if you use them, meaning if we don't then it doesn't download.
      //Huzzah smaller file sizes!
    }),
  ],
  //the Spring backend lives under /recipe/ (see docs/BACKEND_API.md). Proxying it keeps API calls and the auth cookie
  //same-origin. The trailing slash matters: '/recipe' alone would also catch the app's own /recipes/... pages.
  //preview (used by the e2e tests on CI) reuses this proxy
  //'/api/' is the real controller (everything under /api/v1, see src/api). '/recipe/' is the older API the
  //helpers in src/auth/api were written against
  server: {
    proxy: {
      '/api/': {
        target: env.VITE_API_PROXY_TARGET || 'http://localhost:8082',
        changeOrigin: true,
      },
      '/recipe/': {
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
