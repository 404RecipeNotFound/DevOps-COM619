import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
//added vite-svg-loader because I thought it might be neeeded to manipulate svgs from seperate files. Realised that it is just as easy to
//just put the svg in a vue file. Oh well! Remove before full release.
import viteSvgLoader from 'vite-svg-loader'
import tailwindcss from '@tailwindcss/vite'
import Icons from 'unplugin-icons/vite'
import IconsResolver from 'unplugin-icons/resolver'
import Components from 'unplugin-vue-components/vite'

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
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
