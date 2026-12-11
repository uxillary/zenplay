// Volatile loopback simulation. Real handlers; no Stripe/Supabase connection or credentials.
import { createSupportCheckoutHandler } from '../supabase/functions/create-support-checkout/handler.ts'
import { createStripeSupportWebhookHandler } from '../supabase/functions/stripe-support-webhook/handler.ts'
import { createCommerceReadHandler } from '../supabase/functions/read-commerce/handler.ts'
import { supportOffers } from '../supabase/functions/_shared/supportOffers.ts'
import { startAccountPreview } from './account-preview-server.mjs'
export async function startCommercePreview({ port = 0 } = {}) {
  const payments = new Map(), events = new Map(), calls = []
  const signingSecret = crypto.randomUUID() // ephemeral signing fixture, never a provider credential
  const webhook = createStripeSupportWebhookHandler({ secret: signingSecret,
    lookupPayment: async query => [...payments.values()].find(p => query.id ? p.id === query.id : p.payment_intent_id === query.paymentIntentId) ?? null,
    async recordEvent(event) {
      if (events.has(event.providerEventId)) return
      events.set(event.providerEventId, event)
      const payment = payments.get(event.paymentId)
      if (payment) { payment.payment_intent_id ??= event.paymentIntentId; payment.status = ({ payment_succeeded: 'paid', payment_failed: 'failed', payment_cancelled: 'cancelled', refund_partial: 'partially_refunded', refund_full: 'refunded', dispute_opened: 'disputed', dispute_lost: 'dispute_lost' })[event.eventType] ?? payment.status }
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
    return deliver({id:`evt_${payment.id}_${kind}`,type,created:Math.floor(Date.now()/1000),livemode:false,data:{object:{id:payment.checkout_session_id,payment_intent:`pi_${payment.id}`,payment_status:kind === 'success' ? 'paid' : 'unpaid',amount_total:payment.amount_minor,currency:'gbp',metadata:{zenplay_payment_id:payment.id,zenplay_account_id:payment.account_id,zenplay_offer_id:payment.offer_id}}}})
  }
  const fixture = await startAccountPreview({ port,
    async commerce({ path, input, user, send }) {
      let handler
      if (path === '/functions/v1/read-commerce') handler = createCommerceReadHandler({authenticate:async()=>user.id,
        readPayments:async id=>[...payments.values()].filter(p=>p.account_id===id).map(({id,amount_minor,currency,status,created_at,checkout_session_id})=>({id,amount_minor,currency,status,created_at,checkout_session_id})),readEntitlements:async()=>[]})
      if (path === '/functions/v1/create-support-checkout') handler = createSupportCheckoutHandler({authenticate:async()=>user.id,
        async createPayment(value) {const p={id:crypto.randomUUID(),account_id:value.accountId,offer_id:value.offerId,amount_minor:value.amountMinor,currency:'GBP',status:'initiated',created_at:new Date().toISOString()};payments.set(p.id,p);return p},
        async updatePayment(id,patch){Object.assign(payments.get(id),patch)},
        secret:name=>({ZENPLAY_CHECKOUT_MODE:'test',STRIPE_SECRET_KEY:'rk_test_loopback_fixture',STRIPE_CHECKOUT_SUCCESS_URL:'http://localhost:5173/support/?checkout=success&session_id={CHECKOUT_SESSION_ID}',STRIPE_CHECKOUT_CANCEL_URL:'http://localhost:5173/support/?checkout=cancelled',...Object.fromEntries(Object.entries(supportOffers).map(([id,o])=>[o.priceSecret,`price_${id}`]))})[name],
        async stripeFetch(url,init) { calls.push({url:String(url),body:String(init?.body??'')});if(String(url).includes('/prices/')) {const id=String(url).split('price_').at(-1),offer=supportOffers[id];return Response.json({active:true,livemode:false,type:'one_time',currency:'gbp',unit_amount:offer.amountMinor})}const id=`cs_test_${crypto.randomUUID()}`;return Response.json({id,url:`https://checkout.stripe.com/c/pay/${id}`})},
      })
      if (!handler) return false
      const response = await handler(new Request('http://localhost/fixture', {method:'POST',body:JSON.stringify(input)}))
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
        response.writeHead(303,{Location:`/support/?checkout=${action==='cancel'?'cancelled':'success'}&session_id=${payment.checkout_session_id}`});response.end();return
      }
      response.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'})
      response.end(`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>ZenPlay local checkout simulation</title><style>body{font:20px/1.6 system-ui;max-width:38rem;margin:3rem auto;padding:1rem;background:#faf6ee;color:#193d35}button{font:inherit;min-height:48px;margin:.5rem;padding:.6rem}</style><h1>Local checkout simulation</h1><p>No Stripe connection. No real money. No card information.</p><p>One-time support: £${payment.amount_minor/100}</p><form method="post"><button name="action" value="success">Simulate payment success</button><button name="action" value="fail">Simulate payment failure</button><button name="action" value="cancel">Leave checkout</button></form></html>`)
    },
  })
  return {...fixture,payments,events,calls,deliver,settle}
}
