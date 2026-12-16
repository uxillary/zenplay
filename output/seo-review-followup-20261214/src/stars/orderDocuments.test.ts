import test from 'node:test'
import assert from 'node:assert/strict'
import {starOrderDocument,printableStarConfirmation} from './orderDocuments.ts'
import type {StarOrder} from './orderTypes.ts'
const order:StarOrder={id:'00000000-0000-4000-8000-000000000001',amount_minor:200,currency:'GBP',status:'refunded',created_at:'2026-12-14T00:00:00Z',terms_version:'frozen-v1',terms_text:'Original accepted contract',terms_sha256:'original-sha',confirmation_text:'Original successful purchase\nComplete accepted contract'}
test('saved confirmations remain the exact frozen copy after a refund or policy change',()=>{
 assert.equal(starOrderDocument(order,true),order.confirmation_text)
 assert.equal(starOrderDocument({...order,status:'paid',terms_text:'Later policy copy'},true),order.confirmation_text)
 assert.match(starOrderDocument({...order,confirmation_text:null},false),/TEST ONLY.*\nZenPlay profile star order request/)
})
test('printable confirmations contain inert text rather than executable order content',()=>{
 const html=printableStarConfirmation('<script>alert("x")</script><img src=x onerror="x"> & seller')
 assert(!html.includes('<script>'));assert(!html.includes('<img'))
 assert(html.includes('&lt;script&gt;'));assert(html.includes('&amp; seller'))
 assert(html.includes('white-space:pre-wrap'))
})
