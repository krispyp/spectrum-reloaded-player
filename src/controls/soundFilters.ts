import type { Preferences } from "./preferences"

// Smooth the attack, lift the low mids and add a quiet early reflection.
// The saturator rounds loud peaks and adds harmonics without hard clipping.
function polish(rate:number,channel:number){
  const coeff=(hz:number)=>1-Math.exp(-2*Math.PI*hz/rate)
  const treble=coeff(3100), mid=coeff(880), low=coeff(85), dc=coeff(32)
  const room=new Float32Array(Math.round(rate*(channel ? .037 : .029)))
  let pos=0,offset=0,edge=0,tone=0,body=0,bass=0
  return (x:number)=>{
    offset+=dc*(x-offset)
    edge+=treble*(x-offset-edge)
    tone+=treble*(edge-tone)
    body+=mid*(tone-body)
    bass+=low*(tone-bass)
    const dry=tone+.72*(body-bass)
    const reflection=room[pos]
    room[pos]=dry+.23*reflection
    pos=(pos+1)%room.length
    return .78*Math.tanh(1.55*(dry+.14*reflection))
  }
}

// Recognise regular pulse trains across frame boundaries. Keep the original
// attack while measuring three periods, then crossfade into a plucked voice.
function modern(rate:number){
  let previous=0,elapsed=rate,period=0,cycles=0,step=0,phase=0
  let ring=0,mix=0,attack=0
  const fade=1-Math.exp(-1/(rate*.0015))
  const decay=Math.exp(-1/(rate*.058))
  const tau=2*Math.PI
  return (x:number)=>{
    elapsed++
    const jump=x-previous
    previous=x
    if(jump>.09){
      const valid=elapsed>=rate/3200 && elapsed<=rate/90
      if(valid && Math.abs(elapsed-period)<=Math.max(2,period*.055)){
        period+=(elapsed-period)/Math.min(++cycles,8)
      }else{
        period=elapsed
        cycles=valid?1:0
      }
      if(cycles>=3){
        step=tau/period
        if(cycles===3)attack=1
        ring=Math.min(.38,jump*.71)
      }
      elapsed=0
    }
    const playing=cycles>=3 && elapsed<period*1.45
    mix+=fade*((playing?1:0)-mix)
    if(!playing)ring*=decay
    if(ring<.00001 && mix<.0001)return x
    phase=(phase+step)%(2*tau)
    attack*=decay
    // A mellow fundamental, a lower octave and a light second harmonic.
    const voice=ring*((.56+.19*attack)*Math.sin(phase)+.52*Math.sin(phase*.5)+.18*attack*Math.sin(phase*2))
    return Math.max(-1,Math.min(1,x*(1-mix)+voice*(playing?mix:1)))
  }
}

export function soundFilters(){
  let channels:((x:number)=>number)[]=[]
  let rate=0
  function reset(){channels=[]}
  function process(left:Float32Array,right:Float32Array,{soundMode}:Preferences){
    if(!left.length || soundMode==="Original")return
    // JSSpeccy submits one buffer per 50 Hz emulator frame.
    if(!channels.length || rate!==left.length*50){
      rate=left.length*50
      channels=[0,1].map(c=>soundMode==="Modern"?modern(rate):polish(rate,c))
    }
    for(let c=0;c<2;c++){
      const samples=c===0?left:right
      const filter=channels[c]
      for(let i=0;i<samples.length;i++)samples[i]=filter(samples[i])
    }
  }
  return {process,reset}
}
