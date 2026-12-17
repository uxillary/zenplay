import {createServer} from 'vite'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {openBrowser} from '../../planning/zenplay-2/tools/browser.mjs'
const output=new URL('../../planning/zenplay-2/evidence/settings-menu-concise-20261216/',import.meta.url)
await mkdir(output,{recursive:true})
const files=['src/components/SettingsPanel.tsx','src/components/UtilityNavigation.tsx','src/components/LocalDataPanel.tsx','src/components/AudioControls.tsx','src/lib/settings.ts','src/main.tsx','src/styles/settings-refresh.css','src/styles/navigation.css','src/styles/solitaire.css','src/components/InstallHelp.tsx']
const hashes={};for(const file of files)hashes[file]=createHash('sha256').update(await readFile(file)).digest('hex')
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false,watch:null},optimizeDeps:{entries:['index.html']}})
await server.listen();const origin=`http://127.0.0.1:${server.httpServer.address().port}`,b=await openBrowser()
try{
 await b.viewport(390,844);await b.navigate(origin+'/settings/');await b.waitFor(`!!document.querySelector('.zp-settings')`)
 await b.evaluate(`localStorage.setItem('zenplay-settings',JSON.stringify({version:6,settings:{theme:'dark'}}))`)
 await b.navigate(origin+'/settings/');await b.waitFor(`!!document.querySelector('.zp-settings')`);await b.evaluate('document.fonts.ready')
 const settings=await b.evaluate(`({height:document.documentElement.scrollHeight,words:document.querySelector('.zp-settings').innerText.trim().split(/\\s+/).length,sections:document.querySelectorAll('.zp-settings-card').length,headings:[...document.querySelectorAll('.zp-settings h2')].map(x=>x.textContent)})`)
 await b.screenshot(new URL('current-settings-phone.png',output))
 await b.click('.zp-site-menu>summary');const menu=await b.evaluate(`({height:document.querySelector('.zp-site-menu-panel').scrollHeight,links:[...document.querySelectorAll('.zp-site-menu-links a')].map(x=>x.textContent.trim())})`)
 await b.screenshot(new URL('current-menu-phone.png',output))
 await writeFile(new URL('current-review.json',output),JSON.stringify({at:new Date().toISOString(),viewport:{width:390,height:844},settings,menu,protectedFiles:hashes},null,2));console.log(JSON.stringify({settings,menu}))
}finally{await b.close();await server.close()}
