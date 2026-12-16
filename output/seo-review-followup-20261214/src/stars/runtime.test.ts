import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveStarMode, verifiedStarSnapshot } from './runtime.ts'
import { starOrderDocument, starTermsDocument } from './orderDocuments.ts'

test('public stars require explicit live build configuration and reject test/simulation modes', () => {
  assert.equal(resolveStarMode(false,undefined,'loopback','loopback'),'off')
  assert.equal(resolveStarMode(false,'test',undefined,undefined),'off')
  assert.equal(resolveStarMode(false,'live',undefined,undefined),'live')
  assert.equal(resolveStarMode(true,'test',undefined,undefined),'test')
  assert.equal(resolveStarMode(true,undefined,'loopback','loopback'),'simulation')
})
test('test quantities can never be restored as live ownership, and malformed snapshots fail closed', () => {
  const snapshot={payments:[],entitlements:[],starCount:10,mode:'test'}
  assert.equal(verifiedStarSnapshot(snapshot,'live'),false)
  assert.equal(verifiedStarSnapshot({...snapshot,mode:'live'},'live'),true)
  for(const starCount of ['10',-1,NaN,Infinity,2.5])assert.equal(verifiedStarSnapshot({...snapshot,starCount},'test'),false)
  assert.equal(verifiedStarSnapshot({...snapshot,mode:undefined},'simulation'),false)
})
test('saveable star terms/order records preserve accepted contract and disclose current payment status', () => {
  assert.match(starTermsDocument(true),/Choose 1–25 decorative stars.*GBP 2 per star/)
  assert.match(starTermsDocument(true),/Buying beyond 100.*no additional form/)
  assert.match(starTermsDocument(false),/TEST ONLY/)
  const text=starOrderDocument({id:'order',amount_minor:200,currency:'GBP',status:'refunded',created_at:'2026-12-14',terms_version:'frozen-v1',terms_text:'Original accepted contract',terms_sha256:'hash'},true)
  assert.match(text,/GBP 2.00/);assert.match(text,/refunded/);assert.match(text,/Original accepted contract/);assert.match(text,/not active ownership/)
  assert.doesNotMatch(text,/TEST ONLY|access_token|refresh_token/)
})
