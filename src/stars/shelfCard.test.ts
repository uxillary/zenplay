import test from 'node:test'
import assert from 'node:assert/strict'
import {shelfCardDocument,type ShelfCardInput} from './shelfCard.ts'
const input:ShelfCardInput={name:'Adam',count:15,worn:'amethyst',favourites:['opal','amber'],visible:true,setting:'velvet'}
const art='data:image/webp;base64,AQID'
test('the first verified form makes a complete signature card without choosing favourites',()=>{
  const first=shelfCardDocument({...input,count:1,worn:'amber',favourites:[],setting:'classic'},{amber:art})
  assert.match(first,/My signature card/);assert.match(first,/data-signature-card="true"/)
  assert.match(first,/A little light, all your own/);assert.match(first,/1 \/ 20 FORMS/)
  assert.equal((first.match(/<image /g)??[]).length,1)
  assert.doesNotMatch(first,/MY FAVOURITES|£|Order|earned emblem/i)
  const hidden=shelfCardDocument({...input,count:1,visible:false,favourites:[]},{})
  assert.doesNotMatch(hidden,/data-signature-card|<image/)
  const empty=shelfCardDocument({...input,count:0,favourites:[]},{})
  assert.doesNotMatch(empty,/data-signature-card|<image/)
})
test('shelf card preserves ordered owned favourites and includes no account, price or ownership certificate',()=>{
  const svg=shelfCardDocument(input,{amethyst:art,opal:art,amber:art})
  assert.equal((svg.match(/<image /g)??[]).length,3)
  assert(svg.indexOf('>Opal<')<svg.indexOf('>Amber<'))
  assert.match(svg,/#29243e/);assert.match(svg,/My jewel shelf/)
  assert.match(svg,/10 \/ 20 FORMS/)
  assert.doesNotMatch(svg,/£|verified|account|Order|15 stars/i)
})
test('hidden stars and refunds cannot leak unavailable jewel artwork or a locked display into a card',()=>{
  const hidden=shelfCardDocument({...input,visible:false},{amethyst:art,opal:art,amber:art})
  assert.doesNotMatch(hidden,/<image|Amethyst|Opal/);assert.match(hidden,/Private games room/)
  assert.doesNotMatch(hidden,/data-constellation-form|20 FORMS/)
  const refund=shelfCardDocument({...input,count:1},{amber:art})
  assert.doesNotMatch(refund,/Amethyst|Opal|#29243e/);assert.match(refund,/Amber/)
  assert.throws(()=>shelfCardDocument({...input,count:NaN},{}))
})
test('card names and earned labels are escaped, unicode is complete and missing or unsafe artwork stops export',()=>{
  const svg=shelfCardDocument({...input,name:'<name> & "you"',keepsake:'<earned>'},{amethyst:art,opal:art,amber:art})
  assert.doesNotMatch(svg,/<name>|<earned>/);assert.match(svg,/&lt;name&gt; &amp; &quot;you&quot;/)
  assert(shelfCardDocument({...input,name:'🌟'.repeat(40)},{amethyst:art,opal:art,amber:art}).includes('🌟'.repeat(32)))
  assert.throws(()=>shelfCardDocument(input,{}))
  assert.throws(()=>shelfCardDocument(input,{amethyst:'https://example.invalid/jewel.png',opal:art,amber:art}))
})

test('invalid XML controls and isolated surrogates cannot corrupt a saved card',()=>{
  const svg=shelfCardDocument({...input,name:'A'+String.fromCharCode(0)+'name'+String.fromCharCode(0xd800),keepsake:'A\n  lovely start'},{amethyst:art,opal:art,amber:art})
  assert(!svg.includes(String.fromCharCode(0)));assert(!svg.includes(String.fromCharCode(0xd800)))
  assert.match(svg,/A name/);assert.match(svg,/A lovely start/)
})
