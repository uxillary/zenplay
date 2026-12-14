// Volatile loopback simulation. Real handlers; no Stripe/Supabase connection or credentials.
import { createSupportCheckoutHandler } from '../supabase/functions/create-support-checkout/handler.ts'
import { createStripeSupportWebhookHandler } from '../supabase/functions/stripe-support-webhook/handler.ts'
import { createCommerceReadHandler } from '../supabase/functions/read-commerce/handler.ts'
import { paymentOffers as supportOffers, profileFrameOffer, gardenBundleOffer } from '../supabase/functions/_shared/supportOffers.ts'
import { startAccountPreview } from './account-preview-server.mjs'
import { profileStarOffer, verifiedStarCount } from '../supabase/functions/_shared/profileStars.ts'
import { testStarPurchaseTerms, starTestTermsVersion } from '../supabase/functions/_shared/profileStarTerms.ts'
import { createHash } from 'node:crypto'
import { gardenReceiptPayload, signGardenReceipt } from '../supabase/functions/_shared/gardenReceipt.ts'
import { createGardenOwnershipHandler } from '../supabase/functions/read-garden-ownership/handler.ts'
export async function startCommercePreview({ port = 0, garden = false, stars = false, hotReload = true, cacheDir, reviewBuild = false, checkoutDelayMs = 0 } = {}) {
  const payments = new Map(), events = new Map(), calls = [], sessions = new Map()
  const receiptKeys = garden ? await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']) : null
  const receiptPrivate = receiptKeys ? await crypto.subtle.exportKey('jwk',receiptKeys.privateKey) : null
  const receiptPublic = receiptKeys ? await crypto.subtle.exportKey('jwk',receiptKeys.publicKey) : null
  const createPayment = async value => {const p={id:crypto.randomUUID(),account_id:value.accountId,offer_id:value.offerId,amount_minor:value.amountMinor,currency:'GBP',provider_livemode:false,status:'initiated',created_at:new Date().toISOString()};payments.set(p.id,p);return p}
  const starOrder = p => ({id:p.id,amount_minor:p.amount_minor,currency:'GBP',created_at:p.created_at,status:p.status,terms_version:starTestTermsVersion,terms_text:testStarPurchaseTerms,terms_sha256:createHash('sha256').update(testStarPurchaseTerms).digest('hex'),...p.confirmation})
  const signingSecret = crypto.randomUUID() // ephemeral signing fixture, never a provider credential
  const webhook = createStripeSupportWebhookHandler({ secret: signingSecret,
    lookupPayment: async query => [...payments.values()].find(p => query.id ? p.id === query.id : p.payment_intent_id === query.paymentIntentId) ?? null,
    async recordEvent(event) {
      if (events.has(event.providerEventId)) return
      events.set(event.providerEventId, event)
      const payment = payments.get(event.paymentId)
      if (payment) {
        payment.payment_intent_id ??= event.paymentIntentId
        // Project all retained facts: a late success must not undo a refund/dispute.
        const facts = [...events.values()].filter(e => e.paymentId === payment.id)
        const dispute = facts.filter(e => e.eventType.startsWith('dispute_')).at(-1)?.eventType
        payment.status = facts.some(e => e.eventType === 'refund_full') ? 'refunded' : facts.some(e => e.eventType === 'refund_partial') ? 'partially_refunded' : dispute === 'dispute_opened' ? 'disputed' : dispute === 'dispute_lost' ? 'dispute_lost' : facts.some(e => e.eventType === 'payment_succeeded') ? 'paid' : ({ payment_failed: 'failed', payment_cancelled: 'cancelled' })[event.eventType] ?? payment.status
        payment.refunded_minor=Math.max(0,...facts.filter(e=>['refund_full','refund_partial'].includes(e.eventType)).map(e=>e.amountMinor??0))
        if(payment.offer_id===profileStarOffer.id&&['paid','partially_refunded'].includes(payment.status)&&facts.some(e=>e.eventType==='payment_succeeded')&&!payment.confirmation){
          const issued=new Date().toISOString(),text=`TEST ONLY — no real charge\nZenPlay — full profile-star purchase confirmation\nLocal browser simulation\nConfirmation reference: ${payment.id}\nIssued (UTC): ${issued}\nIssued for: the purchaser of this private ZenPlay order\nPayment reference: ${payment.payment_intent_id}\nProduct: one decorative profile star\nQuantity: ${payment.star_quantity??1} stars\nTotal paid: GBP ${(payment.amount_minor/100).toFixed(2)}\nImmediate delivery requested: yes. Cancellation rights waived: no.\nTerms version: ${starTestTermsVersion}\n\nCOMPLETE ACCEPTED PURCHASE CONTRACT\n${testStarPurchaseTerms}`
          payment.confirmation={confirmation_text:text,confirmation_sha256:createHash('sha256').update(text).digest('hex'),confirmation_issued_at:issued,confirmation_kind:'at_payment'}
        }
      }
    },
  })
  const deliver = async event => {
    const payload = JSON.stringify(event), timestamp = Math.floor(Date.now()/1000)
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(signingSecret), { name:'HMAC',hash:'SHA-256' },false,['sign'])
    const bytes = new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(`${timestamp}.${payload}`)))
    const signature = [...bytes].map(n=>n.toString(16).padStart(2,'0')).join('')
    return webhook(new Request('http://localhost/webhook', {method:'POST',headers:{'Stripe-Signature':`t=${timestamp},v1=${signature}`},body:payload}))
  }
  const settle = async (payment, kind = 'success') => {
    const type = kind === 'success' ? 'checkout.session.completed' : 'checkout.session.async_payment_failed'
    const session = sessions.get(payment.checkout_session_id)
    if (session) { session.status = 'complete'; session.payment_status = kind === 'success' ? 'paid' : 'unpaid' }
    return deliver({id:`evt_${payment.id}_${kind}`,type,created:Math.floor(Date.now()/1000),livemode:false,data:{object:{id:payment.checkout_session_id,payment_intent:`pi_${payment.id}`,payment_status:kind === 'success' ? 'paid' : 'unpaid',amount_total:payment.amount_minor,currency:'gbp',metadata:{zenplay_payment_id:payment.id,zenplay_account_id:payment.account_id,zenplay_offer_id:payment.offer_id}}}})
  }
  const fixture = await startAccountPreview({ port, hotReload, cacheDir, reviewBuild, accountPreview: !stars,
    define: { ...(stars ? { 'import.meta.env.VITE_PROFILE_STARS_PREVIEW': JSON.stringify('loopback') } : {}), ...(garden ? {'import.meta.env.VITE_GARDEN_RECEIPT_PUBLIC_KEYS': JSON.stringify(JSON.stringify({'local-garden-v1':receiptPublic}))} : {}) },
    async commerce({ path, input, user, send }) {
      let handler
      if (garden && path === '/functions/v1/read-garden-ownership') handler = createGardenOwnershipHandler({authenticate:async()=>user.id,
        readEntitlements:async id=>[...payments.values()].filter(p=>p.account_id===id&&p.offer_id===gardenBundleOffer.id&&p.status==='paid').map(p=>({productId:gardenBundleOffer.productId,paymentId:p.id})),
        signReceipt:async(id,rows)=>signGardenReceipt(gardenReceiptPayload(id,rows,Date.now()),'local-garden-v1',receiptPrivate)})
      if (path === '/functions/v1/read-commerce') handler = createCommerceReadHandler({authenticate:async()=>user.id,
        ...(stars ? { readStarCount:async id=>verifiedStarCount([...payments.values()],id), starCheckoutAvailable:async()=>true,
          readStarOrders:async id=>[...payments.values()].filter(p=>p.account_id===id&&p.offer_id===profileStarOffer.id).reverse().map(starOrder),
          readStarConfirmation:async(id,orderId)=>{const p=payments.get(orderId);return p?.account_id===id&&p.offer_id===profileStarOffer.id?starOrder(p):null} } : {}),
        readPayments:async id=>[...payments.values()].filter(p=>p.account_id===id).map(({id,offer_id,amount_minor,currency,status,created_at,checkout_session_id})=>({id,offer_id,amount_minor,currency,status,created_at,checkout_session_id})),readEntitlements:async id=>[...payments.values()].filter(p=>p.account_id===id&&[profileFrameOffer.id,...(garden ? [gardenBundleOffer.id] : [])].includes(p.offer_id)&&p.status==='paid').map(p=>({productId:p.offer_id===gardenBundleOffer.id?gardenBundleOffer.productId:profileFrameOffer.productId,paymentId:p.id}))})
      if (path === '/functions/v1/create-support-checkout') handler = createSupportCheckoutHandler({authenticate:async()=>user.id,
        allowLocalGardenPilot: garden,
        allowLocalStarPilot: stars,
        reserveCosmeticPayment:async (id,offerId,quantity=1)=>{
          const offer = supportOffers[offerId]
          const rows=[...payments.values()].filter(p=>p.account_id===id&&p.offer_id===offerId)
          if(offerId!==profileStarOffer.id&&rows.some(p=>p.status==='paid'))return {state:'owned'}
          if(rows.some(p=>(offerId===profileStarOffer.id?['disputed','dispute_lost']:['disputed','dispute_lost','partially_refunded']).includes(p.status)))return {state:'review'}
          let payment=rows.find(p=>(offerId===profileStarOffer.id?['initiated']:['initiated','failed']).includes(p.status))
          payment??=await createPayment({accountId:id,offerId,amountMinor:offer.amountMinor*quantity})
          if (payment.amount_minor !== offer.amountMinor * quantity) return {state:'review'}
          if (offerId===profileStarOffer.id) payment.star_quantity=quantity
          return {state:'available',payment}
        },
        createPayment,
        async updatePayment(id,patch){Object.assign(payments.get(id),patch)},
        secret:name=>({ZENPLAY_CHECKOUT_MODE:'test',STRIPE_SECRET_KEY:'rk_test_loopback_fixture',STRIPE_CHECKOUT_SUCCESS_URL:'http://localhost:5173/support/?checkout=success&session_id={CHECKOUT_SESSION_ID}',STRIPE_CHECKOUT_CANCEL_URL:'http://localhost:5173/support/?checkout=cancelled',...Object.fromEntries(Object.entries(supportOffers).map(([id,o])=>[o.priceSecret,`price_${id}`]))})[name],
        async stripeFetch(url,init) {
          calls.push({url:String(url),body:String(init?.body??'')})
          if(String(url).includes('/prices/')) {const id=String(url).split('price_').at(-1),offer=supportOffers[id];return Response.json({active:true,livemode:false,type:'one_time',currency:'gbp',unit_amount:offer.amountMinor})}
          if(!init?.method)return Response.json(sessions.get(String(url).split('/').at(-1)))
          const key=init.headers['Idempotency-Key']
          const existing=[...sessions.values()].find(s=>s.metadata.zenplay_payment_id===key)
          if(existing)return Response.json(existing)
          const form=new URLSearchParams(String(init.body)),id=`cs_test_${crypto.randomUUID()}`
          const payment=payments.get(key),session={id,url:`https://checkout.stripe.com/c/pay/${id}`,livemode:false,status:'open',payment_status:'unpaid',amount_total:payment.amount_minor,currency:'gbp',metadata:{zenplay_payment_id:key,zenplay_account_id:form.get('metadata[zenplay_account_id]'),zenplay_offer_id:payment.offer_id}}
          sessions.set(id,session);return Response.json(session)
        },
      })
      if (!handler) return false
      const response = await handler(new Request('http://localhost/fixture', {method:'POST',body:JSON.stringify(input)}))
      if(path === '/functions/v1/create-support-checkout' && checkoutDelayMs > 0) await new Promise(resolve => setTimeout(resolve, checkoutDelayMs))
      send(response.status,await response.json());return true
    },
    async commercePage(request,response,next) {
      const url=new URL(request.url,'http://localhost')
      if (url.pathname !== '/__commerce-preview/checkout') return next()
      const payment=[...payments.values()].find(p=>p.checkout_session_id===url.searchParams.get('session'))
      if(!payment){response.writeHead(404);response.end('Unknown local fixture');return}
      if(request.method==='POST') {
        let body='';for await(const part of request)body+=part
        const action=new URLSearchParams(body).get('action')
        if(action!=='cancel') { const result=await settle(payment,action==='fail'?'failure':'success');if(!result.ok){response.writeHead(503);response.end('Fixture event failed');return} }
        const star=payment.offer_id===profileStarOffer.id
        response.writeHead(303,{Location:`/${payment.offer_id===gardenBundleOffer.id?'dev/english-garden-purchase':payment.offer_id===profileFrameOffer.id||star?'profile':'support'}/?${star?'stars_checkout':'checkout'}=${action==='cancel'?'cancelled':'success'}&session_id=${payment.checkout_session_id}`});response.end();return
      }
      response.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'})
      response.end(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>ZenPlay local checkout simulation</title><style>body{font:20px/1.6 system-ui;max-width:38rem;margin:3rem auto;padding:1rem;background:#faf6ee;color:#193d35}button{font:inherit;min-height:48px;margin:.5rem;padding:.6rem}</style><h1>Local checkout simulation</h1><p>No Stripe connection. No real money. No card information.</p><p>${payment.offer_id===profileStarOffer.id?'One profile star':payment.offer_id===gardenBundleOffer.id?'English Garden collection':payment.offer_id===profileFrameOffer.id?'Meadow profile frame':'One-time support'}: £${(payment.amount_minor/100).toFixed(2)}</p><form method="post"><button name="action" value="success">Simulate payment success</button><button name="action" value="fail">Simulate payment failure</button><button name="action" value="cancel">Leave checkout</button></form></html>`)
    },
  })
  return {...fixture,payments,events,calls,deliver,settle}
}
