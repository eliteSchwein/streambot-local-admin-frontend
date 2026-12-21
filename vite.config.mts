// Plugins
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import Fonts from 'unplugin-fonts/vite'
import Layouts from 'vite-plugin-vue-layouts-next'
import Vue from '@vitejs/plugin-vue'
import VueRouter from 'vue-router/vite'
import Vuetify, { transformAssetUrls } from 'vite-plugin-vuetify'

// Utilities
import { defineConfig } from 'vite'
import { fileURLToPath, URL } from 'node:url'

const backendProxy = {
  target: 'http://localhost:8105/',
  changeOrigin: true,
  secure: true,
}

const fixLayerOrder = {
  name: 'vuetify-layer-order',
  transformIndexHtml: {
    order: 'pre',
    handler: () => [{
      tag: 'style',
      injectTo: 'head-prepend',
      children: '@layer vuetify-core,vuetify-components,vuetify-overrides,vuetify-utilities,vuetify-final;'
    }]
  }
};

// https://vitejs.dev/config/
export default defineConfig({
  base: '/commander',
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vue-runtime',
              test: /[\\/]node_modules[\\/](?:@vue[\\/](?:reactivity|runtime-core|runtime-dom|shared)|vue|vue-router|pinia)[\\/]/,
            },
          ],
        },
      },
    },
  },
  plugins: [
    fixLayerOrder,
    VueRouter({
      dts: 'src/typed-router.d.ts',
    }),
    Layouts(),
    AutoImport({
      imports: [
        'vue',
        {
          'vue-router': ['useRoute', 'useRouter'],
        }
      ],
      dts: 'src/auto-imports.d.ts',
      eslintrc: {
        enabled: true,
      },
      vueTemplate: true,
    }),
    Components({
      dts: 'src/components.d.ts',
    }),
    Vue({
      template: { transformAssetUrls },
    }),
    // https://github.com/vuetifyjs/vuetify-loader/tree/master/packages/vite-plugin#readme
    Vuetify({
      autoImport: true,
      styles: {
        configFile: 'src/styles/settings.scss',
      },
    }),
    Fonts({
      google: {
        families: [ {
          name: 'Roboto',
          styles: 'wght@100;300;400;500;700;900',
        }],
      },
    }),
  ],
  define: { 'process.env': {} },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
    extensions: [
      '.js',
      '.json',
      '.jsx',
      '.mjs',
      '.ts',
      '.tsx',
      '.vue',
    ],
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    proxy: {
      '/config.json': backendProxy,
      '/api/status': backendProxy,
    }
  },
  css: {
    preprocessorOptions: {
      sass: {
        // @ts-ignore
        api: 'modern-compiler',
      },
    },
  },
})
