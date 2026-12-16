import test from 'node:test'
import assert from 'node:assert/strict'
import { starCheckoutReady } from './profileStarReadiness.ts'
import { liveStarPurchaseTerms, liveStarTermsVersion, testStarPurchaseTerms, starTestTermsVersion } from './profileStarTerms.ts'
const control={test_checkout_enabled:true,live_checkout_enabled:true,test_terms_version:starTestTermsVersion,live_terms_version:liveStarTermsVersion,test_terms_text:testStarPurchaseTerms,live_terms_text:liveStarPurchaseTerms}
const offer={amount_minor:200,currency:'GBP',product_id:'profile-stars',qualified:true,live_qualified:true,live_terms_version:liveStarTermsVersion}
test('star availability needs its own switch, qualified price/product and exact frozen contract',()=>{
  assert.equal(starCheckoutReady(true,'true',control,offer),true)
  assert.equal(starCheckoutReady(false,'true',control,offer),true)
  for(const flag of [undefined,'false','TRUE'])assert.equal(starCheckoutReady(true,flag,control,offer),false)
  assert.equal(starCheckoutReady(true,'true',{...control,live_checkout_enabled:false},offer),false)
  assert.equal(starCheckoutReady(true,'true',control,{...offer,live_qualified:false}),false)
  assert.equal(starCheckoutReady(true,'true',control,{...offer,amount_minor:199}),false)
  assert.equal(starCheckoutReady(true,'true',{...control,live_terms_text:'edited terms'},offer),false)
})
