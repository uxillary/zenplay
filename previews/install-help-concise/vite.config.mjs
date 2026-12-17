import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
const headers=server=>server.middlewares.use((request,response,next)=>{response.setHeader('X-Robots-Tag','noindex, nofollow');response.setHeader('Cache-Control','no-store');if(request.url==='/'){response.writeHead(302,{Location:'/previews/install-help-concise/'});response.end();return}next()})
export default defineConfig({appType:'mpa',cacheDir:'node_modules/.tmp/install-help-concise-cache',plugins:[react(),{name:'private-install-help-study',configureServer:headers,configurePreviewServer:headers}],server:{host:'127.0.0.1',port:5196,strictPort:true,watch:null},build:{outDir:'node_modules/.tmp/install-help-concise-dist',rollupOptions:{input:'previews/install-help-concise/index.html'}}})
