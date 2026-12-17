// ZP01 evidence tooling. Real Edge, isolated temporary profile; never a user profile.
import { spawn, spawnSync } from 'node:child_process'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const pause = ms => new Promise(r => setTimeout(r, ms))
export const stopBrowserProcess = child => {
  if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return
  const profile = child.spawnargs.find(arg => arg.startsWith('--user-data-dir='))?.slice('--user-data-dir='.length)
  if (!profile?.toLowerCase().startsWith(join(tmpdir(), 'zenplay-').toLowerCase()) || !child.spawnargs.includes('--headless=new')) throw Error('Refusing to stop a browser outside the disposable ZenPlay test profile')
  if (globalThis.process.platform === 'win32') {
    const result = spawnSync('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore', timeout: 10000 })
    if (result.status !== 0) child.kill()
  } else child.kill()
}
export const closeBrowserConnection = async (socket, child) => {
  if (!socket || socket.readyState !== 1) { stopBrowserProcess(child); return }
  // Edge's Windows launcher can exit before its real browser process. Closing
  // the owned CDP browser is reliable even when that launcher PID is gone.
  await new Promise(resolve => {
    let settled = false
    const finish = () => { if (settled) return; settled = true; clearTimeout(timer); socket.close(); resolve() }
    const timer = setTimeout(() => { stopBrowserProcess(child); finish() }, 3000)
    socket.addEventListener('close', finish, { once: true })
    try { socket.send(JSON.stringify({ id: 1000000000, method: 'Browser.close' })) } catch { stopBrowserProcess(child); finish() }
  })
}
export async function openBrowser() {
  const profile = await mkdtemp(join(tmpdir(), 'zenplay-zp01-'))
  const process = spawn(globalThis.process.env.ZENPLAY_TEST_BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    ['--headless=new', ...(globalThis.process.env.ZENPLAY_TEST_DISABLE_GPU==='1'?['--disable-gpu']:[]), '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-background-networking', 'about:blank'],
    { windowsHide: true, stdio: 'ignore' })
  let port
  for (let i=0; i<100; i++) { try { port=Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]); break } catch { await pause(100) } }
  if (!port) { stopBrowserProcess(process); throw Error('Edge debug port unavailable') }
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {method:'PUT'})).json()
  const socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((r,j)=>{socket.onopen=r;socket.onerror=j})
  let serial=0
  const pending=new Map(), events=[]
  socket.onmessage=({data})=>{
    const m=JSON.parse(data), p=pending.get(m.id)
    if (!p) { if(m.method) events.push(m); return }
    pending.delete(m.id); clearTimeout(p.timer)
    m.error ? p.reject(Error(JSON.stringify(m.error))) : p.resolve(m.result)
  }
  const send=(method,params={})=>new Promise((resolve,reject)=>{
    const id=++serial, timer=setTimeout(()=>{pending.delete(id);reject(Error(`CDP timeout ${method}`))},25000)
    pending.set(id,{resolve,reject,timer});socket.send(JSON.stringify({id,method,params}))
  })
  const evaluate=async expression=>{
    const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})
    if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails))
    return r.result.value
  }
  const waitFor=async expr=>{for(let i=0;i<150;i++){try{if(typeof expr==='function'?await expr():await evaluate(expr))return}catch{}await pause(100)}throw Error(`Not ready: ${expr}`)}
  const navigate=async url=>{
    const target=new URL(url).href
    const navigation=await send('Page.navigate',{url:target})
    if(navigation.errorText)throw Error(navigation.errorText)
    // A prior document can still be complete when Page.navigate first returns.
    // Wait for this loader, including same-URL reloads and offline worker replies.
    if(navigation.loaderId)await waitFor(()=>events.some(e=>e.method==='Page.lifecycleEvent'&&e.params.loaderId===navigation.loaderId&&e.params.name==='load'))
    await waitFor(`document.readyState==='complete' && location.href===${JSON.stringify(target)}`)
    await pause(250)
  }
  const viewport=async(width,height,mobile=width<768)=>{
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
    await send('Emulation.setTouchEmulationEnabled',{enabled:mobile})
    await pause(120)
  }
  const screenshot=async(path,full=false)=>{
    const params={format:'png',captureBeyondViewport:full}
    if(full){const m=await send('Page.getLayoutMetrics');params.clip={x:0,y:0,width:m.cssContentSize.width,height:m.cssContentSize.height,scale:1}}
    await writeFile(path,Buffer.from((await send('Page.captureScreenshot',params)).data,'base64'))
  }
  const point=async selector=>evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing selector');e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`)
  const click=async(selector,touch=false)=>{
    const p=await point(selector)
    if(touch){await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
    else {await send('Input.dispatchMouseEvent',{type:'mousePressed',...p,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...p,button:'left',clickCount:1})}
    await pause(160)
  }
  const clickText=async(text,touch=false)=>{
    await evaluate(`(()=>{const e=[...document.querySelectorAll('button,a,summary')].find(e=>e.textContent.trim()===${JSON.stringify(text)});if(!e)throw Error('No text control');e.setAttribute('data-zp01-target','true')})()`)
    await click('[data-zp01-target]',touch)
    await evaluate(`document.querySelector('[data-zp01-target]')?.removeAttribute('data-zp01-target')`)
  }
  try {
    for(const method of ['Page.enable','Runtime.enable','Network.enable','Performance.enable'])await send(method)
    await send('Page.setLifecycleEventsEnabled',{enabled:true})
  } catch (error) {
    await closeBrowserConnection(socket,process)
    throw error
  }
  return {send,evaluate,waitFor,navigate,viewport,screenshot,click,clickText,point,events,profile,version:await send('Browser.getVersion'),close(){return closeBrowserConnection(socket,process)}}
}
