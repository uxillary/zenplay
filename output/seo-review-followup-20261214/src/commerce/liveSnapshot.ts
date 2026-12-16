import type {CommerceSnapshot} from './browser.ts'
export const validateLiveSnapshot=(value:unknown):CommerceSnapshot=>{
  if(!value||typeof value!=='object')throw Error('Live account verification failed.')
  const data=value as {mode?:unknown;payments?:unknown;entitlements?:unknown}
  if(data.mode!=='live'||!Array.isArray(data.payments)||!Array.isArray(data.entitlements)
    ||data.payments.some(p=>!p||p.provider_livemode!==true||typeof p.id!=='string')
    ||data.entitlements.some(e=>!e||typeof e.productId!=='string'||typeof e.paymentId!=='string'))throw Error('Live account verification failed.')
  return {payments:data.payments,entitlements:data.entitlements}
}
