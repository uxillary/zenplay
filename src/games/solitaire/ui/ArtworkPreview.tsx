import { useEffect, useState, type CSSProperties } from 'react'
import { defaultSettings } from '../../../lib/settings'
import type { AppSettings } from '../../../lib/settings'
import { SUITS, type Card, type Rank } from '../model/types'
import { AppearancePanel } from './AppearancePanel'
import { ArtworkContext } from './artworkContext'
import { classicArtwork } from './artworkPack'
import { CardView } from './CardView'
import { PileView } from './PileView'

type Asset = { kind: string; file: string; width: number; height: number; bytes: number; source?:string; transform?:{inset:number;doubleEndedFrom?:string} }
type Manifest = { assets: Record<string, Asset>; missing: string[]; errors: string[]; totalBytes: number; revision: string; ignored?: Record<string,string>; warnings?: string[] }
const courtNames = { J: 'jack', Q: 'queen', K: 'king' } as const
const courts: Card[] = SUITS.flatMap(suit => (['J', 'Q', 'K'] as const).map(rank => ({ id: `${courtNames[rank]}_of_${suit}`, rank, suit, faceUp: true })))
const numbered: Card[] = (['A', '2', '5', '7', '8', '9', '10'] as Rank[]).map((rank, i) => ({ id: `number-${rank}`, rank, suit: SUITS[i % 4], faceUp: true }))
const noAction = () => {}

// This module is imported only inside main.tsx's import.meta.env.DEV branch.
export const ArtworkPreview = () => {
  const [manifest, setManifest] = useState<Manifest | null>(null)
  const [settings, setSettings] = useState<AppSettings>({ ...defaultSettings, solitaireCardFaces: 'traditional',solitaireCollection:'heritage' })
  const [width, setWidth] = useState(64)
  const [single, setSingle] = useState('all')
  const [heritage, setHeritage] = useState(true)
  const [light, setLight] = useState(false)
  const [back, setBack] = useState('')
  const [texture, setTexture] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    const refresh = async () => {
      try {
        const response = await fetch('/cards/heritage/manifest.json', { cache: 'no-store', signal: controller.signal })
        if (!response.ok) throw Error('Run npm run assets:solitaire to create the manifest.')
        const data = await response.json() as Manifest
        if (!data.assets || !Array.isArray(data.missing)) throw Error('Invalid manifest. Re-run npm run assets:solitaire.')
        setManifest(previous => JSON.stringify(previous) === JSON.stringify(data) ? previous : data)
        setNotice('')
      } catch (error) { if (!controller.signal.aborted) setNotice(String(error)) }
    }
    void refresh()
    const timer = window.setInterval(() => void refresh(), 2000)
    return () => { controller.abort(); window.clearInterval(timer) }
  }, [])
  const assets = manifest?.assets ?? {}
  const pack = heritage && !settings.highContrast ? { courtRoot: '/cards/heritage', courtFormat: 'webp' as const, available: Object.keys(assets), artOnly: true, revision: manifest?.revision } : classicArtwork
  const style = {
    '--zen-card-width': `${width}px`, '--zen-card-height': `${width * 1.5}px`,
    ...(light ? { '--zen-felt': '#e3ddc9', color: '#203d30' } : {}),
    ...(heritage && back && assets[back] && !settings.highContrast ? { '--zen-card-back-image': `url(/cards/heritage/${assets[back].file}?v=${manifest?.revision})` } : {}),
    ...(heritage && texture && assets[texture] && !settings.highContrast ? { '--zen-table-texture': `url(/cards/heritage/${assets[texture].file}?v=${manifest?.revision})`, '--zen-table-texture-size': '512px 512px' } : {}),
  } as CSSProperties
  const update = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    if (key === 'solitaireCollection') setHeritage(value === 'heritage')
    setSettings(previous => ({ ...previous, [key]: value }))
  }
  return <main className={`zen-artwork-lab ${settings.highContrast ? 'high-contrast' : ''}`}>
    <header><p className="zen-artwork-eyebrow">ZenPlay · development studio</p><h1>Heritage at the table</h1><p>Original artwork, live card rendering. Missing faces use Classic. This preview never writes a game save or your preferences.</p><a href="/games/solitaire/">Play Solitaire</a></header>
    <div className="zen-artwork-layout">
      <aside>
        <label>Collection<select value={heritage ? 'heritage' : 'classic'} onChange={event => {setHeritage(event.target.value === 'heritage');setSettings(previous=>({...previous,solitaireCollection:event.target.value==='heritage'?'heritage':'classic'}))}}><option value="heritage">Heritage · development</option><option value="classic">Classic · current deck</option></select></label>
        <label>Card width<select value={width} onChange={event => setWidth(Number(event.target.value))}>{[44, 64, 88, 104].map(size => <option key={size} value={size}>{size} CSS px</option>)}</select></label>
        <label>Court faces<select value={single} onChange={event => setSingle(event.target.value)}><option value="all">All twelve courts</option>{courts.map(card => <option key={card.id} value={card.id}>{card.id.replaceAll('_', ' ')}</option>)}</select></label>
        <label className="zen-toggle-row">Light playing surface<input type="checkbox" checked={light} onChange={event => setLight(event.target.checked)} /></label>
        <AppearancePanel settings={settings} onSettingChange={update} />
        <label>Heritage back<select value={back} onChange={event => setBack(event.target.value)}><option value="">Classic fallback</option>{Object.entries(assets).filter(([, asset]) => asset.kind === 'back').map(([id]) => <option key={id}>{id}</option>)}</select></label>
        <label>Heritage texture<select value={texture} onChange={event => setTexture(event.target.value)}><option value="">Solid / woven fallback</option>{Object.entries(assets).filter(([, asset]) => asset.kind === 'texture').map(([id]) => <option key={id}>{id}</option>)}</select></label>
      </aside>
      <div>
        <ArtworkContext.Provider value={pack}>
          <section className="zen-artwork-surface zen-appearance-preview" style={style} data-table-theme={settings.solitaireTableTheme} data-card-style={settings.solitaireCardStyle} data-card-back={settings.solitaireCardBack}>
            <h2>{single === 'all' ? 'The twelve courts' : single.replaceAll('_', ' ')}</h2>
            <div className="zen-artwork-cards">{courts.filter(card => single === 'all' || card.id === single).map(card => <figure key={`${card.id}-${JSON.stringify(assets[card.id])}`}><CardView card={card} cardFaces={settings.solitaireCardFaces} /><figcaption>{card.rank} {card.suit}<small>{heritage && assets[card.id] ? 'Heritage' : 'Classic fallback'}</small></figcaption></figure>)}</div>
            <h2>Numbered faces & backs</h2>
            <div className="zen-artwork-cards">{numbered.map(card => <CardView key={card.id} card={card} cardFaces={settings.solitaireCardFaces} />)}<CardView card={{ ...courts[0], faceUp: false }} /></div>
            <div className="zen-artwork-cards">{Object.entries(assets).filter(([, asset]) => asset.kind === 'back').map(([id, asset]) => <figure key={id}><img className="zen-artwork-back" src={`/cards/heritage/${asset.file}?v=${manifest?.revision}`} alt={id} /><figcaption>{id}</figcaption></figure>)}</div>
            <h2>Tableau · real pile renderer</h2>
            <div className="zen-artwork-tableau" style={{ '--zen-faceup-step': `${Math.max(38, width * .78)}px`, '--zen-facedown-step': `${width * .24}px` } as CSSProperties}>
              {Array.from({ length: 7 }, (_, columnIndex) => <PileView key={columnIndex} cards={columnIndex === 6 ? [] : [
                { id: `down-${columnIndex}`, rank: 'A', suit: 'clubs', faceUp: false },
                ...(['K', 'Q', 'J', '10', '9'] as Rank[]).slice(0, columnIndex + 1).map((rank, i) => ({ id: `pile-${columnIndex}-${i}`, rank, suit: i % 2 ? 'hearts' as const : 'spades' as const, faceUp: true })),
              ]} columnIndex={columnIndex} ariaLabel={`Preview column ${columnIndex + 1}`} largeCards={false} cardFaces={settings.solitaireCardFaces} motionEnabled={false} onCardClick={noAction} onCardDoubleClick={noAction} onCardPointerDown={noAction} onCardPointerMove={noAction} onCardPointerUp={noAction} onCardPointerCancel={noAction} />)}
            </div>
          </section>
        </ArtworkContext.Provider>
        <section className="zen-artwork-status"><h2>Delivery status</h2><p role="status">{notice || `${Object.keys(assets).length} available · ${manifest?.missing.length ?? 14} required assets missing · ${manifest?.totalBytes ?? 0} bytes`}</p><p>Drop masters in <code>assets/source/solitaire/heritage/</code>, run <code>npm run assets:solitaire</code>. This view checks for updates every two seconds.</p><ul>{manifest?.missing.map(id => <li key={id}>Missing: {id}</li>)}{manifest?.errors.map(error => <li key={error}>Invalid: {error}</li>)}</ul>
          {Object.entries(assets).map(([id, asset]) => <p key={id}>{id}: {asset.width}×{asset.height}, {asset.bytes} bytes{asset.source?<><br/><a href={`/assets/source/solitaire/heritage/${encodeURIComponent(asset.source)}`} target="_blank" rel="noreferrer">Compare original</a> · {asset.transform?.inset ?? 0}px master inset{asset.transform?.doubleEndedFrom?' · upper half + 180° rotated counterpart':''}</>:null}</p>)}
          {Object.entries(manifest?.ignored ?? {}).length ? <><h2>Excluded originals · owner review</h2><ul>{Object.entries(manifest?.ignored ?? {}).map(([file,reason])=><li key={file}><a href={`/assets/source/solitaire/heritage/${encodeURIComponent(file)}`} target="_blank" rel="noreferrer">{file}</a>: {reason}</li>)}</ul></> : null}
          {manifest?.warnings?.map(warning=><p key={warning}>{warning}</p>)}
          {Object.entries(assets).filter(([, asset]) => asset.kind === 'background').map(([id, asset]) => <figure key={id}><img className="zen-artwork-background" src={`/cards/heritage/${asset.file}?v=${manifest?.revision}`} alt={id} /><figcaption>{id}</figcaption></figure>)}
        </section>
      </div>
    </div>
  </main>
}
