// Original seeded environmental synthesis, offline only. No samples or AI audio.
// Never bundled into gameplay. Retain recipe + exported masters together.
export const ambientDuration = 30, ambientRate = 48000
export function atmospherePCM(id) {
  if (!['rainy-afternoon','midnight'].includes(id)) throw Error('Unknown original recipe')
  const rate=ambientRate, frames=rate*ambientDuration, overlap=rate*3, length=frames+overlap
  const channels=[new Float32Array(length),new Float32Array(length)]
  let seed=id==='rainy-afternoon'?81731:29861
  const random=()=>{ seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296 }
  // Quiet broadband rainfall and slower wind beds. Two filter poles remove hiss.
  for(let channel=0;channel<2;channel++) {
    let low=0,slow=0,body=0
    for(let i=0;i<length;i++) {
      const t=i/rate,n=random()*2-1
      low+=(n-low)*(id==='rainy-afternoon'?.28:.035)
      slow+=(low-slow)*.012
      body+=(n-body)*.003
      const swell=.76+.10*Math.sin(t*.47+channel*.7)+.08*Math.sin(t*.19+1.7)
      channels[channel][i]=id==='rainy-afternoon'?(low*.42+slow*.15)*swell:(slow*.8+body*.2)*swell
    }
  }
  if(id==='rainy-afternoon') {
    // Hundreds of tiny irregular water patters, with no obvious repeating motif.
    for(let t=.04;t<33;t+=.035+random()*.22) {
      const start=Math.floor(t*rate),duration=.018+random()*.055,pan=.2+random()*.6,amplitude=.012+random()*.028
      let drop=0
      for(let j=0;j<duration*rate&&start+j<length;j++) {
        drop+=((random()*2-1)-drop)*.4
        const envelope=Math.sin(Math.PI*j/(duration*rate))*Math.exp(-j/(rate*.018))
        channels[0][start+j]+=drop*envelope*amplitude*(1-pan);channels[1][start+j]+=drop*envelope*amplitude*pan
      }
    }
  } else {
    // A distant, sparse insect chorus, softened into the night breeze. No melody.
    for(let t=1.2;t<32;t+=2.3+random()*3.4) {
      const hz=2450+random()*550,pan=.2+random()*.6,count=3+Math.floor(random()*3)
      for(let chirp=0;chirp<count;chirp++) {
        const start=Math.floor((t+chirp*.125)*rate),duration=.055+random()*.018
        for(let j=0;j<duration*rate&&start+j<length;j++) {
          const local=j/rate,envelope=Math.sin(Math.PI*local/duration)**2
          const value=Math.sin(2*Math.PI*hz*local)*envelope*.004
          channels[0][start+j]+=value*(1-pan);channels[1][start+j]+=value*pan
        }
      }
    }
  }
  // Join the tail into the first three seconds with a smooth equal-power blend.
  // Both boundary values AND their local slopes come from adjacent source frames.
  return channels.map(source=>{
    const result=new Float32Array(frames)
    for(let i=0;i<frames;i++) {
      if(i<overlap) {const phase=i/overlap*Math.PI/2;result[i]=source[frames+i]*Math.cos(phase)+source[i]*Math.sin(phase)}
      else result[i]=source[i]
    }
    return result
  })
}
