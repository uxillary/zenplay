import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

test('the selectable Heritage delivery has twelve cleared courts, two safe backs and verified source/output budgets',async()=>{
  const root = new URL('../../../../',import.meta.url)
  const manifest=JSON.parse(await readFile(new URL('public/cards/heritage/manifest.json',root),'utf8'))
  assert.equal(manifest.selectable,true)
  assert.deepEqual(manifest.missing,[])
  assert.deepEqual(manifest.errors,[])
  assert.equal(Object.keys(manifest.assets).length,14)
  assert.ok(manifest.cardBytes<=700000)
  let bytes=0
  for(const asset of Object.values(manifest.assets) as {file:string;bytes:number;source:string;sourceHash:string;outputHash:string;width:number;height:number;inspection:{cornerInkPixels:number;edgeInkPixels:number;rotationMeanAbsoluteDifference:number}}[]){
    const source=await readFile(new URL(`assets/source/solitaire/heritage/${asset.source}`,root))
    const output=await readFile(new URL(`public/cards/heritage/${asset.file}`,root))
    assert.equal(createHash('sha256').update(source).digest('hex'),asset.sourceHash)
    assert.equal(createHash('sha256').update(output).digest('hex'),asset.outputHash)
    assert.equal(output.length,asset.bytes)
    assert.ok(asset.bytes<=80000)
    assert.deepEqual([asset.width,asset.height],[360,540])
    assert.equal(asset.inspection.cornerInkPixels,0)
    assert.equal(asset.inspection.edgeInkPixels,0)
    assert.equal(asset.inspection.rotationMeanAbsoluteDifference,0)
    bytes+=output.length
  }
  assert.equal(bytes,manifest.cardBytes)
})
