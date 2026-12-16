import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  appType:'mpa', cacheDir:'node_modules/.tmp/profile-concise-cache',
  plugins:[react(),{name:'private-profile-study',configureServer(server){server.middlewares.use((request,response,next)=>{response.setHeader('X-Robots-Tag','noindex, nofollow');response.setHeader('Cache-Control','no-store');if(request.url==='/'){response.writeHead(302,{Location:'/previews/profile-concise/'});response.end();return}next()})}}],
  server:{host:'127.0.0.1',port:5191,strictPort:true},
  build:{outDir:'node_modules/.tmp/profile-concise-dist',rollupOptions:{input:'previews/profile-concise/index.html'}},
})
