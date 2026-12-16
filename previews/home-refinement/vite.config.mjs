import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const previewHeaders = server => { server.middlewares.use((request,response,next) => {
  response.setHeader('X-Robots-Tag','noindex, nofollow')
  response.setHeader('Cache-Control','no-store')
  if (request.url === '/') { response.writeHead(302,{Location:'/previews/home-refinement/'});response.end();return }
  next()
}) }
export default defineConfig({
  appType:'mpa', cacheDir:'node_modules/.tmp/home-refinement-cache',
  plugins:[react(),tailwindcss(),{name:'isolated-homepage-comparison',configureServer:previewHeaders,configurePreviewServer:previewHeaders}],
  server:{host:'127.0.0.1',port:5189,strictPort:true},
  preview:{host:'127.0.0.1',port:5189,strictPort:true},
  build:{outDir:'node_modules/.tmp/home-refinement-dist',rollupOptions:{input:'previews/home-refinement/index.html'}},
})
