import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    base: './',
    build: {
      target: 'es2022',
      chunkSizeWarningLimit: single ? 2100 : 900,
      modulePreload: single ? false : undefined,
      rollupOptions: {
        output: single
          ? { inlineDynamicImports: true }
          : {
              // 引擎和剧情代码独立缓存，候潮邮局与归乡列车只在进入相应区域时加载。
              manualChunks(id: string) {
                if (id.includes('/node_modules/three/')) return 'three'
                // 唱机只在标题的潮声室使用。让它跟随动态入口，避免拖进首屏的角色包。
                if (id.includes('/src/actors/') && !id.includes('/src/actors/phonograph')) return 'actors'
              },
            },
      },
    },
    // 现场录制会写入数千张电影帧。开发服务只需要监听代码和网页素材。
    server: {
      strictPort: true,
      watch: {
        ignored: [
          '**/临时/**',
          '**/原始素材/**',
          '**/宣传片/**',
          '**/实机截图/**',
          '**/开发记录/**',
          '**/交付/**',
          '**/孤魂岛.html',
        ],
      },
    },
    preview: { strictPort: true },
  }
})
