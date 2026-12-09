import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
const root=resolve(fileURLToPath(new URL('../../..',import.meta.url)))
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.md':'text/plain; charset=utf-8','.ts':'text/plain; charset=utf-8','.tsx':'text/plain; charset=utf-8'}
export function createReviewServer(port=4174){
 const server=createServer(async(req,res)=>{
  try{
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
   const relative=pathname==='/'?'planning/zenplay-2/index.html':pathname.slice(1)
   if((!['planning/zenplay-2/','public/cards/','context/','infrastructure/','src/'].some(p=>relative.startsWith(p))&&!['vite.config.ts','package.json','README.md'].includes(relative))||relative.split('/').some(p=>p.startsWith('.')))throw Error('Restricted path')
   const file=resolve(root,relative.endsWith('/')?relative+'index.html':relative)
   if(!file.startsWith(root+sep)||!types[extname(file)])throw Error('Restricted file')
   const body=await readFile(file)
   res.writeHead(200,{'Content-Type':types[extname(file)],'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});res.end(body)
  }catch{res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found')}
 })
 return new Promise(r=>server.listen(port,'127.0.0.1',()=>r(server)))
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const server=await createReviewServer(Number(process.env.ZP01_REVIEW_PORT||4174))
 console.log(`ZP01 review: http://127.0.0.1:${server.address().port}/planning/zenplay-2/index.html`)
}
